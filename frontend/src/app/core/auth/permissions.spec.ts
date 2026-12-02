import { Role } from './auth.models';
import {
  ALL_ROLES,
  CAPABILITY_ROLES,
  Capability,
  ROLE_CAPABILITIES,
  hasCapability,
  rolesWithCapability,
} from './permissions';

/**
 * The permissions matrix of the SRS (section 2.2.1), written out by hand on purpose.
 * Order: Admin, Receptionist, Doctor. If you change permissions.ts, this table must change too,
 * and so must the SRS: a failing row means the code and the requirements disagree.
 */
const SRS_MATRIX: Record<Capability, [boolean, boolean, boolean]> = {
  'dashboard.view': [true, true, true],
  'patients.view': [true, true, true],
  'patients.manage': [true, true, false],
  'medical_history.manage': [true, true, true],
  'appointments.view': [true, true, true],
  'appointments.view_all': [true, true, false],
  'appointments.manage': [true, true, false],
  'appointments.start_exam': [true, true, true],
  'visits.view': [true, true, true],
  'visits.manage': [false, false, true],
  'attachments.view': [true, true, true],
  'attachments.upload': [true, true, true],
  'attachments.delete': [true, false, false],
  'invoices.view': [true, true, true],
  'invoices.pay': [true, true, false],
  'invoices.discount': [true, true, false],
  'invoices.void_payment': [true, false, false],
  'reports.view': [true, true, true],
  'doctors.view': [true, true, true],
  'doctors.manage': [true, false, false],
  'services.view': [true, true, true],
  'services.manage': [true, false, false],
  'users.manage': [true, false, false],
  'audit.view': [true, false, false],
};

describe('permissions map', () => {
  it('matches the SRS matrix for every capability and role', () => {
    const roles: Role[] = ['Admin', 'Receptionist', 'Doctor'];
    for (const [capability, expected] of Object.entries(SRS_MATRIX) as [Capability, boolean[]][]) {
      roles.forEach((role, i) => {
        expect(hasCapability(role, capability), `${role} -> ${capability}`).toBe(expected[i]);
      });
    }
  });

  it('has no capability missing from the SRS table, and none extra', () => {
    expect(Object.keys(CAPABILITY_ROLES).sort()).toEqual(Object.keys(SRS_MATRIX).sort());
  });

  it('lets only a doctor create visits, while admin and reception can only view them', () => {
    expect(rolesWithCapability('visits.manage')).toEqual(['Doctor']);
    expect(hasCapability('Admin', 'visits.view')).toBe(true);
    expect(hasCapability('Receptionist', 'visits.view')).toBe(true);
  });

  it('gives Receptionist and Doctor read access to doctors and services, but not management', () => {
    for (const role of ['Receptionist', 'Doctor'] as Role[]) {
      expect(hasCapability(role, 'doctors.view')).toBe(true);
      expect(hasCapability(role, 'services.view')).toBe(true);
      expect(hasCapability(role, 'doctors.manage')).toBe(false);
      expect(hasCapability(role, 'services.manage')).toBe(false);
    }
  });

  it('derives the role view from the same table', () => {
    for (const role of ALL_ROLES) {
      for (const capability of ROLE_CAPABILITIES[role]) {
        expect(hasCapability(role, capability)).toBe(true);
      }
    }
  });

  it('denies everything when nobody is signed in', () => {
    for (const capability of Object.keys(CAPABILITY_ROLES) as Capability[]) {
      expect(hasCapability(null, capability)).toBe(false);
    }
  });
});
