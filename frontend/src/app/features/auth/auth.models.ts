export type Role = 'Admin' | 'Receptionist' | 'Doctor';

export const ROLE_LABELS: Record<Role, string> = {
  Admin: 'مدير النظام',
  Receptionist: 'موظف الاستقبال',
  Doctor: 'طبيب',
};

export interface LoginRequest {
  email: string;
  password: string;
}

/** Response of POST /api/auth/login (agreed contract). */
export interface LoginResponse {
  token: string;
  role: Role;
  fullName: string;
}

export type Session = LoginResponse;
