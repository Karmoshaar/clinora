import { Routes } from '@angular/router';

import { unsavedWorkGuard } from '@core/unsaved-work';
import { VisitList } from './visit-list';
import { VisitWorkspace } from './visit-workspace';

export const VISITS_ROUTES: Routes = [
  { path: '', component: VisitList, title: 'الزيارة | CLINORA' },
  {
    path: ':appointmentId',
    component: VisitWorkspace,
    title: 'الزيارة | CLINORA',
    canDeactivate: [unsavedWorkGuard],
  },
];
