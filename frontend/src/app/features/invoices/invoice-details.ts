import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ResultHandler } from '@core/http';
import { formatDayLabel } from '@features/appointments/ui';
import { formatDate } from '@shared/format/date';
import { formatMoney } from '@shared/format/money';
import { InvoicesApi } from './invoices-api';
import { INVOICE_STATUS_LABELS, InvoiceDetails, PAYMENT_METHOD_LABELS } from './invoices.models';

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
  private readonly results = inject(ResultHandler);
  private readonly destroyRef = inject(DestroyRef);
  private readonly invoiceId = Number(inject(ActivatedRoute).snapshot.paramMap.get('invoiceId'));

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
}
