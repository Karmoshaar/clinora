import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { MONTH_NAMES } from '@shared/date/iso-date-adapter';
import { AppointmentsApi } from '../appointments-api';
import { Appointment, AppointmentStatus, STATUS_LABELS } from '../appointments.models';
import { dayName } from '../appointments.time';

export interface AppointmentDetailsData {
  appointment: Appointment;
}

/** 'changed' means the status moved, 'edit' asks the caller to open the booking dialog. */
export type AppointmentDetailsResult = 'changed' | 'edit' | undefined;

interface StatusAction {
  to: AppointmentStatus;
  label: string;
  done: string;
  icon: string;
  /** Set on moves that cannot be undone: they ask first. */
  warning?: string;
  confirmLabel?: string;
}

const CHECK_IN: StatusAction = {
  to: 'CheckedIn',
  label: 'تسجيل الحضور',
  done: 'تم تسجيل الحضور.',
  icon: 'how_to_reg',
};
const START_EXAM: StatusAction = {
  to: 'InProgress',
  label: 'بدء الكشف',
  done: 'تم بدء الكشف.',
  icon: 'play_arrow',
};
const NO_SHOW: StatusAction = {
  to: 'NoShow',
  label: 'لم يحضر',
  done: 'تم تسجيل عدم الحضور.',
  icon: 'person_off',
  warning: 'سيُسجَّل أن المريض لم يحضر وتتحرر الخانة. لا يمكن التراجع بعدها.',
  confirmLabel: 'تأكيد عدم الحضور',
};
const CANCEL: StatusAction = {
  to: 'Cancelled',
  label: 'إلغاء الموعد',
  done: 'تم إلغاء الموعد.',
  icon: 'event_busy',
  warning: 'سيُلغى الموعد وتتحرر خانته. لا يمكن التراجع بعدها.',
  confirmLabel: 'تأكيد الإلغاء',
};

const ACTIONS: Record<AppointmentStatus, StatusAction[]> = {
  Scheduled: [CHECK_IN, NO_SHOW, CANCEL],
  CheckedIn: [START_EXAM, CANCEL],
  InProgress: [],
  Completed: [],
  Cancelled: [],
  NoShow: [],
};

/** "الإثنين 4 كانون الثاني 2027": words cannot be reordered by the text direction. */
export function formatDayLabel(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${dayName(iso)} ${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

@Component({
  selector: 'app-appointment-details',
  imports: [MatDialogModule, MatButtonModule, MatIconModule, RouterLink],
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
  readonly confirming = signal<StatusAction | null>(null);
  readonly dateLabel = formatDayLabel(this.appointment.date);

  /** Buttons depend on the status and on what the signed-in role may do. */
  readonly actions = computed(() =>
    ACTIONS[this.appointment.status].filter((action) =>
      action.to === 'InProgress'
        ? this.auth.can('appointments.start_exam')
        : this.auth.can('appointments.manage'),
    ),
  );
  /** The one expected next step: it gets the full width. The rest cannot be undone. */
  readonly primary = computed(() => this.actions().find((a) => !a.warning) ?? null);
  readonly secondary = computed(() => this.actions().filter((a) => a.warning));
  /** A visit exists from check-in on. Everyone with access may open it. */
  readonly hasVisit = computed(
    () =>
      ['CheckedIn', 'InProgress', 'Completed'].includes(this.appointment.status) &&
      this.auth.can('visits.view'),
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
