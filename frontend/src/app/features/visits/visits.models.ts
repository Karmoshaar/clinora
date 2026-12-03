import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';

export interface ServiceItem {
  id: number;
  name: string;
  price: number;
}

export interface VisitItem {
  serviceId: number;
  serviceName: string;
  /** Null for a general procedure. */
  toothNumber: number | null;
  quantity: number;
  unitPrice: number;
}

export interface Visit {
  id: number;
  diagnosis: string;
  notes: string | null;
  items: VisitItem[];
  consultationFee: number;
  /** Computed by the server when the invoice is created. */
  total: number;
  invoiceId: number;
  invoiceCode: string;
}

export interface PatientAlert {
  type: 'Allergy' | 'Chronic';
  name: string;
}

/** Everything the visit screen needs about one appointment. */
export interface VisitContext {
  appointmentId: number;
  patientName: string;
  doctorName: string;
  date: string;
  startTime: string;
  /** True when the appointment is checked in or in progress, so a visit may be recorded. */
  canRecord: boolean;
  /** True for the doctor of this appointment. */
  isOwnDoctor: boolean;
  consultationFee: number;
  alerts: PatientAlert[];
  history: ToothProcedure[];
  visit: Visit | null;
}

export interface VisitNotes {
  diagnosis: string;
  notes: string | null;
}

export interface VisitCreateRequest extends VisitNotes {
  appointmentId: number;
  items: Omit<VisitItem, 'serviceName'>[];
}

/** One past visit as it appears in a patient's file. */
export interface VisitRecord {
  id: number;
  /** yyyy-MM-dd */
  date: string;
  doctorName: string;
  diagnosis: string;
  notes: string | null;
  items: VisitItem[];
  /** Computed by the server. */
  total: number;
  invoiceId: number;
  invoiceCode: string;
}
