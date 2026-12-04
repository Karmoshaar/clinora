import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { EMPTY, of, throwError } from 'rxjs';

import { UnsavedWorkService } from '@core/unsaved-work';
import { DiscountDialog } from './discount-dialog';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails } from './invoices.models';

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
  paidAmount: 0,
  remainingAmount: 100,
  status: 'Unpaid',
  payments: [],
};

describe('DiscountDialog', () => {
  it('displays server maxDiscount and shows 403 message without closing', () => {
    const dialogRef = {
      close: vi.fn(),
      disableClose: false,
      backdropClick: () => EMPTY,
      keydownEvents: () => EMPTY,
    };
    const setDiscount = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { detail: 'الحد الأقصى للخصم المتاح للاستقبال هو 10% من إجمالي الفاتورة.' },
          }),
      ),
    );

    TestBed.configureTestingModule({
      providers: [
        { provide: InvoicesApi, useValue: { setDiscount } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: { invoice: INVOICE } },
        { provide: UnsavedWorkService, useValue: { confirmIfDirty: () => of(true) } },
      ],
    });

    const fixture = TestBed.createComponent(DiscountDialog);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('$10');

    fixture.componentInstance.form.controls.discount.setValue('15');
    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('10%');
  });
});
