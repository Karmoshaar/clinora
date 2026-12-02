import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';

import { PatientsApi } from '../patients-api';
import { MedicalCondition, Patient } from '../patients.models';
import { PatientDialog, PatientDialogData, todayIsoDate } from './patient-dialog';

const CONDITIONS: MedicalCondition[] = [
  { id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin' },
  { id: 5, type: 'Chronic', nameAr: 'داء السكري', nameEn: 'Diabetes' },
];

function setup(
  data: PatientDialogData = { conditions: CONDITIONS },
  apiOverrides: Partial<PatientsApi> = {},
) {
  const api: PatientsApi = {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    medicalConditions: vi.fn(),
    ...apiOverrides,
  };
  const dialogRef = { close: vi.fn() };

  TestBed.configureTestingModule({
    providers: [
      { provide: PatientsApi, useValue: api },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
    ],
  });

  const fixture = TestBed.createComponent(PatientDialog);
  fixture.detectChanges();
  return {
    fixture,
    component: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
    api,
    dialogRef,
  };
}

describe('PatientDialog', () => {
  it('validates required name, digits-only 7-15 phone, and non-future birthDate', () => {
    const { component } = setup();

    component.form.setValue({
      fullName: '   ',
      nationalId: '',
      phone: '123abc',
      birthDate: '2099-01-01',
      gender: 'F',
      address: '',
    });

    expect(component.form.controls.fullName.hasError('blank')).toBe(true);
    expect(component.form.controls.phone.hasError('pattern')).toBe(true);
    expect(component.form.controls.birthDate.hasError('futureDate')).toBe(true);

    component.form.setValue({
      fullName: 'ريم أحمد',
      nationalId: '',
      phone: '0944123456',
      birthDate: todayIsoDate(),
      gender: 'F',
      address: '',
    });
    expect(component.form.valid).toBe(true);
  });

  it('groups conditions into allergy and chronic checkboxes', () => {
    const { el } = setup();
    expect(el.textContent).toContain('حساسية');
    expect(el.textContent).toContain('أمراض مزمنة');
    expect(el.textContent).toContain('حساسية البنسلين');
    expect(el.textContent).toContain('داء السكري');
  });

  it('shows 409 duplicate nationalId error under the field and keeps dialog open', () => {
    const { component, fixture, el, dialogRef } = setup(
      { conditions: CONDITIONS },
      {
        create: vi.fn().mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status: 409,
                error: { detail: 'يوجد مريض مسجل برقم الهوية هذا بالفعل.' },
              }),
          ),
        ),
      },
    );

    component.form.setValue({
      fullName: 'ريم أحمد',
      nationalId: '01010100001',
      phone: '0944123456',
      birthDate: '1995-03-10',
      gender: 'F',
      address: '',
    });
    component.submit();
    fixture.detectChanges();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(component.form.controls.nationalId.getError('duplicate')).toBe(
      'يوجد مريض مسجل برقم الهوية هذا بالفعل.',
    );
    expect(el.textContent).toContain('يوجد مريض مسجل برقم الهوية هذا بالفعل.');
  });

  it('disables submit while sending and closes with saved patient on success', () => {
    const pending$ = new Subject<Patient>();
    const create = vi.fn().mockReturnValue(pending$);
    const { component, fixture, el, dialogRef } = setup({ conditions: CONDITIONS }, { create });

    component.form.setValue({
      fullName: 'ريم أحمد',
      nationalId: '',
      phone: '0944123456',
      birthDate: '1995-03-10',
      gender: 'F',
      address: 'دمشق',
    });
    component.toggleCondition(1, true);
    component.submit();
    fixture.detectChanges();

    const submitBtn = el.querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect(submitBtn.disabled).toBe(true);
    component.submit();
    expect(create).toHaveBeenCalledTimes(1);

    const saved: Patient = {
      id: 99,
      fullName: 'ريم أحمد',
      phone: '0944123456',
      birthDate: '1995-03-10',
      gender: 'F',
      nationalId: null,
      address: 'دمشق',
      conditions: [1],
      lastVisitDate: null,
    };
    pending$.next(saved);
    pending$.complete();

    expect(dialogRef.close).toHaveBeenCalledWith(saved);
  });
});
