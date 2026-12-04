import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { LookupsApi, MedicalCondition } from '@core/lookups';
import { PatientsApi } from '../patients-api';
import { PatientsPage } from '../patients.models';
import { PatientsList } from './patients-list';

const CONDITIONS: MedicalCondition[] = [
  { id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin' },
  { id: 5, type: 'Chronic', nameAr: 'داء السكري', nameEn: 'Diabetes' },
];

const SAMPLE_PAGE: PatientsPage = {
  items: [
    {
      id: 1,
      fullName: 'سامر حداد',
      phone: '0944000111',
      birthDate: '1992-04-18',
      gender: 'M',
      nationalId: '01010100001',
      conditions: [1, 5],
      lastVisitDate: '2026-11-24',
    },
  ],
  total: 1,
};

function setup(role: Role, apiOverrides: Partial<PatientsApi> = {}) {
  const api: PatientsApi = {
    list: vi.fn().mockReturnValue(of(SAMPLE_PAGE)),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    ...apiOverrides,
  };

  const lookupsApi: LookupsApi = {
    medicalConditions: vi.fn().mockReturnValue(of(CONDITIONS)),
    doctors: vi.fn().mockReturnValue(of([])),
  };

  const authStub = {
    role: () => role,
    can: (capability: Capability) => hasCapability(role, capability),
  };

  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: PatientsApi, useValue: api },
      { provide: LookupsApi, useValue: lookupsApi },
      { provide: AuthService, useValue: authStub },
    ],
  });

  const fixture = TestBed.createComponent(PatientsList);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, api };
}

describe('PatientsList', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows loading state while waiting for the API', () => {
    const pending$ = new Subject<PatientsPage>();
    const { el } = setup('Admin', { list: vi.fn().mockReturnValue(pending$) });

    expect(el.querySelector('mat-progress-bar')).not.toBeNull();
  });

  it('shows error state and retries when retry button is clicked', () => {
    const list = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })))
      .mockReturnValueOnce(of(SAMPLE_PAGE));

    const { fixture, el } = setup('Admin', { list });

    expect(el.querySelector('[role=alert]')?.textContent).toContain('تعذر تحميل قائمة المرضى');
    el.querySelector<HTMLButtonElement>('.error-box button')!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenCalledTimes(2);
    expect(el.textContent).toContain('سامر حداد');
  });

  it('debounces search input by 300ms and shows empty state with clear action', () => {
    vi.useFakeTimers();
    const list = vi
      .fn()
      .mockReturnValueOnce(of(SAMPLE_PAGE))
      .mockReturnValueOnce(of({ items: [], total: 0 }))
      .mockReturnValueOnce(of(SAMPLE_PAGE));

    const { fixture, el } = setup('Admin', { list });
    const input = el.querySelector<HTMLInputElement>('input[type=search]')!;

    input.value = 'غير موجود';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    vi.advanceTimersByTime(299);
    expect(list).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    fixture.detectChanges();

    expect(list).toHaveBeenCalledWith({ q: 'غير موجود', page: 1, size: 10 });
    expect(el.textContent).toContain('لا يوجد مريض بهذا الاسم أو الرقم.');

    const clearBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('مسح البحث'),
    )!;
    clearBtn.click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith({ q: '', page: 1, size: 10 });
  });

  it('shows add and edit buttons for Admin/Receptionist, and hides them for Doctor', () => {
    const admin = setup('Admin');
    expect(admin.el.textContent).toContain('إضافة مريض');
    expect(admin.el.querySelector('button[aria-label="تعديل بيانات المريض"]')).not.toBeNull();

    TestBed.resetTestingModule();

    const doctor = setup('Doctor');
    expect(doctor.el.textContent).not.toContain('إضافة مريض');
    expect(doctor.el.querySelector('button[aria-label="تعديل بيانات المريض"]')).toBeNull();
  });

  it('ignores a slow old response that arrives after a newer one', () => {
    const slow$ = new Subject<PatientsPage>();
    const fresh: PatientsPage = {
      items: [{ ...SAMPLE_PAGE.items[0], id: 2, fullName: 'نور الهدى الشامي' }],
      total: 1,
    };
    const list = vi.fn().mockReturnValueOnce(slow$).mockReturnValueOnce(of(fresh));

    const { fixture, el } = setup('Admin', { list });
    fixture.componentInstance.loadPatients(); // the newer request
    slow$.next(SAMPLE_PAGE); // the old answer comes back too late
    slow$.complete();
    fixture.detectChanges();

    expect(el.textContent).toContain('نور الهدى الشامي');
    expect(el.textContent).not.toContain('سامر حداد');
  });

  it('edits the whole patient, not the list row', () => {
    const full = { ...SAMPLE_PAGE.items[0], address: 'دمشق، المزة' };
    const get = vi.fn().mockReturnValue(of(full));
    const { fixture } = setup('Admin', { get });
    const opened: unknown[] = [];
    fixture.componentInstance['openDialog'] = (patient) => void opened.push(patient);

    fixture.componentInstance.openEdit({ ...SAMPLE_PAGE.items[0], address: undefined });

    expect(get).toHaveBeenCalledWith(1);
    expect(opened).toEqual([full]);
  });

  it('links each name to the patient file', () => {
    const { el } = setup('Doctor');
    expect(el.querySelector('a.open-file')?.getAttribute('href')).toBe('/patients/1');
  });

  it('renders allergy (red) and chronic (amber) condition chips', () => {
    const { el } = setup('Doctor');
    expect(el.querySelector('.chip.allergy')?.textContent?.trim()).toBe('حساسية البنسلين');
    expect(el.querySelector('.chip.chronic')?.textContent?.trim()).toBe('داء السكري');
  });

  it('keeps the old rows, inert, while a new page is on the way', () => {
    const next$ = new Subject<PatientsPage>();
    const list = vi.fn().mockReturnValueOnce(of(SAMPLE_PAGE)).mockReturnValueOnce(next$);
    const { fixture, el } = setup('Admin', { list });

    fixture.componentInstance.loadPatients();
    fixture.detectChanges();

    expect(el.querySelector('.skeleton-list')).toBeNull();
    expect(el.textContent).toContain('سامر حداد');
    expect(el.querySelector('.table-wrap')!.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.total-badge')).not.toBeNull();

    next$.next(SAMPLE_PAGE);
    fixture.detectChanges();
    expect(el.querySelector('.table-wrap')!.hasAttribute('inert')).toBe(false);
  });

  it('marks the saved row until its tint ends', () => {
    const { fixture, el } = setup('Admin');
    fixture.componentInstance.savedId.set(1);
    fixture.detectChanges();
    expect(el.querySelector('tr.mat-mdc-row.saved')).not.toBeNull();

    fixture.componentInstance.onRowAnimationEnd(1);
    fixture.detectChanges();
    expect(el.querySelector('tr.mat-mdc-row.saved')).toBeNull();
  });
});
