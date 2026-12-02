export type ConditionType = 'Chronic' | 'Allergy';

export interface DoctorOption {
  id: number;
  fullName: string;
}

export interface MedicalCondition {
  id: number;
  type: ConditionType;
  nameAr: string;
  nameEn: string;
}
