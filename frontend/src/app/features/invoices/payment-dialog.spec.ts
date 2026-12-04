import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EMPTY, Subject, of } from 'rxjs';

import { UnsavedWorkService } from '@core/unsaved-work';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails } from './invoices.models';
import { PaymentDialog } from './payment-dialog';

const INVOICE: InvoiceDetails = {
  id: 7,
  code: 'INV-0007',
  patientId: 1,
  patientName: 'سامر حداد',
  doctorName: 'رنا الخطيب',
  date: '2026-12-01',
  consultationFee: 20,
  items: [],
  totalAmount: 100,
  discount: 0,
  maxDiscount: 10,
  netAmount: 100,
  paidAmount: 20,
  remainingAmount: 80,
  status: 'PartiallyPaid',
  payments: [],
};

function setup(pay = vi.fn().mockReturnValue(of(INVOICE))) {
  const dialogRef = {
    close: vi.fn(),
    disableClose: false,
    backdropClick: () => EMPTY,
    keydownEvents: () => EMPTY,
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: InvoicesApi, useValue: { pay } },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: { invoice: INVOICE } },
      { provide: UnsavedWorkService, useValue: { confirmIfDirty: () => of(true) } },
    ],
  });
  const fixture = TestBed.createComponent(PaymentDialog);
  fixture.detectChanges();
  return {
    fixture,
    component: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
    pay,
    dialogRef,
  };
}

describe('PaymentDialog', () => {
  it('rejects zero and amounts exceeding remainingAmount', () => {
    const { component } = setup();

    component.form.controls.amount.setValue('0');
    expect(component.form.controls.amount.hasError('minAmount')).toBe(true);

    component.form.controls.amount.setValue('81');
    expect(component.form.controls.amount.hasError('maxAmount')).toBe(true);

    component.fillFull();
    expect(component.form.controls.amount.value).toBe('80');
    expect(component.form.valid).toBe(true);
  });

  it('normalizes Arabic-Indic digits and submits with chosen method', () => {
    const { component, pay, dialogRef } = setup();

    component.form.controls.amount.setValue('٥٠.٥');
    expect(component.form.controls.amount.value).toBe('50.5');

    component.selectMethod('Card');
    component.submit();

    expect(pay).toHaveBeenCalledWith(7, { amount: 50.5, method: 'Card' });
    expect(dialogRef.close).toHaveBeenCalledWith(INVOICE);
  });

  it('disables submit while sending to prevent double submit', () => {
    const pending$ = new Subject<InvoiceDetails>();
    const pay = vi.fn().mockReturnValue(pending$);
    const { component, fixture, el } = setup(pay);

    component.form.controls.amount.setValue('40');
    component.submit();
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(true);
    component.submit();
    expect(pay).toHaveBeenCalledTimes(1);
  });
});
