import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { AppointmentsApi } from '../appointments-api';
import { Appointment, AppointmentStatus, STATUS_LABELS } from '../appointments.models';

export interface AppointmentDetailsData {
  appointment: Appointment;
}

/** 'changed' means the status moved, 'edit' asks the caller to open the booking dialog. */
export type AppointmentDetailsResult = 'changed' | 'edit' | undefined;

interface StatusAction {
  to: AppointmentStatus;
  label: string;
  done: string;
  primary: boolean;
}

const ACTIONS: Record<AppointmentStatus, StatusAction[]> = {
  Scheduled: [
    { to: 'CheckedIn', label: 'تسجيل الحضور', done: 'تم تسجيل الحضور.', primary: true },
    { to: 'NoShow', label: 'لم يحضر', done: 'تم تسجيل عدم الحضور.', primary: false },
    { to: 'Cancelled', label: 'إلغاء الموعد', done: 'تم إلغاء الموعد.', primary: false },
  ],
  CheckedIn: [
    { to: 'InProgress', label: 'بدء الكشف', done: 'تم بدء الكشف.', primary: true },
    { to: 'Cancelled', label: 'إلغاء الموعد', done: 'تم إلغاء الموعد.', primary: false },
  ],
  InProgress: [],
  Completed: [],
  Cancelled: [],
  NoShow: [],
};

@Component({
  selector: 'app-appointment-details',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './appointment-details.html',
  styleUrl: './appointment-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentDetails {
  private readonly api = inject(AppointmentsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly dialogRef = inject(MatDialogRef<AppointmentDetails, AppointmentDetailsResult>);
  readonly appointment = inject<AppointmentDetailsData>(MAT_DIALOG_DATA).appointment;

  readonly statusLabel = STATUS_LABELS[this.appointment.status];
  readonly busy = signal(false);
  readonly error = signal('');

  /** Buttons depend on the status and on what the signed-in role may do. */
  readonly actions = computed(() =>
    ACTIONS[this.appointment.status].filter((action) =>
      action.to === 'InProgress'
        ? this.auth.can('appointments.start_exam')
        : this.auth.can('appointments.manage'),
    ),
  );
  readonly canEdit = computed(
    () => this.appointment.status === 'Scheduled' && this.auth.can('appointments.manage'),
  );

  change(action: StatusAction): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.api.changeStatus(this.appointment.id, action.to).subscribe({
      next: () => {
        this.results.success(action.done);
        this.dialogRef.close('changed');
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.error.set(this.results.message(err, 'تعذر تحديث حالة الموعد. أعد المحاولة.'));
      },
    });
  }

  edit(): void {
    this.dialogRef.close('edit');
  }
}
