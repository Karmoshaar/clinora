import { Capability, ROLE_CAPABILITIES, hasCapability, rolesWithCapability } from './permissions';

describe('permissions map', () => {
  it('grants Admin and Receptionist patients.manage, while Doctor can view patients only', () => {
    expect(hasCapability('Admin', 'patients.view')).toBe(true);
    expect(hasCapability('Admin', 'patients.manage')).toBe(true);

    expect(hasCapability('Receptionist', 'patients.view')).toBe(true);
    expect(hasCapability('Receptionist', 'patients.manage')).toBe(true);

    expect(hasCapability('Doctor', 'patients.view')).toBe(true);
    expect(hasCapability('Doctor', 'patients.manage')).toBe(false);
  });

  it('restricts Admin-only capabilities and denies everything when signed out', () => {
    const adminOnly: Capability[] = [
      'users.manage',
      'audit.view',
      'doctors.manage',
      'services.manage',
    ];
    for (const cap of adminOnly) {
      expect(rolesWithCapability(cap)).toEqual(['Admin']);
    }

    for (const cap of ROLE_CAPABILITIES.Admin) {
      expect(hasCapability(null, cap)).toBe(false);
    }
  });
});
