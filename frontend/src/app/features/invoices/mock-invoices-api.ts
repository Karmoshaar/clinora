import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap, throwError } from 'rxjs';

import { AuthService } from '@core/auth';
import { PatientsApi } from '@features/patients';
import { MockVisitsApi, VisitsApi } from '@features/visits';
import { InvoicesApi } from './invoices-api';
import {
  DiscountRequest,
  InvoiceDetails,
  InvoicesPage,
  InvoicesQuery,
  InvoiceStatus,
  PayRequest,
  Payment,
  PaymentMethod,
  VoidPaymentRequest,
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
    Object.entries(PAYMENTS).map(([id, list]) => [
      Number(id),
      list.map((p) => ({ ...p, voided: p.voided ? { ...p.voided } : null })),
    ]),
  );
  private readonly discounts = new Map(
    Object.entries(DISCOUNTS).map(([id, amount]) => [Number(id), amount]),
  );
  private nextPaymentId = 100;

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
        throw problem(404, 'الفاتورة غير موجودة.');
      }),
    );
  }

  pay(invoiceId: number, { amount, method }: PayRequest): Observable<InvoiceDetails> {
    if (!this.auth.can('invoices.pay')) {
      return throwError(() => problem(403, 'هذا الإجراء ليس ضمن صلاحياتك.'));
    }
    return this.get(invoiceId).pipe(
      switchMap((invoice) => {
        const clean = round2(amount);
        if (!(clean > 0)) {
          return throwError(() => problem(400, 'يجب أن يكون المبلغ أكبر من صفر.'));
        }
        if (clean > invoice.remainingAmount) {
          return throwError(() => problem(409, 'المبلغ المدخل يتجاوز المتبقي على الفاتورة.'));
        }
        const list = this.payments.get(invoiceId) ?? [];
        list.push({
          id: this.nextPaymentId++,
          amount: clean,
          method,
          receivedBy: this.auth.fullName() || RECEPTION,
          date: todayIso(),
          voided: null,
        });
        this.payments.set(invoiceId, list);
        return this.get(invoiceId);
      }),
    );
  }

  setDiscount(invoiceId: number, { discount }: DiscountRequest): Observable<InvoiceDetails> {
    if (!this.auth.can('invoices.discount')) {
      return throwError(() => problem(403, 'هذا الإجراء ليس ضمن صلاحياتك.'));
    }
    return this.get(invoiceId).pipe(
      switchMap((invoice) => {
        const clean = round2(discount);
        if (Number.isNaN(clean) || clean < 0) {
          return throwError(() => problem(400, 'قيمة الخصم غير صالحة.'));
        }
        const limited = !this.auth.can('invoices.void_payment');
        if (limited && invoice.discount > round2(invoice.totalAmount * 0.1)) {
          return throwError(() => problem(403, 'الخصم الحالي وضعه المدير، وتعديله من صلاحيته.'));
        }
        if (limited && clean > round2(invoice.totalAmount * 0.1)) {
          return throwError(() =>
            problem(403, 'الحد الأقصى للخصم المتاح للاستقبال هو 10% من إجمالي الفاتورة.'),
          );
        }
        if (clean > round2(invoice.totalAmount - invoice.paidAmount)) {
          return throwError(() => problem(409, 'لا يمكن أن ينزل الصافي عن المبلغ المدفوع.'));
        }
        this.discounts.set(invoiceId, clean);
        return this.get(invoiceId);
      }),
    );
  }

  voidPayment(paymentId: number, { reason }: VoidPaymentRequest): Observable<InvoiceDetails> {
    if (!this.auth.can('invoices.void_payment')) {
      return throwError(() => problem(403, 'إلغاء الدفعة متاح لمدير النظام فقط.'));
    }
    const trimmed = reason.trim();
    if (!trimmed || trimmed.length > 250) {
      return throwError(() => problem(400, 'سبب الإلغاء إلزامي ولا يتجاوز 250 حرفاً.'));
    }

    for (const [invoiceId, list] of this.payments.entries()) {
      const payment = list.find((p) => p.id === paymentId);
      if (payment) {
        if (payment.voided) {
          return throwError(() => problem(409, 'هذه الدفعة ملغاة مسبقاً.'));
        }
        payment.voided = {
          by: this.auth.fullName() || 'أحمد سليمان',
          date: todayIso(),
          reason: trimmed,
        };
        return this.get(invoiceId);
      }
    }
    return throwError(() => problem(404, 'الدفعة غير موجودة.'));
  }

  private all(): Observable<InvoiceDetails[]> {
    return this.patients.list({ q: '', page: 1, size: 1000 }).pipe(
      map(({ items: patients }) => {
        const own = this.auth.can('appointments.view_all') ? null : this.auth.fullName();
        const canFullDiscount = this.auth.can('invoices.void_payment');
        const canDiscount = this.auth.can('invoices.discount');
        const visits = this.visits instanceof MockVisitsApi ? this.visits.records() : [];
        return visits
          .filter((v) => own === null || v.doctorName === own)
          .map((v): InvoiceDetails => {
            const payments = (this.payments.get(v.invoiceId) ?? []).map((p) => ({
              ...p,
              voided: p.voided ? { ...p.voided } : null,
            }));
            const discount = this.discounts.get(v.invoiceId) ?? 0;
            const netAmount = round2(v.total - discount);
            const paidAmount = round2(
              payments.filter((p) => !p.voided).reduce((sum, p) => sum + p.amount, 0),
            );
            const maxByPaid = Math.max(0, round2(v.total - paidAmount));
            const maxDiscount = canFullDiscount
              ? maxByPaid
              : canDiscount
                ? Math.min(round2(v.total * 0.1), maxByPaid)
                : 0;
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
              maxDiscount,
              netAmount,
              paidAmount,
              remainingAmount: round2(netAmount - paidAmount),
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

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function problem(status: number, detail: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: { status, detail } });
}
