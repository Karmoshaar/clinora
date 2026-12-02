import { Routes } from '@angular/router';
import { Role } from '@features/auth';

/** Menu entry a feature declares on its top-level route: data: nav('الرئيسية', 'home'). */
export interface NavData {
  label: string;
  icon: string;
  /** Leave empty for every signed-in user. The route must also use roleGuard. */
  roles?: Role[];
}

export interface NavItem extends NavData {
  path: string;
}

export const nav = (label: string, icon: string, roles?: Role[]) => ({
  nav: { label, icon, roles } satisfies NavData,
});

/** The sidebar is built from route data, so a new feature appears by declaring its route. */
export function navItems(routes: Routes, role: Role | null): NavItem[] {
  return routes.flatMap((route) => {
    const data = route.data?.['nav'] as NavData | undefined;
    if (!data || route.path === undefined) return [];
    if (data.roles && (role === null || !data.roles.includes(role))) return [];
    return [{ ...data, path: `/${route.path}` }];
  });
}
