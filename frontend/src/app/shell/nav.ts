import { Routes } from '@angular/router';
import { Capability, hasCapability, Role } from '@core/auth';

/** Menu entry a feature declares on its top-level route: data: nav('الرئيسية', 'home', 'dashboard.view'). */
export interface NavData {
  label: string;
  icon: string;
  /** Who sees the entry. Use the same capability in capabilityGuard on that route. */
  capability: Capability;
}

export interface NavItem extends NavData {
  path: string;
}

export const nav = (label: string, icon: string, capability: Capability) => ({
  nav: { label, icon, capability } satisfies NavData,
});

/** The sidebar is built from route data, so a new feature appears by declaring its route. */
export function navItems(routes: Routes, role: Role | null): NavItem[] {
  return routes.flatMap((route) => {
    const data = route.data?.['nav'] as NavData | undefined;
    if (!data || route.path === undefined) return [];
    if (!hasCapability(role, data.capability)) return [];
    return [{ ...data, path: `/${route.path}` }];
  });
}
