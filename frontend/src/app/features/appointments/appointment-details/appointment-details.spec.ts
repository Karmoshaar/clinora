import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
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
      { provide: AppointmentsApi, useValue: { changeStatus } },
      { provide: MAT_DIALOG_DATA, useValue: { appointment: appointment(status) } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: ResultHandler, useValue: { success, message: (_: unknown, f: string) => f } },
      { provide: AuthService, useValue: { can: (c: Capability) => hasCapability(role, c) } },
    ],
  });
  const fixture = TestBed.createComponent(AppointmentDetails);
  fixture.detectChanges();
  const labels = () =>
    Array.from(fixture.nativeElement.querySelectorAll('mat-dialog-actions button')).map((b) =>
      (b as HTMLElement).textContent!.trim(),
    );
  return { fixture, labels, changeStatus, close, success };
}

describe('AppointmentDetails', () => {
  it('offers check-in, no-show, cancel and edit to reception for a scheduled appointment', () => {
    const { labels } = setup('Receptionist', 'Scheduled');
    expect(labels()).toEqual(['إغلاق', 'تعديل الموعد', 'تسجيل الحضور', 'لم يحضر', 'إلغاء الموعد']);
  });

  it('gives a doctor nothing to change on a scheduled appointment', () => {
    const { labels } = setup('Doctor', 'Scheduled');
    expect(labels()).toEqual(['إغلاق']);
  });

  it('lets a doctor start the exam once the patient has checked in', () => {
    const { labels } = setup('Doctor', 'CheckedIn');
    expect(labels()).toEqual(['إغلاق', 'بدء الكشف']);
  });

  it('shows no actions for a finished appointment', () => {
    const { labels } = setup('Admin', 'Completed');
    expect(labels()).toEqual(['إغلاق']);
  });

  it('sends the new status, says what happened and closes', () => {
    const { fixture, changeStatus, close, success } = setup('Receptionist', 'Scheduled');
    const button = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('mat-dialog-actions button'),
    ).find((b) => b.textContent!.includes('تسجيل الحضور'))!;
    button.click();
    expect(changeStatus).toHaveBeenCalledWith(9, 'CheckedIn');
    expect(success).toHaveBeenCalledWith('تم تسجيل الحضور.');
    expect(close).toHaveBeenCalledWith('changed');
  });
});
