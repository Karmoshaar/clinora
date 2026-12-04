import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, ParamMap, Params, Router, RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  EMPTY,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
} from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { formatDate } from '@shared/format/date';
import { formatMoney } from '@shared/format/money';
import { Pager, PagerChange } from '@shared/ui/pager/pager';
import { InvoicesApi } from './invoices-api';
import {
  INVOICE_STATUS_LABELS,
  InvoiceDetails,
  InvoicesPage,
  InvoicesQuery,
  InvoiceStatus,
  InvoiceSummary,
} from './invoices.models';
import { PaymentDialog, PaymentDialogData } from './payment-dialog';

const DEFAULT_SIZE = 10;

/** The address holds the search, status and page, so coming back from an invoice keeps the place. */
function readQuery(params: ParamMap): InvoicesQuery {
  const status = params.get('status') as InvoiceStatus | null;
  return {
    q: params.get('q') ?? '',
    status: status && status in INVOICE_STATUS_LABELS ? status : undefined,
    page: Math.max(1, Number(params.get('page')) || 1),
    size: Number(params.get('size')) || DEFAULT_SIZE,
  };
}

@Component({
  selector: 'app-invoice-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    Pager,
  ],
  templateUrl: './invoice-list.html',
  styleUrl: './invoice-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceList {
  private readonly api = inject(InvoicesApi);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly results = inject(ResultHandler);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly retry = new BehaviorSubject<void>(undefined);

  readonly seesAll = this.auth.can('appointments.view_all');
  readonly canPay = this.auth.can('invoices.pay');
  readonly labels = INVOICE_STATUS_LABELS;
  readonly filters: { label: string; status?: InvoiceStatus }[] = [
    { label: 'الكل' },
    ...(Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map((status) => ({
      label: INVOICE_STATUS_LABELS[status],
      status,
    })),
  ];
  readonly money = formatMoney;
  readonly date = formatDate;

  readonly query = signal(readQuery(this.route.snapshot.queryParamMap));
  readonly search = new FormControl(this.query().q ?? '', { nonNullable: true });
  readonly page = signal<InvoicesPage | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly refreshing = computed(() => this.loading() && this.page() !== null);
  readonly filtered = computed(() => Boolean(this.query().q || this.query().status));

  constructor() {
    combineLatest([this.route.queryParamMap, this.retry])
      .pipe(
        switchMap(([params]) => {
          const query = readQuery(params);
          this.query.set(query);
          this.loading.set(true);
          this.error.set('');
          return this.api.list(query).pipe(
            catchError((err: unknown) => {
              this.loading.set(false);
              this.page.set(null);
              this.error.set(
                this.results.message(err, 'تعذر تحميل الفواتير. تحقق من الاتصال وأعد المحاولة.'),
              );
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.page.set(page);
        this.loading.set(false);
      });

    this.search.valueChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((q) => this.go({ q: q || null, page: null }));
  }

  load(): void {
    this.retry.next();
  }

  setStatus(status?: InvoiceStatus): void {
    this.go({ status: status ?? null, page: null });
  }

  onPage({ pageIndex, pageSize }: PagerChange): void {
    this.go({ page: pageIndex + 1, size: pageSize });
  }

  clearFilters(): void {
    this.search.setValue('', { emitEvent: false });
    this.go({ q: null, status: null, page: null });
  }

  clearSearch(): void {
    this.search.setValue('');
  }

  openPay(invoice: InvoiceSummary): void {
    this.dialog
      .open<PaymentDialog, PaymentDialogData, InvoiceDetails | undefined>(PaymentDialog, {
        width: '440px',
        maxWidth: '95vw',
        data: { invoice },
      })
      .afterClosed()
      .subscribe((updated) => {
        if (updated) this.load();
      });
  }

  private go(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
