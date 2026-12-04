import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { formatDayLabel } from '@features/appointments/ui';
import { formatDate } from '@shared/format/date';
import { formatMoney } from '@shared/format/money';
import { DiscountDialog, DiscountDialogData } from './discount-dialog';
import { InvoicesApi } from './invoices-api';
import {
  INVOICE_STATUS_LABELS,
  InvoiceDetails,
  PAYMENT_METHOD_LABELS,
  Payment,
} from './invoices.models';
import { PaymentDialog, PaymentDialogData } from './payment-dialog';
import { VoidPaymentDialog, VoidPaymentDialogData } from './void-payment-dialog';

/** One invoice as a single sheet: what was done, what it costs, what was paid. */
@Component({
  selector: 'app-invoice-details',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './invoice-details.html',
  styleUrl: './invoice-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceDetailsPage {
  private readonly api = inject(InvoicesApi);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly results = inject(ResultHandler);
  private readonly destroyRef = inject(DestroyRef);
  private readonly invoiceId = Number(inject(ActivatedRoute).snapshot.paramMap.get('invoiceId'));

  readonly canPay = this.auth.can('invoices.pay');
  readonly canDiscount = this.auth.can('invoices.discount');
  readonly canVoid = this.auth.can('invoices.void_payment');

  readonly invoice = signal<InvoiceDetails | null>(null);
  readonly error = signal('');
  readonly statusLabels = INVOICE_STATUS_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly money = formatMoney;
  readonly date = formatDate;
  readonly dayLabel = formatDayLabel;

  constructor() {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.api
      .get(this.invoiceId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (invoice) => this.invoice.set(invoice),
        error: (err: unknown) =>
          this.error.set(
            this.results.message(err, 'تعذر تحميل الفاتورة. تحقق من الاتصال وأعد المحاولة.'),
          ),
      });
  }

  openPay(invoice: InvoiceDetails): void {
    this.dialog
      .open<PaymentDialog, PaymentDialogData, InvoiceDetails | undefined>(PaymentDialog, {
        width: '440px',
        maxWidth: '95vw',
        data: { invoice },
      })
      .afterClosed()
      .subscribe((updated) => {
        if (updated) this.invoice.set(updated);
      });
  }

  openDiscount(invoice: InvoiceDetails): void {
    this.dialog
      .open<DiscountDialog, DiscountDialogData, InvoiceDetails | undefined>(DiscountDialog, {
        width: '420px',
        maxWidth: '95vw',
        data: { invoice },
      })
      .afterClosed()
      .subscribe((updated) => {
        if (updated) this.invoice.set(updated);
      });
  }

  openVoid(payment: Payment, invoiceCode: string): void {
    this.dialog
      .open<VoidPaymentDialog, VoidPaymentDialogData, InvoiceDetails | undefined>(
        VoidPaymentDialog,
        {
          width: '440px',
          maxWidth: '95vw',
          data: { payment, invoiceCode },
        },
      )
      .afterClosed()
      .subscribe((updated) => {
        if (updated) this.invoice.set(updated);
      });
  }
}
