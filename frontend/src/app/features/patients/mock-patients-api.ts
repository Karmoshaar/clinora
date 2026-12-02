import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, switchMap, throwError, timer } from 'rxjs';

import { PatientsApi } from './patients-api';
import {
  MedicalCondition,
  Patient,
  PatientsPage,
  PatientsQuery,
  PatientUpsertRequest,
} from './patients.models';

const MOCK_DELAY_MS = 400;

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

/** Fictional sample patients for the in-browser mock (environment.useMock). */
const INITIAL_PATIENTS: Patient[] = [
  {
    id: 1,
    fullName: 'سامر حداد',
    phone: '0944000111',
    birthDate: '1992-04-18',
    gender: 'M',
    nationalId: '01010100001',
    address: 'دمشق، المزة',
    conditions: [1, 5],
    lastVisitDate: '2026-11-24',
  },
  {
    id: 2,
    fullName: 'نور الهدى الشامي',
    phone: '0933123402',
    birthDate: '1988-09-12',
    gender: 'F',
    nationalId: '01010100002',
    address: 'دمشق، المالكي',
    conditions: [6],
    lastVisitDate: '2026-11-28',
  },
  {
    id: 3,
    fullName: 'كريم المنصور',
    phone: '0955234503',
    birthDate: '1997-01-25',
    gender: 'M',
    nationalId: '01010100003',
    address: 'دمشق، أبو رمانة',
    conditions: [],
    lastVisitDate: '2026-11-20',
  },
  {
    id: 4,
    fullName: 'سارة العلي',
    phone: '0966345604',
    birthDate: '1985-06-03',
    gender: 'F',
    nationalId: '01010100004',
    address: 'دمشق، كفرسوسة',
    conditions: [2],
    lastVisitDate: '2026-10-15',
  },
  {
    id: 5,
    fullName: 'طارق النجار',
    phone: '0911456705',
    birthDate: '1979-11-30',
    gender: 'M',
    nationalId: '01010100005',
    address: 'ريف دمشق، قدسيا',
    conditions: [5, 7],
    lastVisitDate: '2026-11-19',
  },
  {
    id: 6,
    fullName: 'ديمة خوري',
    phone: '0944567806',
    birthDate: '2001-03-14',
    gender: 'F',
    nationalId: null,
    address: 'دمشق، القصاع',
    conditions: [8],
    lastVisitDate: '2026-11-30',
  },
  {
    id: 7,
    fullName: 'باسل الحسن',
    phone: '0933678907',
    birthDate: '1990-07-22',
    gender: 'M',
    nationalId: '01010100007',
    address: 'دمشق، برزة',
    conditions: [],
    lastVisitDate: null,
  },
  {
    id: 8,
    fullName: 'لينا درويش',
    phone: '0955789008',
    birthDate: '1995-12-08',
    gender: 'F',
    nationalId: '01010100008',
    address: 'دمشق، المهاجرين',
    conditions: [1],
    lastVisitDate: '2026-11-11',
  },
  {
    id: 9,
    fullName: 'وسيم الصباغ',
    phone: '0966890109',
    birthDate: '1982-02-19',
    gender: 'M',
    nationalId: '01010100009',
    address: 'دمشق، الشعلان',
    conditions: [6],
    lastVisitDate: '2026-09-29',
  },
  {
    id: 10,
    fullName: 'مها عبد الله',
    phone: '0911901210',
    birthDate: '1993-05-07',
    gender: 'F',
    nationalId: '01010100010',
    address: 'دمشق، مشروع دمر',
    conditions: [],
    lastVisitDate: '2026-11-05',
  },
  {
    id: 11,
    fullName: 'يوسف البكري',
    phone: '0944012311',
    birthDate: '2012-08-16',
    gender: 'M',
    nationalId: null,
    address: 'دمشق، المزة',
    conditions: [3],
    lastVisitDate: '2026-11-27',
  },
  {
    id: 12,
    fullName: 'هبة الزعبي',
    phone: '0933123412',
    birthDate: '1989-10-21',
    gender: 'F',
    nationalId: '01010100012',
    address: 'دمشق، ركن الدين',
    conditions: [4, 8],
    lastVisitDate: '2026-10-22',
  },
  {
    id: 13,
    fullName: 'فراس عيسى',
    phone: '0955234513',
    birthDate: '1975-03-04',
    gender: 'M',
    nationalId: '01010100013',
    address: 'ريف دمشق، جرمانا',
    conditions: [5, 6],
    lastVisitDate: '2026-11-14',
  },
  {
    id: 14,
    fullName: 'غزل معروف',
    phone: '0966345614',
    birthDate: '1999-07-11',
    gender: 'F',
    nationalId: '01010100014',
    address: 'دمشق، باب توما',
    conditions: [],
    lastVisitDate: '2026-11-02',
  },
  {
    id: 15,
    fullName: 'مازن سليمان',
    phone: '0911456715',
    birthDate: '1984-01-29',
    gender: 'M',
    nationalId: '01010100015',
    address: 'دمشق، التجارة',
    conditions: [7],
    lastVisitDate: null,
  },
  {
    id: 16,
    fullName: 'رغد طه',
    phone: '0944567816',
    birthDate: '1996-06-15',
    gender: 'F',
    nationalId: '01010100016',
    address: 'دمشق، العدوي',
    conditions: [2],
    lastVisitDate: '2026-11-26',
  },
  {
    id: 17,
    fullName: 'عمار قاسم',
    phone: '0933678917',
    birthDate: '1991-09-03',
    gender: 'M',
    nationalId: '01010100017',
    address: 'دمشق، الميدان',
    conditions: [],
    lastVisitDate: '2026-10-08',
  },
  {
    id: 18,
    fullName: 'تالا بركات',
    phone: '0955789018',
    birthDate: '2004-11-17',
    gender: 'F',
    nationalId: null,
    address: 'دمشق، الروضة',
    conditions: [1],
    lastVisitDate: '2026-11-29',
  },
  {
    id: 19,
    fullName: 'نبيل حيدر',
    phone: '0966890119',
    birthDate: '1968-04-26',
    gender: 'M',
    nationalId: '01010100019',
    address: 'دمشق، الجسر الأبيض',
    conditions: [5, 6, 7],
    lastVisitDate: '2026-11-18',
  },
  {
    id: 20,
    fullName: 'سلمى فرحات',
    phone: '0911901220',
    birthDate: '1994-08-09',
    gender: 'F',
    nationalId: '01010100020',
    address: 'دمشق، مساكن برزة',
    conditions: [],
    lastVisitDate: '2026-11-09',
  },
  {
    id: 21,
    fullName: 'أنس الخطيب',
    phone: '0944012321',
    birthDate: '1987-12-13',
    gender: 'M',
    nationalId: '01010100021',
    address: 'ريف دمشق، صحنايا',
    conditions: [8],
    lastVisitDate: '2026-10-30',
  },
  {
    id: 22,
    fullName: 'يارا شاهين',
    phone: '0933123422',
    birthDate: '2000-02-28',
    gender: 'F',
    nationalId: '01010100022',
    address: 'دمشق، الصالحية',
    conditions: [],
    lastVisitDate: null,
  },
  {
    id: 23,
    fullName: 'زياد الحموي',
    phone: '0955234523',
    birthDate: '1980-05-20',
    gender: 'M',
    nationalId: '01010100023',
    address: 'دمشق، باب مصلى',
    conditions: [3, 6],
    lastVisitDate: '2026-11-21',
  },
  {
    id: 24,
    fullName: 'مريم عودة',
    phone: '0966345624',
    birthDate: '1991-10-05',
    gender: 'F',
    nationalId: '01010100024',
    address: 'دمشق، دويلعة',
    conditions: [],
    lastVisitDate: '2026-11-12',
  },
  {
    id: 25,
    fullName: 'رامي السعيد',
    phone: '0911456725',
    birthDate: '1986-03-19',
    gender: 'M',
    nationalId: '01010100025',
    address: 'دمشق، المزة 86',
    conditions: [4],
    lastVisitDate: '2026-11-25',
  },
];

