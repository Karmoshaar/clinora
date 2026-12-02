import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
} from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { MedicalCondition, MedicalConditionsStore } from '@core/lookups';
import { Pager, PagerChange } from '@shared/ui/pager/pager';
import { PatientDialog, PatientDialogData } from '../patient-dialog/patient-dialog';
import { PatientsApi } from '../patients-api';
import { Patient } from '../patients.models';

export function calculateAgeYears(birthDateIso: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateIso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  let age = today.getFullYear() - year;
  const currentMonth = today.getMonth() + 1;
  if (currentMonth < month || (currentMonth === month && today.getDate() < day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

@Component({
  selector: 'app-patients-list',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    Pager,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: './patients-list.html',
  styleUrl: './patients-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientsList {
  private readonly api = inject(PatientsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly conditionsStore = inject(MedicalConditionsStore);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();

  readonly canManage = computed(() => this.auth.can('patients.manage'));
  readonly displayedColumns = computed(() =>
    this.canManage()
      ? ['fullName', 'phone', 'conditions', 'lastVisitDate', 'actions']
      : ['fullName', 'phone', 'conditions', 'lastVisitDate'],
  );

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchTerm = signal('');
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly total = signal(0);

  readonly patients = signal<Patient[]>([]);
  readonly conditions = this.conditionsStore.conditions;
  readonly conditionsMap = this.conditionsStore.byId;

  readonly loading = signal(true);
  readonly error = signal('');
  /** True once a page has arrived: later requests keep the rows instead of rebuilding them. */
  readonly loaded = signal(false);
  readonly refreshing = computed(() => this.loading() && this.loaded());
  /** The search the rows on screen belong to, so captions never run ahead of the data. */
  readonly resultTerm = signal('');
  /** The row of the patient just added or edited. */
  readonly savedId = signal<number | null>(null);
  private changedId: number | null = null;

  readonly trackById = (_: number, patient: Patient): number => patient.id;

  constructor() {
    this.conditionsStore.load();

    this.refresh
      .pipe(
        // switchMap cancels the previous request, so a slow old answer can never replace a newer one.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.api
            .list({ q: this.searchTerm(), page: this.pageIndex() + 1, size: this.pageSize() })
            .pipe(
              catchError((err: unknown) => {
                this.loading.set(false);
                this.loaded.set(false);
                this.error.set(
                  this.results.message(
                    err,
                    'تعذر تحميل قائمة المرضى. تحقق من الاتصال وأعد المحاولة.',
                  ),
                );
                return EMPTY;
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.savedId.set(this.changedId);
        this.resultTerm.set(this.searchTerm());
        this.patients.set(page.items);
        this.total.set(page.total);
        this.loading.set(false);
        this.loaded.set(true);
      });
    this.loadPatients();

    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((term) => {
        this.forgetSaved();
        this.searchTerm.set(term);
        this.pageIndex.set(0);
        this.loadPatients();
      });
  }

  loadPatients(): void {
    this.refresh.next();
  }

  onPage(event: PagerChange): void {
    this.forgetSaved();
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadPatients();
  }

  clearSearch(): void {
    this.forgetSaved();
    this.searchControl.setValue('', { emitEvent: false });
    this.searchTerm.set('');
    this.pageIndex.set(0);
    this.loadPatients();
  }

  onRowAnimationEnd(id: number): void {
    if (this.savedId() === id) this.forgetSaved();
  }

  private forgetSaved(): void {
    this.changedId = null;
    this.savedId.set(null);
  }

  openAdd(): void {
    this.openDialog();
  }

  openEdit(patient: Patient): void {
    this.openDialog(patient);
  }

  formatAge(birthDate: string): string {
    const years = calculateAgeYears(birthDate);
    if (years === null) return '—';
    return years === 0 ? 'أقل من سنة' : `${years} سنة`;
  }

  /** First letters of the first two names, for the avatar circle. */
  initials(fullName: string): string {
    return fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join('');
  }

  moreNames(conditions: MedicalCondition[]): string {
    return conditions
      .slice(2)
      .map((c) => c.nameAr)
      .join('، ');
  }

  patientConditions(ids: number[]): MedicalCondition[] {
    const mapById = this.conditionsMap();
    return ids.map((id) => mapById.get(id)).filter((c): c is MedicalCondition => Boolean(c));
  }

  private openDialog(patient?: Patient): void {
    const ref = this.dialog.open<PatientDialog, PatientDialogData, Patient | undefined>(
      PatientDialog,
      {
        width: '560px',
        maxWidth: '95vw',
        data: {
          patient,
          conditions: this.conditions(),
        },
      },
    );

    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.changedId = saved.id;
        this.loadPatients();
      }
    });
  }
}
