import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { EMPTY, of } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { LookupsApi } from '@core/lookups';
import { PatientsApi } from '@features/patients';
import { AppointmentsApi } from '../appointments-api';
import { AppointmentDialog } from './appointment-dialog';

function setup(found: unknown[] = [], canAdd = true) {
  vi.useFakeTimers();
  TestBed.configureTestingModule({
    providers: [
      { provide: AppointmentsApi, useValue: {} },
      { provide: PatientsApi, useValue: { list: () => of({ items: found, total: found.length }) } },
      { provide: LookupsApi, useValue: { medicalConditions: () => of([]) } },
      { provide: AuthService, useValue: { can: () => canAdd } },
      { provide: ResultHandler, useValue: { error: vi.fn() } },
      { provide: MAT_DIALOG_DATA, useValue: { doctors: [], date: '2026-12-03' } },
      {
        provide: MatDialogRef,
        useValue: { backdropClick: () => EMPTY, keydownEvents: () => EMPTY, close: vi.fn() },
      },
    ],
  });
  const fixture = TestBed.createComponent(AppointmentDialog);
  fixture.detectChanges();
  const dialog = fixture.componentInstance;
  const search = (term: string) => {
    dialog.form.controls.patient.setValue(term);
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
  };
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, dialog, el, search };
}

describe('AppointmentDialog: adding a patient while booking', () => {
  afterEach(() => vi.useRealTimers());

  it('offers to add the patient when the search finds nobody', () => {
    const { el, search } = setup();
    search('رامي الجديد');
    expect(el.querySelector('.no-match')?.textContent).toContain('رامي الجديد');
    expect(el.querySelector('.no-match button')).not.toBeNull();
  });

  it('offers nothing when someone matches, and no button without the permission', () => {
    const match = setup([{ id: 1, fullName: 'سامر', phone: '09' }]);
    match.search('سامر');
    expect(match.el.querySelector('.no-match')).toBeNull();

    TestBed.resetTestingModule();
    const doctor = setup([], false);
    doctor.search('غير موجود');
    expect(doctor.el.querySelector('.no-match button')).toBeNull();
  });

  it('prefills the typed name or number, and selects the saved patient', () => {
    const { dialog, search } = setup();
    const saved = { id: 99, fullName: 'رامي الجديد', phone: '0944000999' };
    const open = vi
      .spyOn((dialog as unknown as { dialog: MatDialog }).dialog, 'open')
      .mockReturnValue({ afterClosed: () => of(saved) } as never);

    search('٠٩٤٤ ٠٠٠ ٩٩٩');
    dialog.addPatient();
    expect((open.mock.calls[0][1] as { data: { draft: unknown } }).data.draft).toEqual({
      phone: '0944000999',
    });
    expect(dialog.form.controls.patient.value).toEqual(saved);
    expect(dialog.unmatched()).toBe('');
  });
});