@Injectable()
export class MockPatientsApi extends PatientsApi {
  private patients: Patient[] = INITIAL_PATIENTS.map((p) => ({
    ...p,
    conditions: [...p.conditions],
  }));
  private nextId = this.patients.length + 1;

  list({ q, page, size }: PatientsQuery): Observable<PatientsPage> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => {
        const term = q?.trim().toLowerCase() ?? '';
        const filtered = term
          ? this.patients.filter(
              (p) =>
                p.fullName.toLowerCase().includes(term) ||
                p.phone.toLowerCase().includes(term) ||
                (p.nationalId?.toLowerCase().includes(term) ?? false),
            )
          : this.patients;

        const safeSize = Math.max(1, size);
        const safePage = Math.max(1, page);
        const start = (safePage - 1) * safeSize;
        const items = filtered
          .slice(start, start + safeSize)
          .map((p) => ({ ...p, conditions: [...p.conditions] }));

        return of({ items, total: filtered.length });
      }),
    );
  }

  create(payload: PatientUpsertRequest): Observable<Patient> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => {
        const nationalId = payload.nationalId?.trim() || null;
        if (nationalId && this.patients.some((p) => p.nationalId === nationalId)) {
          return throwError(() => duplicateNationalIdError());
        }

        const created: Patient = {
          id: this.nextId++,
          fullName: payload.fullName.trim(),
          phone: payload.phone.trim(),
          birthDate: payload.birthDate,
          gender: payload.gender,
          nationalId,
          address: payload.address?.trim() || null,
          conditions: [...payload.conditions],
          lastVisitDate: null,
        };
        this.patients = [created, ...this.patients];
        return of({ ...created, conditions: [...created.conditions] });
      }),
    );
  }

  update(id: number, payload: PatientUpsertRequest): Observable<Patient> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => {
        const index = this.patients.findIndex((p) => p.id === id);
        if (index === -1) {
          return throwError(() => new HttpErrorResponse({ status: 404, statusText: 'Not Found' }));
        }

        const nationalId = payload.nationalId?.trim() || null;
        if (nationalId && this.patients.some((p) => p.id !== id && p.nationalId === nationalId)) {
          return throwError(() => duplicateNationalIdError());
        }

        const existing = this.patients[index];
        const updated: Patient = {
          ...existing,
          fullName: payload.fullName.trim(),
          phone: payload.phone.trim(),
          birthDate: payload.birthDate,
          gender: payload.gender,
          nationalId,
          address: payload.address?.trim() || null,
          conditions: [...payload.conditions],
        };
        this.patients[index] = updated;
        return of({ ...updated, conditions: [...updated.conditions] });
      }),
    );
  }

  medicalConditions(): Observable<MedicalCondition[]> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => of(MOCK_MEDICAL_CONDITIONS.map((c) => ({ ...c })))),
    );
  }
}

function duplicateNationalIdError(): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 409,
    statusText: 'Conflict',
    error: {
      title: 'رقم الهوية مسجل مسبقاً',
      detail: 'يوجد مريض مسجل برقم الهوية هذا بالفعل.',
      status: 409,
    },
  });
}
