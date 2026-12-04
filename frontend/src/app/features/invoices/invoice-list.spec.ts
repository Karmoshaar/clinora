import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, Subject, of, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { InvoiceList } from './invoice-list';
import { InvoicesApi } from './invoices-api';
import { InvoicesPage, InvoicesQuery } from './invoices.models';

const pageOf = (patientName: string, total = 1): InvoicesPage => ({
  items: [
    {
      id: 7,
      code: 'INV-0007',
      patientId: 1,
      patientName,
      doctorName: 'رنا الخطيب',
      date: '2026-11-24',
      netAmount: 180,
      paidAmount: 100,
      remainingAmount: 80,
      status: 'PartiallyPaid',
    },
  ],
  total,
});

async function setup(
  role: Role,
  list: (query: InvoicesQuery) => Observable<InvoicesPage> = () => of(pageOf('سامر حداد')),
  url = '/invoices',
) {
  const spy = vi.fn(list);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'invoices', component: InvoiceList }]),
      { provide: InvoicesApi, useValue: { list: spy } },
      { provide: AuthService, useValue: { can: (c: Capability) => hasCapability(role, c) } },
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  const button = (text: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!;
  const el = harness.routeNativeElement as HTMLElement;
  return { el, list: spy, harness, button, router: TestBed.inject(Router) };
}

describe('InvoiceList', () => {
  it('shows what the server sent and links to the invoice', async () => {
    const { el } = await setup('Receptionist');
    expect(el.querySelector('.due')?.textContent).toContain('$80');
    expect(el.querySelector('.chip')?.textContent).toContain('مدفوعة جزئياً');
    expect(el.querySelector('.rows a')?.getAttribute('href')).toBe('/invoices/7');
    expect(el.querySelector('.collected')?.textContent).toContain('$100');
    expect(el.querySelector('.scope')).toBeNull();
    expect(el.querySelector('.pay-btn')?.textContent).toContain('تسجيل دفعة');
  });

  it('tells a doctor the list holds only their own visits', async () => {
    const { el } = await setup('Doctor');
    expect(el.querySelector('.scope')?.textContent).toContain('فواتير زياراتك فقط');
    expect(el.querySelector('.pay-btn')).toBeNull();
  });

  it('restores search, status and page from the address', async () => {
    const { el, list } = await setup('Admin', undefined, '/invoices?q=سامر&status=Unpaid&page=2');
    expect(list).toHaveBeenCalledWith({ q: 'سامر', status: 'Unpaid', page: 2, size: 10 });
    expect(el.querySelector('[aria-pressed=true]')?.textContent).toContain('غير مدفوعة');
  });

  it('goes back to the first page when the status changes', async () => {
    const { list, button, harness, router } = await setup('Admin', undefined, '/invoices?page=2');
    button('مدفوعة جزئياً').click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/invoices?status=PartiallyPaid');
    expect(list).toHaveBeenLastCalledWith({ q: '', status: 'PartiallyPaid', page: 1, size: 10 });
  });

  it('offers all invoices when the filter matches none', async () => {
    const { el, button, harness, router } = await setup(
      'Admin',
      () => of({ items: [], total: 0 }),
      '/invoices?status=Paid',
    );
    expect(el.textContent).toContain('لا فواتير تطابق');
    button('عرض كل الفواتير').click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/invoices');
  });

  it('never lets a slow old answer replace a newer one', async () => {
    const slow = new Subject<InvoicesPage>();
    const { el, button, harness } = await setup('Admin', ({ status }) =>
      status ? of(pageOf('الجديد')) : slow,
    );
    button('غير مدفوعة').click();
    await harness.fixture.whenStable();
    slow.next(pageOf('القديم'));
    harness.detectChanges();
    expect(el.querySelector('.who')?.textContent).toContain('الجديد');
  });

  it("shows the server's message and retries", async () => {
    const { el, list, button } = await setup('Admin', () =>
      throwError(() => new HttpErrorResponse({ status: 403, error: { detail: 'غير مسموح.' } })),
    );
    expect(el.querySelector('[role=alert]')?.textContent).toContain('غير مسموح.');
    button('إعادة المحاولة').click();
    expect(list).toHaveBeenCalledTimes(2);
  });
});
