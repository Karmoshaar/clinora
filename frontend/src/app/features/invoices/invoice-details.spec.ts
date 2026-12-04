import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { InvoiceDetailsPage } from './invoice-details';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails } from './invoices.models';

const INVOICE: InvoiceDetails = {
  id: 7,
  code: 'INV-0007',
  patientId: 3,
  patientName: 'سامر حداد',
  doctorName: 'رنا الخطيب',
  date: '2026-11-24',
  consultationFee: 20,
  items: [{ serviceName: 'حشوة', toothNumber: 36, quantity: 2, unitPrice: 40, lineTotal: 80 }],
  totalAmount: 100,
  discount: 10,
  maxDiscount: 10,
  netAmount: 90,
  paidAmount: 30.5,
  remainingAmount: 59.5,
  status: 'PartiallyPaid',
  payments: [
    {
      id: 1,
      amount: 50,
      method: 'Card',
      receivedBy: 'ليان مراد',
      date: '2026-11-24',
      voided: { by: 'أحمد سليمان', date: '2026-11-25', reason: 'فاتورة غير صحيحة.' },
    },
  ],
};

function setup(get: () => Observable<InvoiceDetails>, role: Role = 'Admin') {
  const spy = vi.fn(get);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: InvoicesApi, useValue: { get: spy } },
      { provide: AuthService, useValue: { can: (c: Capability) => hasCapability(role, c) } },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ invoiceId: '7' }) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(InvoiceDetailsPage);
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, get: spy };
}

describe('InvoiceDetailsPage', () => {
  it('shows items, sums and the balance as the server sent them', () => {
    const { el, get } = setup(() => of(INVOICE));
    expect(get).toHaveBeenCalledWith(7);
    expect(el.querySelector('.balance strong')?.textContent).toBe('$59.50');
    expect(el.querySelector('.lines')?.textContent).toContain('2 × $40');
    expect(el.querySelector('.sums')?.textContent).toContain('-$10');
    expect(el.querySelector('h2 a')?.getAttribute('href')).toBe('/patients/3');
  });

  it('says the total once when there is no discount', () => {
    const { el } = setup(() => of({ ...INVOICE, discount: 0 }));
    expect(el.querySelectorAll('.sums dt').length).toBe(1);
  });

  it('keeps a voided payment on record with its reason', () => {
    const { el } = setup(() => of(INVOICE));
    const row = el.querySelector('.voided')!;
    expect(row.textContent).toContain('$50');
    expect(row.textContent).toContain('فاتورة غير صحيحة.');
    expect(row.textContent).toContain('أحمد سليمان');
  });

  it('marks a settled invoice and says when there are no payments', () => {
    const { el } = setup(() =>
      of({ ...INVOICE, remainingAmount: 0, status: 'Paid' as const, payments: [] }),
    );
    expect(el.querySelector('.balance.settled')).not.toBeNull();
    expect(el.querySelector('.payments')?.textContent).toContain('لا دفعات');
  });

  it("shows the server's message when the invoice is missing", () => {
    const { el } = setup(() =>
      throwError(
        () => new HttpErrorResponse({ status: 404, error: { detail: 'الفاتورة غير موجودة.' } }),
      ),
    );
    expect(el.querySelector('[role=alert]')?.textContent).toContain('الفاتورة غير موجودة.');
  });

  it('shows pay/discount/void buttons by role', () => {
    const withActivePayment: InvoiceDetails = {
      ...INVOICE,
      payments: [{ ...INVOICE.payments[0], id: 2, voided: null }],
    };

    const admin = setup(() => of(withActivePayment), 'Admin');
    expect(admin.el.querySelector('.balance-actions')?.textContent).toContain('تسجيل دفعة');
    expect(admin.el.querySelector('.balance-actions')?.textContent).toContain('خصم');
    expect(admin.el.querySelector('.void-btn')?.textContent).toContain('إلغاء الدفعة');

    TestBed.resetTestingModule();
    const doctor = setup(() => of(withActivePayment), 'Doctor');
    expect(doctor.el.querySelector('.balance-actions')).toBeNull();
    expect(doctor.el.querySelector('.void-btn')).toBeNull();
  });
});
