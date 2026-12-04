import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EMPTY, of, Subject, throwError } from 'rxjs';

import { MedicalCondition } from '@core/lookups';
import { UnsavedWorkService } from '@core/unsaved-work';
import { PatientsApi } from '../patients-api';
import { Patient } from '../patients.models';
import { PatientDialog, PatientDialogData, todayIsoDate } from './patient-dialog';

const CONDITIONS: MedicalCondition[] = [
  { id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin' },
  { id: 5, type: 'Chronic', nameAr: 'داء السكري', nameEn: 'Diabetes' },
];

function setup(
  data: PatientDialogData = { conditions: CONDITIONS },
  apiOverrides: Partial<PatientsApi> = {},
  confirmResult = true,
) {
  const api: PatientsApi = {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    ...apiOverrides,
  };
  const dialogRef = {
    close: vi.fn(),
    disableClose: false,
    backdropClick: () => EMPTY,
    keydownEvents: () => EMPTY,
  };
  const unsaved = {
    confirmIfDirty: vi.fn().mockReturnValue(of(confirmResult)),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: PatientsApi, useValue: api },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: UnsavedWorkService, useValue: unsaved },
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
    unsaved,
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

  it('normalizes Arabic-Indic digits in phone and nationalId to Latin digits', () => {
    const { component } = setup();

    component.form.controls.phone.setValue('٠٩٤٤١٢٣٤٥٦');
    component.form.controls.nationalId.setValue('٠١٠١٠١٠٠٠٠١');

    expect(component.form.controls.phone.value).toBe('0944123456');
    expect(component.form.controls.phone.valid).toBe(true);
    expect(component.form.controls.nationalId.value).toBe('01010100001');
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

  it('asks UnsavedWorkService before closing when dirty', () => {
    const { component, dialogRef, unsaved } = setup({ conditions: CONDITIONS }, {}, false);

    component.form.controls.fullName.markAsDirty();
    component.requestClose();

    expect(unsaved.confirmIfDirty).toHaveBeenCalledWith(true);
    expect(dialogRef.close).not.toHaveBeenCalled();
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
