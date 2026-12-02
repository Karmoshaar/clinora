import { Routes } from '@angular/router';
import { Capability, Role, hasCapability } from '@core/auth';

/** Menu entry a feature declares on its top-level route: data: nav('الرئيسية', 'home', 'dashboard.view'). */
export interface NavData {
  label: string;
  icon: string;
  capability?: Capability;
  roles?: Role[];
}

export interface NavItem extends NavData {
  path: string;
}

export const nav = (label: string, icon: string, access?: Capability | Role[]) => ({
  nav: (typeof access === 'string'
    ? { label, icon, capability: access }
    : { label, icon, roles: access }) satisfies NavData,
});

/** The sidebar is built from route data, so a new feature appears by declaring its route. */
export function navItems(routes: Routes, role: Role | null): NavItem[] {
  return routes.flatMap((route) => {
    const data = route.data?.['nav'] as NavData | undefined;
    if (!data || route.path === undefined) return [];
    if (data.capability && !hasCapability(role, data.capability)) return [];
    if (data.roles && (role === null || !data.roles.includes(role))) return [];
    return [{ ...data, path: `/${route.path}` }];
  });
}
