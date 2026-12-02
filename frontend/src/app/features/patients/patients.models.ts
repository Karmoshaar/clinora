export type Gender = 'M' | 'F';

export type ConditionType = 'Chronic' | 'Allergy';

export interface MedicalCondition {
  id: number;
  type: ConditionType;
  nameAr: string;
  nameEn: string;
}

export interface Patient {
  id: number;
  fullName: string;
  phone: string;
  birthDate: string;
  gender: Gender;
  nationalId?: string | null;
  address?: string | null;
  conditions: number[];
  lastVisitDate?: string | null;
}

export interface PatientUpsertRequest {
  fullName: string;
  phone: string;
  birthDate: string;
  gender: Gender;
  nationalId?: string | null;
  address?: string | null;
  conditions: number[];
}

export interface PatientsQuery {
  q?: string;
  page: number;
  size: number;
}

export interface PatientsPage {
  items: Patient[];
  total: number;
}

export interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}
