import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { AuthService } from '@core/auth';
import { PatientsApi } from '@features/patients';
import { MockVisitsApi, VisitsApi } from '@features/visits';
import { InvoicesApi } from './invoices-api';
import {
  InvoiceDetails,
  InvoicesPage,
  InvoicesQuery,
  InvoiceStatus,
  Payment,
  PaymentMethod,
} from './invoices.models';

const RECEPTION = 'ليان مراد';

function paid(id: number, amount: number, date: string, method: PaymentMethod = 'Cash'): Payment {
  return { id, amount, date, method, receivedBy: RECEPTION, voided: null };
}

/** Payments on the sample invoices, by invoice number. */
const PAYMENTS: Record<number, Payment[]> = {
  981: [paid(1, 60, '2026-09-03')],
  995: [paid(2, 60, '2026-09-29'), paid(3, 50, '2026-10-12', 'Card')],
  1007: [paid(4, 20, '2026-10-01')],
  1012: [paid(5, 100, '2026-10-15', 'BankTransfer')],
  1021: [paid(6, 45, '2026-11-05', 'Card')],
  1024: [paid(7, 100, '2026-11-11')],
  1027: [paid(8, 50, '2026-11-19')],
  1031: [paid(9, 45, '2026-11-24')],
  1034: [
    {
      ...paid(10, 200, '2026-11-25', 'Card'),
      voided: { by: 'أحمد سليمان', date: '2026-11-25', reason: 'سُجِّلت على فاتورة غير صحيحة.' },
    },
    paid(11, 120, '2026-11-26'),
  ],
  1040: [paid(12, 20, '2026-11-29')],
};
const DISCOUNTS: Record<number, number> = { 1034: 20 };

/** The one source of sample invoices. Each saved visit has its invoice, as on the server. */
@Injectable()
export class MockInvoicesApi extends InvoicesApi {
  private readonly auth = inject(AuthService);
  private readonly patients = inject(PatientsApi);
  private readonly visits = inject(VisitsApi);
  private readonly payments = new Map(
    Object.entries(PAYMENTS).map(([id, list]) => [Number(id), list]),
  );
  private readonly discounts = new Map(
    Object.entries(DISCOUNTS).map(([id, amount]) => [Number(id), amount]),
  );

  list({ q, status, patientId, page, size }: InvoicesQuery): Observable<InvoicesPage> {
    const term = q?.trim().toLowerCase() ?? '';
    return this.all().pipe(
      map((all) => {
        const found = all
          .filter((i) => !status || i.status === status)
          .filter((i) => !patientId || i.patientId === patientId)
          .filter((i) => i.patientName.includes(term) || i.code.toLowerCase().includes(term));
        return { items: found.slice((page - 1) * size, page * size), total: found.length };
      }),
    );
  }

  get(id: number): Observable<InvoiceDetails> {
    return this.all().pipe(
      map((all) => {
        const invoice = all.find((i) => i.id === id);
        if (invoice) return invoice;
        throw new HttpErrorResponse({ status: 404, error: { detail: 'الفاتورة غير موجودة.' } });
      }),
    );
  }

  private all(): Observable<InvoiceDetails[]> {
    return this.patients.list({ q: '', page: 1, size: 1000 }).pipe(
      map(({ items: patients }) => {
        const own = this.auth.can('appointments.view_all') ? null : this.auth.fullName();
        const visits = this.visits instanceof MockVisitsApi ? this.visits.records() : [];
        return visits
          .filter((v) => own === null || v.doctorName === own)
          .map((v): InvoiceDetails => {
            const payments = this.payments.get(v.invoiceId) ?? [];
            const discount = this.discounts.get(v.invoiceId) ?? 0;
            const netAmount = v.total - discount;
            const paidAmount = payments
              .filter((p) => !p.voided)
              .reduce((sum, p) => sum + p.amount, 0);
            return {
              id: v.invoiceId,
              code: v.invoiceCode,
              patientId: v.patientId,
              patientName: patients.find((p) => p.id === v.patientId)?.fullName ?? '—',
              doctorName: v.doctorName,
              date: v.date,
              consultationFee: v.consultationFee,
              items: v.items.map((i) => ({ ...i, lineTotal: i.quantity * i.unitPrice })),
              totalAmount: v.total,
              discount,
              netAmount,
              paidAmount,
              remainingAmount: netAmount - paidAmount,
              status: statusOf(netAmount, paidAmount),
              payments,
            };
          });
      }),
    );
  }
}

function statusOf(net: number, paidAmount: number): InvoiceStatus {
  if (paidAmount >= net) return 'Paid';
  return paidAmount === 0 ? 'Unpaid' : 'PartiallyPaid';
}
