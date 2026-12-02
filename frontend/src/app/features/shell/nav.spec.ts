import { Routes } from '@angular/router';

import { nav, navItems } from './nav';

const routes: Routes = [
  { path: 'dashboard', data: nav('الرئيسية', 'home') },
  { path: 'users', data: nav('المستخدمون', 'group', ['Admin']) },
  { path: 'patients', data: nav('المرضى', 'people', ['Admin', 'Receptionist', 'Doctor']) },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'internal' },
];

describe('navItems', () => {
  it('lists only routes that declare a menu entry', () => {
    expect(navItems(routes, 'Admin').map((i) => i.path)).toEqual([
      '/dashboard',
      '/users',
      '/patients',
    ]);
  });

  it('hides entries the role is not allowed to open', () => {
    expect(navItems(routes, 'Doctor').map((i) => i.label)).toEqual(['الرئيسية', 'المرضى']);
  });

  it('shows nothing restricted when nobody is signed in', () => {
    expect(navItems(routes, null).map((i) => i.path)).toEqual(['/dashboard']);
  });
});
