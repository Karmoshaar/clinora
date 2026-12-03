import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { filter } from 'rxjs';

import { ResultHandler } from '@core/http';
import { MedicalCondition } from '@core/lookups';
import { UnsavedWorkService } from '@core/unsaved-work';
import { normalizeDigits } from '@shared/date/digits';
import { provideIsoDates } from '@shared/date/iso-date-adapter';
import { PatientsApi } from '../patients-api';
import { Gender, Patient, PatientUpsertRequest } from '../patients.models';

export interface PatientDialogData {
  patient?: Patient;
  conditions: MedicalCondition[];
  /** Prefill for a new patient, e.g. what was typed in a search box. */
  draft?: { fullName?: string; phone?: string };
}

export function todayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function nonBlankValidator(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim().length > 0 ? null : { blank: true };
}

export function notFutureDateValidator(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value;
  if (!value) return null;
  return value > todayIsoDate() ? { futureDate: true } : null;
}

@Component({
  selector: 'app-patient-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  providers: provideIsoDates(),
  templateUrl: './patient-dialog.html',
  styleUrl: './patient-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDialog {
  private readonly api = inject(PatientsApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<PatientDialog, Patient | undefined>);
  readonly data = inject<PatientDialogData>(MAT_DIALOG_DATA);

  readonly isEdit = Boolean(this.data.patient);
  readonly maxDate = todayIsoDate();
  readonly saving = signal(false);
  readonly submitError = signal('');

  private readonly initialConditions = new Set(this.data.patient?.conditions ?? []);
  readonly allergies = computed(() => this.data.conditions.filter((c) => c.type === 'Allergy'));
  readonly chronicConditions = computed(() =>
    this.data.conditions.filter((c) => c.type === 'Chronic'),
  );

  readonly selectedConditions = signal<Set<number>>(new Set(this.initialConditions));

  readonly form = inject(NonNullableFormBuilder).group({
    fullName: [
      this.data.patient?.fullName ?? this.data.draft?.fullName ?? '',
      [Validators.required, nonBlankValidator],
    ],
    nationalId: [this.data.patient?.nationalId ?? ''],
    phone: [
      this.data.patient?.phone ?? this.data.draft?.phone ?? '',
      [Validators.required, Validators.pattern(/^\d{7,15}$/)],
    ],
    birthDate: [this.data.patient?.birthDate ?? '', [Validators.required, notFutureDateValidator]],
    gender: [(this.data.patient?.gender ?? 'F') as Gender, [Validators.required]],
    address: [this.data.patient?.address ?? ''],
  });

  constructor() {
    this.dialogRef.disableClose = true;
    this.dialogRef
      .backdropClick()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.requestClose());
    this.dialogRef
      .keydownEvents()
      .pipe(
        filter((e) => e.key === 'Escape'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.requestClose());

    for (const control of [this.form.controls.phone, this.form.controls.nationalId]) {
      control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
        const normalized = normalizeDigits(value);
        if (normalized !== value) {
          control.setValue(normalized, { emitEvent: false });
        }
      });
    }
  }

  isConditionSelected(id: number): boolean {
    return this.selectedConditions().has(id);
  }

  toggleCondition(id: number, checked: boolean): void {
    const next = new Set(this.selectedConditions());
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selectedConditions.set(next);
  }

  isDirty(): boolean {
    if (this.form.dirty) return true;
    const current = this.selectedConditions();
    if (current.size !== this.initialConditions.size) return true;
    for (const id of current) {
      if (!this.initialConditions.has(id)) return true;
    }
    return false;
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.isDirty()).subscribe((confirmed) => {
      if (confirmed) {
        this.dialogRef.close();
      }
    });
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: PatientUpsertRequest = {
      fullName: raw.fullName.trim(),
      phone: raw.phone.trim(),
      birthDate: raw.birthDate,
      gender: raw.gender,
      nationalId: raw.nationalId.trim() || null,
      address: raw.address.trim() || null,
      conditions: Array.from(this.selectedConditions()),
    };

    this.saving.set(true);
    this.submitError.set('');

    const request$ = this.data.patient
      ? this.api.update(this.data.patient.id, payload)
      : this.api.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.results.success(this.isEdit ? 'تم تحديث بيانات المريض.' : 'تمت إضافة المريض.');
        this.dialogRef.close(saved);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        if (err.status === 409) {
          const message = this.results.message(err, 'رقم الهوية مسجل مسبقاً لمريض آخر.');
          this.form.controls.nationalId.setErrors({ duplicate: message });
          this.form.controls.nationalId.markAsTouched();
          return;
        }
        this.submitError.set(this.results.message(err, 'تعذر حفظ بيانات المريض. أعد المحاولة.'));
      },
    });
  }
}
