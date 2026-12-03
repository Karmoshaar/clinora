import { Routes } from '@angular/router';

import { PatientProfile } from './patient-profile';

/** Mounted at /patients/:id. */
export const PATIENT_PROFILE_ROUTES: Routes = [
  { path: '', component: PatientProfile, title: 'ملف المريض | CLINORA' },
];
