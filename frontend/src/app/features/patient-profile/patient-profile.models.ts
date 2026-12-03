import { Appointment } from '@features/appointments';
import { InvoiceSummary } from '@features/invoices';
import { Patient } from '@features/patients';
import { VisitRecord } from '@features/visits';
import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';

export interface PatientProfileData {
  patient: Patient;
  appointments: Appointment[];
  visits: VisitRecord[];
  teeth: ToothProcedure[];
  invoices: InvoiceSummary[];
}
