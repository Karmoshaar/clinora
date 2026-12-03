import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { NEVER, Observable, of, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { LookupsApi, MedicalCondition } from '@core/lookups';
import { todayIso } from '@features/appointments';
import { AttachmentsApi } from '@features/attachments';
import { PatientProfile } from './patient-profile';
import { PatientProfileApi } from './patient-profile-api';
import { PatientProfileData } from './patient-profile.models';

const CONDITIONS: MedicalCondition[] = [
  { id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin' },
  { id: 5, type: 'Chronic', nameAr: 'داء السكري', nameEn: 'Diabetes' },
];

const visit = (id: number, diagnosis: string, toothNumber: number | null) => ({
  id,
  date: '2026-09-03',
  doctorName: 'رنا الخطيب',
  diagnosis,
  notes: null,
  items: [{ serviceId: 1, serviceName: 'حشوة', toothNumber, quantity: 1, unitPrice: 40 }],
  total: 60,
  invoiceId: 1,
  invoiceCode: 'INV-1',
});

const DATA: PatientProfileData = {
  patient: {
    id: 1,
    fullName: 'سامر حداد',
    phone: '0944000111',
    birthDate: '1992-04-18',
    gender: 'M',
    conditions: [1, 5],
  },
  appointments: [
    {
      id: 7,
      patientId: 1,
      patientName: 'سامر حداد',
      doctorId: 1,
      doctorName: 'رنا الخطيب',
      date: todayIso(),
      startTime: '10:30',
      endTime: '11:30',
      status: 'InProgress',
    },
  ],
  visits: [visit(1, 'تسوس', 36), visit(2, 'التهاب لثة', null)],
  teeth: [{ tooth: 36, service: 'حشوة', date: '2026-09-03' }],
  invoices: [
    {
      id: 1,
      code: 'INV-1',
      patientId: 1,
      patientName: 'سامر حداد',
      doctorName: 'رنا الخطيب',
      date: '2026-09-03',
      netAmount: 60,
      paidAmount: 20,
      remainingAmount: 40,
      status: 'PartiallyPaid',
    },
  ],
};

function setup(
  role: Role,
  options: {
    tab?: string;
    load?: () => Observable<PatientProfileData>;
    conditions?: () => Observable<MedicalCondition[]>;
  } = {},
) {
  const load = vi.fn(options.load ?? (() => of(DATA)));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: PatientProfileApi, useValue: { load } },
      { provide: AttachmentsApi, useValue: { list: () => of([]) } },
      {
        provide: LookupsApi,
        useValue: { medicalConditions: options.conditions ?? (() => of(CONDITIONS)) },
      },
      {
        provide: AuthService,
        useValue: { can: (capability: Capability) => hasCapability(role, capability) },
      },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap({ patientId: '1' }),
            queryParamMap: convertToParamMap(options.tab ? { tab: options.tab } : {}),
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PatientProfile);
  fixture.detectChanges();
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, load };
}

describe('PatientProfile', () => {
  it('puts allergies in an alert and chronic conditions beside it', () => {
    const { el } = setup('Doctor');
    expect(el.querySelector('.medical.danger [role=alert]')?.textContent).toContain(
      'حساسية البنسلين',
    );
    expect(el.querySelector('.medical li')?.textContent).toContain('داء السكري');
  });

  it('never says "no allergies" when the catalog is missing', () => {
    for (const conditions of [
      () => NEVER,
      () => throwError(() => new HttpErrorResponse({ status: 500 })),
    ]) {
      const { el } = setup('Doctor', { conditions });
      expect(el.querySelector('.medical')?.textContent).not.toContain('لا حساسية');
      TestBed.resetTestingModule();
    }
  });

  it('offers editing and booking to reception, not to a doctor', () => {
    const reception = setup('Receptionist').el.querySelector('.actions')!.textContent;
    expect(reception).toContain('تعديل البيانات');
    expect(reception).toContain('حجز موعد');
    TestBed.resetTestingModule();

    const { el } = setup('Doctor');
    expect(el.querySelector('.actions')!.textContent).not.toContain('تعديل البيانات');
    expect(el.querySelector('.actions')!.textContent).not.toContain('حجز موعد');
    expect(el.querySelector('.medical')!.textContent).toContain('تعديل التاريخ الطبي');
  });

  it('links to the visit of a patient who is in the clinic', () => {
    const { el } = setup('Doctor');
    expect(el.querySelector('.actions a')?.getAttribute('href')).toBe('/visits/7');
  });

  it('opens on the teeth for a doctor and on the appointments for reception', () => {
    expect(setup('Doctor').fixture.componentInstance.tab()).toBe(0);
    TestBed.resetTestingModule();
    expect(setup('Receptionist').fixture.componentInstance.tab()).toBe(1);
  });

  it('keeps only the visits of the picked tooth', () => {
    const { fixture, el } = setup('Doctor');
    expect(el.querySelectorAll('article').length).toBe(2);
    el.querySelector('[data-tooth="36"]')!.dispatchEvent(new Event('click'));
    fixture.detectChanges();
    expect(el.querySelectorAll('article').length).toBe(1);
    expect(el.querySelector('article')?.textContent).toContain('تسوس');
  });

  it('shows the amounts the server sent', () => {
    const { el } = setup('Admin', { tab: 'invoices' });
    expect(el.querySelector('tbody')?.textContent).toContain('$40');
    expect(el.querySelector('tbody')?.textContent).toContain('مدفوعة جزئياً');
  });

  it('shows the server message and retries', () => {
    const { fixture, el, load } = setup('Admin', {
      load: () =>
        throwError(
          () => new HttpErrorResponse({ status: 404, error: { detail: 'المريض غير موجود.' } }),
        ),
    });
    expect(el.querySelector('[role=alert]')?.textContent).toContain('المريض غير موجود.');
    el.querySelector<HTMLButtonElement>('.state button')!.click();
    fixture.detectChanges();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
