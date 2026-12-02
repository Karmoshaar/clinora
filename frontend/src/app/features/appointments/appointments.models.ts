export type AppointmentStatus =
  'Scheduled' | 'CheckedIn' | 'InProgress' | 'Completed' | 'Cancelled' | 'NoShow';

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  Scheduled: 'مجدول',
  CheckedIn: 'حضر للعيادة',
  InProgress: 'قيد الكشف',
  Completed: 'مكتمل',
  Cancelled: 'ملغى',
  NoShow: 'لم يحضر',
};

/** Statuses that occupy a slot in the calendar. Cancelled and no-show free it. */
export const ACTIVE_STATUSES: readonly AppointmentStatus[] = [
  'Scheduled',
  'CheckedIn',
  'InProgress',
  'Completed',
];

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  /** yyyy-MM-dd */
  date: string;
  /** HH:mm */
  startTime: string;
  /** HH:mm */
  endTime: string;
  status: AppointmentStatus;
  note?: string | null;
}

export interface AppointmentUpsertRequest {
  patientId: number;
  doctorId: number;
  date: string;
  startTime: string;
  endTime: string;
  note?: string | null;
}

export interface AppointmentsQuery {
  /** yyyy-MM-dd, inclusive */
  from: string;
  /** yyyy-MM-dd, inclusive */
  to: string;
  doctorId?: number;
}
