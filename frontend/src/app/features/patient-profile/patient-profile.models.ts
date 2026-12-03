import { Appointment } from '@features/appointments';
import { Patient } from '@features/patients';
import { VisitRecord } from '@features/visits';
import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';

export type InvoiceStatus = 'Unpaid' | 'PartiallyPaid' | 'Paid';

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  Unpaid: 'غير مدفوعة',
  PartiallyPaid: 'مدفوعة جزئياً',
  Paid: 'مدفوعة',
};

/** All amounts come from the server; the screen never adds them up. */
export interface InvoiceSummary {
  id: number;
  code: string;
  /** yyyy-MM-dd */
  date: string;
  netAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: InvoiceStatus;
}

export interface PatientProfileData {
  patient: Patient;
  appointments: Appointment[];
  visits: VisitRecord[];
  teeth: ToothProcedure[];
  invoices: InvoiceSummary[];
}
