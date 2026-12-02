import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { ResultHandler } from '@core/http';
import { AppointmentsApi } from '../appointments-api';
import { Appointment, AppointmentStatus } from '../appointments.models';
import { AppointmentDetails } from './appointment-details';

function appointment(status: AppointmentStatus): Appointment {
  return {
    id: 9,
    patientId: 1,
    patientName: 'سامر حداد',
    doctorId: 1,
    doctorName: 'رنا الخطيب',
    date: '2026-12-02',
    startTime: '10:30',
    endTime: '11:30',
    status,
    note: null,
  };
}

function setup(role: Role, status: AppointmentStatus) {
  const changeStatus = vi.fn().mockReturnValue(of(appointment('CheckedIn')));
  const close = vi.fn();
  const success = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AppointmentsApi, useValue: { changeStatus } },
      { provide: MAT_DIALOG_DATA, useValue: { appointment: appointment(status) } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: ResultHandler, useValue: { success, message: (_: unknown, f: string) => f } },
      { provide: AuthService, useValue: { can: (c: Capability) => hasCapability(role, c) } },
    ],
  });
  const fixture = TestBed.createComponent(AppointmentDetails);
  fixture.detectChanges();
  const buttons = () =>
    Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('mat-dialog-actions button'),
    );
  // Icon names are text inside mat-icon, so they are left out of the label.
  const label = (button: HTMLButtonElement) => {
    const copy = button.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return copy.textContent!.trim();
  };
  const labels = () => buttons().map(label);
  const press = (name: string) => {
    buttons()
      .find((b) => label(b) === name)!
      .click();
    fixture.detectChanges();
  };
  return { fixture, labels, press, changeStatus, close, success };
}

describe('AppointmentDetails', () => {
  it('puts the expected step first, then edit, then the moves that cannot be undone', () => {
    const { labels, fixture } = setup('Receptionist', 'Scheduled');
    expect(labels()).toEqual(['تسجيل الحضور', 'تعديل الموعد', 'لم يحضر', 'إلغاء الموعد']);
    expect(fixture.nativeElement.querySelector('[aria-label="إغلاق"]')).not.toBeNull();
  });

  it('gives a doctor nothing to change on a scheduled appointment', () => {
    const { labels } = setup('Doctor', 'Scheduled');
    expect(labels()).toEqual([]);
  });

  it('lets a doctor start the exam once the patient has checked in', () => {
    const { labels } = setup('Doctor', 'CheckedIn');
    expect(labels()).toEqual(['بدء الكشف']);
  });

  it('shows no actions for a finished appointment', () => {
    const { labels } = setup('Admin', 'Completed');
    expect(labels()).toEqual([]);
  });

  it('writes the day and date in words', () => {
    const { fixture } = setup('Admin', 'Completed');
    expect(fixture.nativeElement.querySelector('.date').textContent.trim()).toBe(
      'الأربعاء 2 كانون الأول 2026',
    );
  });

  it('sends the expected step at once, says what happened and closes', () => {
    const { press, changeStatus, close, success } = setup('Receptionist', 'Scheduled');
    press('تسجيل الحضور');
    expect(changeStatus).toHaveBeenCalledWith(9, 'CheckedIn');
    expect(success).toHaveBeenCalledWith('تم تسجيل الحضور.');
    expect(close).toHaveBeenCalledWith('changed');
  });

  it('asks before cancelling, and stepping back sends nothing', () => {
    const { press, labels, changeStatus } = setup('Receptionist', 'Scheduled');
    press('إلغاء الموعد');
    expect(changeStatus).not.toHaveBeenCalled();
    expect(labels()).toEqual(['تراجع', 'تأكيد الإلغاء']);

    press('تراجع');
    expect(labels()).toContain('تسجيل الحضور');
    press('إلغاء الموعد');
    press('تأكيد الإلغاء');
    expect(changeStatus).toHaveBeenCalledWith(9, 'Cancelled');
  });
});
