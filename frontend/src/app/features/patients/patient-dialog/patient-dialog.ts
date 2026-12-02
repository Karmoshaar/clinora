import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';

import { Toast } from '@shared/ui/toast';
import { PatientsApi } from '../patients-api';
import {
  Gender,
  MedicalCondition,
  Patient,
  PatientUpsertRequest,
  ProblemDetails,
} from '../patients.models';

export interface PatientDialogData {
  patient?: Patient;
  conditions: MedicalCondition[];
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
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './patient-dialog.html',
  styleUrl: './patient-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDialog {
  private readonly api = inject(PatientsApi);
  private readonly toast = inject(Toast);
  private readonly dialogRef = inject(MatDialogRef<PatientDialog, Patient | undefined>);
  readonly data = inject<PatientDialogData>(MAT_DIALOG_DATA);

  readonly isEdit = Boolean(this.data.patient);
  readonly maxDate = todayIsoDate();
  readonly saving = signal(false);
  readonly submitError = signal('');

  readonly allergies = computed(() => this.data.conditions.filter((c) => c.type === 'Allergy'));
  readonly chronicConditions = computed(() =>
    this.data.conditions.filter((c) => c.type === 'Chronic'),
  );

  readonly selectedConditions = signal<Set<number>>(new Set(this.data.patient?.conditions ?? []));

  readonly form = inject(NonNullableFormBuilder).group({
    fullName: [this.data.patient?.fullName ?? '', [Validators.required, nonBlankValidator]],
    nationalId: [this.data.patient?.nationalId ?? ''],
    phone: [
      this.data.patient?.phone ?? '',
      [Validators.required, Validators.pattern(/^\d{7,15}$/)],
    ],
    birthDate: [this.data.patient?.birthDate ?? '', [Validators.required, notFutureDateValidator]],
    gender: [(this.data.patient?.gender ?? 'F') as Gender, [Validators.required]],
    address: [this.data.patient?.address ?? ''],
  });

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
        this.toast.show(this.isEdit ? 'تم تحديث بيانات المريض.' : 'تمت إضافة المريض.');
        this.dialogRef.close(saved);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        const body = err.error as ProblemDetails | undefined;
        if (err.status === 409) {
          const message = body?.detail || body?.title || 'رقم الهوية مسجل مسبقاً لمريض آخر.';
          this.form.controls.nationalId.setErrors({ duplicate: message });
          this.form.controls.nationalId.markAsTouched();
          return;
        }
        this.submitError.set(
          body?.detail || body?.title || 'تعذر حفظ بيانات المريض. أعد المحاولة.',
        );
      },
    });
  }
}
