export type InvoiceStatus = 'Unpaid' | 'PartiallyPaid' | 'Paid';

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  Unpaid: 'غير مدفوعة',
  PartiallyPaid: 'مدفوعة جزئياً',
  Paid: 'مدفوعة',
};

export type PaymentMethod = 'Cash' | 'Card' | 'BankTransfer';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  Cash: 'نقدي',
  Card: 'بطاقة',
  BankTransfer: 'تحويل بنكي',
};

/** All amounts come from the server; the screens never add them up. */
export interface InvoiceSummary {
  id: number;
  /** Printed invoice number, e.g. INV-1042. */
  code: string;
  patientId: number;
  patientName: string;
  doctorName: string;
  /** yyyy-MM-dd */
  date: string;
  netAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: InvoiceStatus;
}

export interface InvoiceItem {
  serviceName: string;
  /** Null for a general procedure. */
  toothNumber: number | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Payment {
  id: number;
  amount: number;
  method: PaymentMethod;
  receivedBy: string;
  /** yyyy-MM-dd */
  date: string;
  /** Payments are never deleted. A voided one stays on record with its reason. */
  voided: { by: string; date: string; reason: string } | null;
}

export interface InvoiceDetails extends InvoiceSummary {
  consultationFee: number;
  items: InvoiceItem[];
  totalAmount: number;
  discount: number;
  maxDiscount: number;
  payments: Payment[];
}

export interface PayRequest {
  amount: number;
  method: PaymentMethod;
}

export interface DiscountRequest {
  discount: number;
}

export interface VoidPaymentRequest {
  reason: string;
}

export interface InvoicesQuery {
  q?: string;
  status?: InvoiceStatus;
  patientId?: number;
  page: number;
  size: number;
}

export interface InvoicesPage {
  items: InvoiceSummary[];
  total: number;
}
