import { Routes } from '@angular/router';

import { AppointmentsCalendar } from './appointments-calendar/appointments-calendar';

export const APPOINTMENTS_ROUTES: Routes = [
  { path: '', component: AppointmentsCalendar, title: 'المواعيد | CLINORA' },
];
