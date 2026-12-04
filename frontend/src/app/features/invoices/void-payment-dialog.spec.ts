import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EMPTY, of } from 'rxjs';

import { UnsavedWorkService } from '@core/unsaved-work';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails, Payment } from './invoices.models';
import { VoidPaymentDialog } from './void-payment-dialog';

const PAYMENT: Payment = {
  id: 5,
  amount: 50,
  method: 'Cash',
  receivedBy: 'ليان مراد',
  date: '2026-12-01',
  voided: null,
};

describe('VoidPaymentDialog', () => {
  it('requires a non-blank reason up to 250 chars and submits', () => {
    const dialogRef = {
      close: vi.fn(),
      disableClose: false,
      backdropClick: () => EMPTY,
      keydownEvents: () => EMPTY,
    };
    const updated = { id: 7 } as InvoiceDetails;
    const voidPayment = vi.fn().mockReturnValue(of(updated));

    TestBed.configureTestingModule({
      providers: [
        { provide: InvoicesApi, useValue: { voidPayment } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: { payment: PAYMENT, invoiceCode: 'INV-0007' } },
        { provide: UnsavedWorkService, useValue: { confirmIfDirty: () => of(true) } },
      ],
    });

    const fixture = TestBed.createComponent(VoidPaymentDialog);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.form.controls.reason.setValue('   ');
    expect(component.form.invalid).toBe(true);
    component.submit();
    expect(voidPayment).not.toHaveBeenCalled();

    component.form.controls.reason.setValue('دفعة مسجلة بالخطأ');
    component.submit();
    expect(voidPayment).toHaveBeenCalledWith(5, { reason: 'دفعة مسجلة بالخطأ' });
    expect(dialogRef.close).toHaveBeenCalledWith(updated);
  });
});
