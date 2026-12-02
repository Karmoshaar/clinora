import { Routes } from '@angular/router';

import { nav, navItems } from './nav';

const routes: Routes = [
  { path: 'dashboard', data: nav('الرئيسية', 'home', 'dashboard.view') },
  { path: 'users', data: nav('المستخدمون', 'group', 'users.manage') },
  { path: 'patients', data: nav('المرضى', 'people', 'patients.view') },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'internal' },
];

describe('navItems', () => {
  it('lists only routes allowed for Admin', () => {
    expect(navItems(routes, 'Admin').map((i) => i.path)).toEqual([
      '/dashboard',
      '/users',
      '/patients',
    ]);
  });

  it('hides capability-restricted entries from Doctor and Receptionist', () => {
    expect(navItems(routes, 'Doctor').map((i) => i.label)).toEqual(['الرئيسية', 'المرضى']);
    expect(navItems(routes, 'Receptionist').map((i) => i.label)).toEqual(['الرئيسية', 'المرضى']);
  });

  it('shows nothing when nobody is signed in', () => {
    expect(navItems(routes, null)).toEqual([]);
  });
});
