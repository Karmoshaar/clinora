import { Injectable } from '@angular/core';
import { Observable, of, switchMap, timer } from 'rxjs';

import { LookupsApi } from './lookups-api';
import { DoctorOption, MedicalCondition } from './lookups.models';

export const MOCK_MEDICAL_CONDITIONS: MedicalCondition[] = [
  { id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin Allergy' },
  { id: 2, type: 'Allergy', nameAr: 'حساسية اللاتكس', nameEn: 'Latex Allergy' },
  { id: 3, type: 'Allergy', nameAr: 'حساسية المخدر الموضعي', nameEn: 'Local Anesthetic Allergy' },
  { id: 4, type: 'Allergy', nameAr: 'حساسية الأسبرين', nameEn: 'Aspirin Allergy' },
  { id: 5, type: 'Chronic', nameAr: 'داء السكري', nameEn: 'Diabetes' },
  { id: 6, type: 'Chronic', nameAr: 'ارتفاع ضغط الدم', nameEn: 'Hypertension' },
  { id: 7, type: 'Chronic', nameAr: 'أمراض القلب', nameEn: 'Heart Disease' },
  { id: 8, type: 'Chronic', nameAr: 'الربو', nameEn: 'Asthma' },
];

/** Fictional doctors for the in-browser mock. */
export const MOCK_DOCTORS: DoctorOption[] = [
  { id: 1, fullName: 'رنا الخطيب' },
  { id: 2, fullName: 'عمر السيد' },
  { id: 3, fullName: 'مايا درويش' },
];

@Injectable()
export class MockLookupsApi extends LookupsApi {
  medicalConditions(): Observable<MedicalCondition[]> {
    return timer(400).pipe(switchMap(() => of(MOCK_MEDICAL_CONDITIONS.map((c) => ({ ...c })))));
  }

  doctors(): Observable<DoctorOption[]> {
    return timer(200).pipe(switchMap(() => of(MOCK_DOCTORS.map((d) => ({ ...d })))));
  }
}
