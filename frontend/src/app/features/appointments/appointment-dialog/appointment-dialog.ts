import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { EMPTY, catchError, debounceTime, filter, of, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { DoctorOption, MedicalConditionsStore } from '@core/lookups';
import { UnsavedWorkService } from '@core/unsaved-work';
import { provideIsoDates } from '@shared/date/iso-date-adapter';
import { Patient, PatientsApi } from '@features/patients';
import { PatientDialog, PatientDialogData } from '@features/patients/ui';
import { normalizeDigits } from '@shared/date/digits';
import { AppointmentsApi } from '../appointments-api';
import { Appointment } from '../appointments.models';
import { END_TIMES, SLOT_MINUTES, START_TIMES, slotIndex, slotTime } from '../appointments.time';

export interface AppointmentDialogData {
  doctors: DoctorOption[];
  /** Set when editing. */
  appointment?: Appointment;
  /** Prefill when the user clicked an empty slot. */
  doctorId?: number;
  /** Set when booking from a patient's file: the patient is fixed. */
  patient?: Pick<Patient, 'id' | 'fullName'>;
  date: string;
  startTime?: string;
}

function patientChosen(control: AbstractControl): ValidationErrors | null {
  const value = control.value as Patient | string | null;
  return value && typeof value === 'object' ? null : { patient: true };
}

function endAfterStart(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startTime')?.value as string;
  const end = group.get('endTime')?.value as string;
  return start && end && slotIndex(end) <= slotIndex(start) ? { endBeforeStart: true } : null;
}

@Component({
  selector: 'app-appointment-dialog',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  providers: provideIsoDates(),
  templateUrl: './appointment-dialog.html',
  styleUrl: './appointment-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentDialog {
  private readonly api = inject(AppointmentsApi);
  private readonly patientsApi = inject(PatientsApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<AppointmentDialog, Appointment | undefined>);
  readonly data = inject<AppointmentDialogData>(MAT_DIALOG_DATA);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly conditions = inject(MedicalConditionsStore);
  readonly canAddPatient = this.auth.can('patients.manage');
  /** The text that matched nobody, offered as a new patient. */
  readonly unmatched = signal('');

  readonly isEdit = Boolean(this.data.appointment);
  readonly startTimes = START_TIMES;
  readonly endTimes = END_TIMES;
  readonly saving = signal(false);
  readonly submitError = signal('');
  readonly patientOptions = signal<Patient[]>([]);
  readonly searching = signal(false);

  readonly form = inject(NonNullableFormBuilder).group(
    {
      patient: [null as Patient | string | null, [patientChosen]],
      doctorId: [
        (this.data.appointment?.doctorId ?? this.data.doctorId ?? null) as number | null,
        [Validators.required],
      ],
      date: [this.data.appointment?.date ?? this.data.date, [Validators.required]],
      startTime: [
        this.data.appointment?.startTime ?? this.data.startTime ?? '',
        [Validators.required],
      ],
      endTime: [
        this.data.appointment?.endTime ?? this.defaultEnd(this.data.startTime),
        [Validators.required],
      ],
      note: [this.data.appointment?.note ?? ''],
    },
    { validators: [endAfterStart] },
  );

  constructor() {
    const existing = this.data.appointment;
    if (existing) {
      // Edit keeps the same patient: the name is shown, the id is what is sent.
      this.form.controls.patient.setValue({
        id: existing.patientId,
        fullName: existing.patientName,
      } as Patient);
      this.form.controls.patient.disable();
    } else if (this.data.patient) {
      this.form.controls.patient.setValue(this.data.patient as Patient);
      this.form.controls.patient.disable();
    }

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

    // switchMap: a slow old search can never replace the answer to a newer one.
    this.form.controls.patient.valueChanges
      .pipe(
        filter((value): value is string => typeof value === 'string'),
        debounceTime(250),
        switchMap((term) => {
          const q = term.trim();
          this.unmatched.set('');
          if (!q) {
            this.patientOptions.set([]);
            return EMPTY;
          }
          this.searching.set(true);
          return this.patientsApi
            .list({ q, page: 1, size: 8 })
            .pipe(catchError(() => of({ items: [] as Patient[], total: 0 })));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.patientOptions.set(page.items);
        this.searching.set(false);
        const typed = this.form.controls.patient.value;
        if (page.items.length === 0 && typeof typed === 'string') this.unmatched.set(typed.trim());
      });

    this.form.controls.patient.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        if (typeof value !== 'string') this.unmatched.set('');
      });
    this.conditions.load();

    // Picking a start time proposes an end time one hour later, still editable.
    this.form.controls.startTime.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((start) => {
        const end = this.form.controls.endTime.value;
        if (!end || slotIndex(end) <= slotIndex(start)) {
          this.form.controls.endTime.setValue(this.defaultEnd(start));
        }
      });
  }

  displayPatient = (patient: Patient | string | null): string =>
    patient && typeof patient === 'object' ? patient.fullName : '';

  private defaultEnd(start?: string): string {
    if (!start) return '';
    const last = END_TIMES[END_TIMES.length - 1];
    const wanted = slotTime(slotIndex(start) + 60 / SLOT_MINUTES);
    return slotIndex(wanted) > slotIndex(last) ? last : wanted;
  }

  /** Registers the patient without losing what is already filled in the booking. */
  addPatient(): void {
    const typed = this.unmatched();
    const digits = normalizeDigits(typed).replace(/\s/g, '');
    const draft = /^\d+$/.test(digits) ? { phone: digits } : { fullName: typed };
    this.dialog
      .open<PatientDialog, PatientDialogData, Patient | undefined>(PatientDialog, {
        width: '560px',
        maxWidth: '95vw',
        data: { conditions: this.conditions.conditions(), draft },
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) return;
        this.form.controls.patient.setValue(saved);
        this.form.controls.patient.markAsDirty();
        this.unmatched.set('');
      });
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.form.dirty).subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close();
    });
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const patient = raw.patient as Patient;
    const payload = {
      patientId: patient.id,
      doctorId: raw.doctorId as number,
      date: raw.date,
      startTime: raw.startTime,
      endTime: raw.endTime,
      note: raw.note.trim() || null,
    };

    this.saving.set(true);
    this.submitError.set('');
    const request$ = this.data.appointment
      ? this.api.update(this.data.appointment.id, payload)
      : this.api.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.results.success(this.isEdit ? 'تم حفظ التعديلات.' : 'تم حجز الموعد.');
        this.dialogRef.close(saved);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        // The 409 clash message comes from the server and is shown as is.
        this.submitError.set(this.results.message(err, 'تعذر حفظ الموعد. أعد المحاولة.'));
      },
    });
  }
}
