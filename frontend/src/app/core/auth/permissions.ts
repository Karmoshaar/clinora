import { Role } from './auth.models';

export type Capability =
  | 'dashboard.view'
  | 'patients.view'
  | 'patients.manage'
  | 'medical_history.manage'
  | 'appointments.view'
  | 'appointments.manage'
  | 'visits.view'
  | 'visits.manage'
  | 'invoices.view'
  | 'invoices.pay'
  | 'invoices.void_payment'
  | 'reports.view'
  | 'doctors.manage'
  | 'services.manage'
  | 'users.manage'
  | 'audit.view';

export const ALL_ROLES: readonly Role[] = ['Admin', 'Receptionist', 'Doctor'];

/** Single source of truth for what each role may do in the UI. Server still enforces everything. */
export const ROLE_CAPABILITIES: Record<Role, ReadonlySet<Capability>> = {
  Admin: new Set<Capability>([
    'dashboard.view',
    'patients.view',
    'patients.manage',
    'medical_history.manage',
    'appointments.view',
    'appointments.manage',
    'visits.view',
    'visits.manage',
    'invoices.view',
    'invoices.pay',
    'invoices.void_payment',
    'reports.view',
    'doctors.manage',
    'services.manage',
    'users.manage',
    'audit.view',
  ]),
  Receptionist: new Set<Capability>([
    'dashboard.view',
    'patients.view',
    'patients.manage',
    'medical_history.manage',
    'appointments.view',
    'appointments.manage',
    'visits.view',
    'invoices.view',
    'invoices.pay',
    'reports.view',
  ]),
  Doctor: new Set<Capability>([
    'dashboard.view',
    'patients.view',
    'medical_history.manage',
    'appointments.view',
    'visits.view',
    'visits.manage',
    'invoices.view',
    'reports.view',
  ]),
};

export function hasCapability(role: Role | null, capability: Capability): boolean {
  return role !== null && ROLE_CAPABILITIES[role].has(capability);
}

export function rolesWithCapability(capability: Capability): Role[] {
  return ALL_ROLES.filter((role) => hasCapability(role, capability));
}
