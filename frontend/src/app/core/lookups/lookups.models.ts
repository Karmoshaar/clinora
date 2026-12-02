export type ConditionType = 'Chronic' | 'Allergy';

export interface MedicalCondition {
  id: number;
  type: ConditionType;
  nameAr: string;
  nameEn: string;
}
