import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, forkJoin, switchMap } from 'rxjs';

import { ResultHandler } from '@core/http';
import { ConfirmDialog, ConfirmDialogData, HasUnsavedWork } from '@core/unsaved-work';
import { ToothChart, ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';
import { VisitsApi } from './visits-api';
import { ServiceItem, Visit, VisitContext, VisitItem } from './visits.models';

@Component({
  selector: 'app-visit-workspace',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ToothChart,
  ],
  templateUrl: './visit-workspace.html',
  styleUrl: './visit-workspace.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class VisitWorkspace implements HasUnsavedWork {
  private readonly api = inject(VisitsApi);
  private readonly results = inject(ResultHandler);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly appointmentId = Number(
    inject(ActivatedRoute).snapshot.paramMap.get('appointmentId'),
  );
  private readonly refresh = new Subject<void>();

  readonly context = signal<VisitContext | null>(null);
  readonly services = signal<ServiceItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly submitError = signal('');
  readonly items = signal<VisitItem[]>([]);
  readonly tooth = signal<number | null>(null);
  /** The doctor is editing the notes of a saved visit. */
  readonly editingNotes = signal(false);

  readonly notesForm = this.fb.group({
    diagnosis: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)]],
    notes: ['', [Validators.maxLength(1000)]],
  });
  readonly visit = computed(() => this.context()?.visit ?? null);
  readonly recording = computed(() => {
    const c = this.context();
    return Boolean(c && !c.visit && c.canRecord && c.isOwnDoctor);
  });
  readonly shownItems = computed(() => this.visit()?.items ?? this.items());
  readonly allergies = computed(
    () => this.context()?.alerts.filter((a) => a.type === 'Allergy') ?? [],
  );
  readonly chronic = computed(
    () => this.context()?.alerts.filter((a) => a.type === 'Chronic') ?? [],
  );

  /** Earlier treatments plus the lines being added now, so the chart shows both. */
  readonly chartProcedures = computed<ToothProcedure[]>(() => {
    const c = this.context();
    if (!c) return [];
    const pending = this.recording()
      ? this.items()
          .filter((i) => i.toothNumber !== null)
          .map((i) => ({
            tooth: i.toothNumber!,
            service: `${i.serviceName} (في هذه الزيارة)`,
            date: c.date,
          }))
      : [];
    return [...c.history, ...pending];
  });

  /** A preview only: the invoice total is the server's. */
  readonly estimate = computed(() =>
    this.items().reduce(
      (sum, i) => sum + i.quantity * i.unitPrice,
      this.context()?.consultationFee ?? 0,
    ),
  );

  constructor() {
    // The complaint disappears as soon as the user starts fixing it.
    this.notesForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.submitError.set(''));

    this.refresh
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return forkJoin({
            context: this.api.context(this.appointmentId),
            services: this.api.services(),
          }).pipe(
            catchError((err: unknown) => {
              this.loading.set(false);
              this.error.set(
                this.results.message(err, 'تعذر تحميل الزيارة. تحقق من الاتصال وأعد المحاولة.'),
              );
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ context, services }) => {
        this.services.set(services);
        this.context.set(context);
        this.loading.set(false);
      });
    this.load();
  }

  load(): void {
    this.refresh.next();
  }

  /** One tap: the chosen service goes on the selected tooth, once, at the catalogue price. */
  addItem(service: ServiceItem): void {
    this.items.update((items) => [
      ...items,
      {
        serviceId: service.id,
        serviceName: service.name,
        toothNumber: this.tooth(),
        quantity: 1,
        unitPrice: service.price,
      },
    ]);
    // Cleared so the next service does not land on this tooth by accident.
    this.tooth.set(null);
    this.submitError.set('');
  }

  setQuantity(index: number, value: string): void {
    this.patchItem(index, { quantity: Math.max(1, Math.floor(Number(value) || 1)) });
  }

  setPrice(index: number, value: string): void {
    this.patchItem(index, { unitPrice: Math.max(0, Number(value) || 0) });
  }

  private patchItem(index: number, change: Partial<VisitItem>): void {
    this.items.update((items) =>
      items.map((item, i) => (i === index ? { ...item, ...change } : item)),
    );
  }

  removeItem(index: number): void {
    this.items.update((items) => items.filter((_, i) => i !== index));
  }

  save(): void {
    if (this.saving()) return;
    if (this.notesForm.invalid) {
      this.pointAtDiagnosis();
      return;
    }
    this.submitError.set('');
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        width: '420px',
        maxWidth: '92vw',
        data: {
          title: 'حفظ الزيارة؟',
          message: this.items().length
            ? 'سيكتمل الموعد وتُنشأ الفاتورة. لا تُعدَّل بنود العلاج بعدها.'
            : 'لم تضف أي علاج: ستصدر الفاتورة برسوم الكشف فقط.',
          confirmLabel: 'حفظ الزيارة',
          cancelLabel: 'متابعة التوثيق',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.send();
      });
  }

  startEditingNotes(visit: Visit): void {
    this.notesForm.reset({ diagnosis: visit.diagnosis, notes: visit.notes ?? '' });
    this.editingNotes.set(true);
  }

  cancelEditingNotes(): void {
    this.editingNotes.set(false);
    this.notesForm.reset();
  }

  saveNotes(visit: Visit): void {
    if (this.saving()) return;
    if (this.notesForm.invalid) {
      this.pointAtDiagnosis();
      return;
    }
    this.submitError.set('');
    this.saving.set(true);
    this.submitError.set('');
    this.api.updateNotes(visit.id, this.notesValue()).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.cancelEditingNotes();
        this.context.update((c) => c && { ...c, visit: updated });
        this.results.success('تم حفظ التعديلات.');
      },
      error: (err: unknown) => this.fail(err),
    });
  }

  /** What still stops the visit from being saved, said next to the button. */
  missing(): string {
    return this.notesForm.controls.diagnosis.invalid ? 'ينقص التشخيص' : '';
  }

  hasUnsavedChanges(): boolean {
    if (this.recording()) return this.notesForm.dirty || this.items().length > 0;
    return this.editingNotes() && this.notesForm.dirty;
  }

  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) event.preventDefault();
  }

  /** The field is far above the button, so say why nothing was saved and take the user there. */
  private pointAtDiagnosis(): void {
    this.notesForm.markAllAsTouched();
    const diagnosis = this.notesForm.controls.diagnosis;
    this.submitError.set(
      diagnosis.invalid
        ? 'لم تُحفظ الزيارة: اكتب التشخيص الرئيسي أولاً.'
        : 'لم تُحفظ الزيارة: الملاحظات أطول من 1000 حرف.',
    );
    const name = diagnosis.invalid ? 'diagnosis' : 'notes';
    const field = this.host.nativeElement.querySelector<HTMLElement>(
      `textarea[formcontrolname="${name}"]`,
    );
    field?.focus({ preventScroll: true });
    field?.scrollIntoView?.({ block: 'center' });
  }

  private notesValue() {
    const { diagnosis, notes } = this.notesForm.getRawValue();
    return { diagnosis: diagnosis.trim(), notes: notes.trim() || null };
  }

  private send(): void {
    this.saving.set(true);
    this.submitError.set('');
    this.api
      .create({
        appointmentId: this.appointmentId,
        ...this.notesValue(),
        items: this.items().map(({ serviceId, toothNumber, quantity, unitPrice }) => ({
          serviceId,
          toothNumber,
          quantity,
          unitPrice,
        })),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.items.set([]);
          this.notesForm.reset();
          this.tooth.set(null);
          this.results.success('تم حفظ الزيارة.');
          this.load();
        },
        error: (err: unknown) => this.fail(err),
      });
  }

  private fail(err: unknown): void {
    this.saving.set(false);
    // Whatever was typed stays on screen, so nothing is lost on a failed save.
    this.submitError.set(this.results.message(err, 'تعذر حفظ الزيارة. أعد المحاولة.'));
  }
}
