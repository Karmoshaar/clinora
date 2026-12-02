// Screens other features may open. Kept apart from index.ts, which the app loads at startup:
// exporting components there would put them in the first download.
export { AppointmentDetails, formatDayLabel } from './appointment-details/appointment-details';
export type {
  AppointmentDetailsData,
  AppointmentDetailsResult,
} from './appointment-details/appointment-details';
export { AppointmentDialog } from './appointment-dialog/appointment-dialog';
export type { AppointmentDialogData } from './appointment-dialog/appointment-dialog';
