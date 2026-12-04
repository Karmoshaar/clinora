import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { PatientsApi } from '@features/patients';
import { MockVisitsApi, VisitsApi } from '@features/visits';
import { MockInvoicesApi } from './mock-invoices-api';

function setup(role: Role, fullName = 'ليان مراد') {
  const visitsStub = Object.assign(Object.create(MockVisitsApi.prototype), {
    records: () => [
      {
        id: 1,
        invoiceId: 1001,
        invoiceCode: 'INV-1001',
        patientId: 1,
        doctorName: 'رنا الخطيب',
        date: '2026-12-01',
        consultationFee: 20,
        items: [{ serviceName: 'حشوة', toothNumber: 36, quantity: 1, unitPrice: 80 }],
        total: 100,
      },
    ],
  });

  TestBed.configureTestingModule({
    providers: [
      MockInvoicesApi,
      {
        provide: AuthService,
        useValue: {
          role: () => role,
          fullName: () => fullName,
          can: (c: Capability) => hasCapability(role, c),
        },
      },
      {
        provide: PatientsApi,
        useValue: { list: () => of({ items: [{ id: 1, fullName: 'سامر حداد' }], total: 1 }) },
      },
      { provide: VisitsApi, useValue: visitsStub },
    ],
  });

  return TestBed.inject(MockInvoicesApi);
}

describe('MockInvoicesApi (FR-07)', () => {
  it('sets maxDiscount per role (10% for Receptionist, full for Admin, 0 for Doctor)', async () => {
    const recApi = setup('Receptionist');
    expect((await firstValueFrom(recApi.get(1001))).maxDiscount).toBe(10);

    TestBed.resetTestingModule();
    const adminApi = setup('Admin', 'أحمد سليمان');
    expect((await firstValueFrom(adminApi.get(1001))).maxDiscount).toBe(100);

    TestBed.resetTestingModule();
    const docApi = setup('Doctor', 'رنا الخطيب');
    expect((await firstValueFrom(docApi.get(1001))).maxDiscount).toBe(0);
  });

  it('rejects 15% discount for Receptionist with 403', async () => {
    const api = setup('Receptionist');
    await expect(firstValueFrom(api.setDiscount(1001, { discount: 15 }))).rejects.toMatchObject({
      status: 403,
    } satisfies Partial<HttpErrorResponse>);
  });

  it('does not let reception change a discount the manager set above 10%', async () => {
    let role: Role = 'Admin';
    const api = setup('Admin');
    const auth = TestBed.inject(AuthService);
    auth.can = (c: Capability) => hasCapability(role, c);
    await firstValueFrom(api.setDiscount(1001, { discount: 40 }));

    role = 'Receptionist';
    await expect(firstValueFrom(api.setDiscount(1001, { discount: 0 }))).rejects.toMatchObject({
      status: 403,
    });
    expect((await firstValueFrom(api.get(1001))).discount).toBe(40);
  });

  it('rejects payment exceeding remainingAmount with 409', async () => {
    const api = setup('Receptionist');
    await expect(
      firstValueFrom(api.pay(1001, { amount: 120, method: 'Cash' })),
    ).rejects.toMatchObject({ status: 409 } satisfies Partial<HttpErrorResponse>);
  });

  it('voiding a payment restores paidAmount and reverts invoice status', async () => {
    const api = setup('Admin', 'أحمد سليمان');

    const paidFull = await firstValueFrom(api.pay(1001, { amount: 100, method: 'Card' }));
    expect(paidFull.status).toBe('Paid');
    expect(paidFull.paidAmount).toBe(100);
    expect(paidFull.remainingAmount).toBe(0);

    const paymentId = paidFull.payments[0].id;
    const afterVoid = await firstValueFrom(
      api.voidPayment(paymentId, { reason: 'خطأ في المبلغ المدخل.' }),
    );
    expect(afterVoid.paidAmount).toBe(0);
    expect(afterVoid.remainingAmount).toBe(100);
    expect(afterVoid.status).toBe('Unpaid');
    expect(afterVoid.payments[0].voided?.reason).toBe('خطأ في المبلغ المدخل.');
  });
});
