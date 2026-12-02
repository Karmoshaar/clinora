import { Role } from './auth.models';

const ALL: readonly Role[] = ['Admin', 'Receptionist', 'Doctor'];
const ADMIN_AND_RECEPTION: readonly Role[] = ['Admin', 'Receptionist'];
const ADMIN: readonly Role[] = ['Admin'];
const DOCTOR: readonly Role[] = ['Doctor'];

/**
 * The only place that says who may do what in the UI. One row per capability, grouped like the
 * permissions matrix in the SRS (section 2.2.1). The server enforces the same rules and also
 * the limits that are not role-wide: a doctor sees only their own appointments, reception's
 * discount is capped at 10%.
 */
export const CAPABILITY_ROLES = {
  'dashboard.view': ALL,

  'patients.view': ALL,
  'patients.manage': ADMIN_AND_RECEPTION,
  'medical_history.manage': ALL,

  'appointments.view': ALL,
  'appointments.view_all': ADMIN_AND_RECEPTION, // a doctor sees only their own appointments
  'appointments.manage': ADMIN_AND_RECEPTION, // book, edit, cancel, change status
  'appointments.start_exam': ALL,

  'visits.view': ALL,
  'visits.manage': DOCTOR, // only a doctor creates or edits a visit

  'attachments.view': ALL,
  'attachments.upload': ALL,
  'attachments.delete': ADMIN,

  'invoices.view': ALL,
  'invoices.pay': ADMIN_AND_RECEPTION,
  'invoices.discount': ADMIN_AND_RECEPTION,
  'invoices.void_payment': ADMIN,

  'reports.view': ALL,

  'doctors.view': ALL,
  'doctors.manage': ADMIN, // doctors, schedules and leaves
  'services.view': ALL,
  'services.manage': ADMIN,
  'users.manage': ADMIN,
  'audit.view': ADMIN,
} satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITY_ROLES;

export const ALL_ROLES: readonly Role[] = ALL;

const CAPABILITIES = Object.keys(CAPABILITY_ROLES) as Capability[];

/** The same table seen from the role side. Derived, never edited by hand. */
export const ROLE_CAPABILITIES: Record<Role, ReadonlySet<Capability>> = {
  Admin: capabilitiesOf('Admin'),
  Receptionist: capabilitiesOf('Receptionist'),
  Doctor: capabilitiesOf('Doctor'),
};

function capabilitiesOf(role: Role): ReadonlySet<Capability> {
  return new Set(CAPABILITIES.filter((capability) => CAPABILITY_ROLES[capability].includes(role)));
}

export function hasCapability(role: Role | null, capability: Capability): boolean {
  return role !== null && CAPABILITY_ROLES[capability].includes(role);
}

export function rolesWithCapability(capability: Capability): Role[] {
  return ALL_ROLES.filter((role) => hasCapability(role, capability));
}
