import { Routes } from '@angular/router';

import { PatientsList } from './patients-list/patients-list';

export const PATIENTS_ROUTES: Routes = [
  { path: '', component: PatientsList, title: 'المرضى | CLINORA' },
];
