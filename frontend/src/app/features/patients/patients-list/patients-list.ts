import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injectable,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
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

import { AuthService } from '@features/auth';
import { PatientDialog, PatientDialogData } from '../patient-dialog/patient-dialog';
import { PatientsApi } from '../patients-api';
import { MedicalCondition, Patient, ProblemDetails } from '../patients.models';

@Injectable()
export class ArabicPaginatorIntl extends MatPaginatorIntl {
  override itemsPerPageLabel = 'عدد العناصر في الصفحة:';
  override nextPageLabel = 'الصفحة التالية';
  override previousPageLabel = 'الصفحة السابقة';
  override firstPageLabel = 'الصفحة الأولى';
  override lastPageLabel = 'الصفحة الأخيرة';

  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0 || pageSize === 0) {
      return `0 من ${length}`;
    }
    const startIndex = page * pageSize;
    const endIndex = Math.min(startIndex + pageSize, length);
    return `${startIndex + 1} – ${endIndex} من ${length}`;
  };
}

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
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  providers: [{ provide: MatPaginatorIntl, useClass: ArabicPaginatorIntl }],
  templateUrl: './patients-list.html',
  styleUrl: './patients-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientsList {
  private readonly api = inject(PatientsApi);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();

  readonly canManage = computed(() => {
    const role = this.auth.role();
    return role === 'Admin' || role === 'Receptionist';
  });
  readonly displayedColumns = computed(() =>
    this.canManage()
      ? ['fullName', 'phone', 'age', 'conditions', 'lastVisitDate', 'actions']
      : ['fullName', 'phone', 'age', 'conditions', 'lastVisitDate'],
  );

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly searchTerm = signal('');
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly total = signal(0);

  readonly patients = signal<Patient[]>([]);
  readonly conditions = signal<MedicalCondition[]>([]);
  readonly conditionsMap = computed(() => new Map(this.conditions().map((c) => [c.id, c])));

  readonly loading = signal(true);
  readonly error = signal('');

  constructor() {
    this.loadConditions();

    this.refresh
      .pipe(
        // switchMap cancels the previous request, so a slow old answer can never replace a newer one.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.api
            .list({ q: this.searchTerm(), page: this.pageIndex() + 1, size: this.pageSize() })
            .pipe(
              catchError((err: HttpErrorResponse) => {
                this.loading.set(false);
                const body = err.error as ProblemDetails | undefined;
                this.error.set(
                  body?.detail ||
                    body?.title ||
                    'تعذر تحميل قائمة المرضى. تحقق من الاتصال وأعد المحاولة.',
                );
                return EMPTY;
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.patients.set(page.items);
        this.total.set(page.total);
        this.loading.set(false);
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
        this.searchTerm.set(term);
        this.pageIndex.set(0);
        this.loadPatients();
      });
  }

  loadPatients(): void {
    this.refresh.next();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadPatients();
  }

  clearSearch(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.searchTerm.set('');
    this.pageIndex.set(0);
    this.loadPatients();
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

  patientConditions(ids: number[]): MedicalCondition[] {
    const mapById = this.conditionsMap();
    return ids.map((id) => mapById.get(id)).filter((c): c is MedicalCondition => Boolean(c));
  }

  private loadConditions(): void {
    this.api
      .medicalConditions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.conditions.set(items),
        error: () => {
          // Non-blocking: list still renders even if conditions lookup fails.
        },
      });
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
        this.loadPatients();
      }
    });
  }
}
