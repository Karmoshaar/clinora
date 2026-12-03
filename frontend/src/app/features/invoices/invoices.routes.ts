import { Routes } from '@angular/router';

import { InvoiceDetailsPage } from './invoice-details';
import { InvoiceList } from './invoice-list';

export const INVOICES_ROUTES: Routes = [
  { path: '', component: InvoiceList, title: 'الفواتير | CLINORA' },
  { path: ':invoiceId', component: InvoiceDetailsPage, title: 'الفاتورة | CLINORA' },
];
