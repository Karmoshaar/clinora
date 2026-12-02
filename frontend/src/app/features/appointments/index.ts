// Public API of the appointments feature. Other features import ONLY from '@features/appointments'.
export { AppointmentsApi, HttpAppointmentsApi } from './appointments-api';
export { MockAppointmentsApi } from './mock-appointments-api';
export type { Appointment, AppointmentStatus } from './appointments.models';
export { ACTIVE_STATUSES, STATUS_LABELS } from './appointments.models';
export { SLOT_COUNT, slotIndex, slotTime, todayIso } from './appointments.time';
