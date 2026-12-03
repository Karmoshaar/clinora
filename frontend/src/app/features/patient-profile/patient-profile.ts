import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { DoctorOption, LookupsApi, MedicalCondition, MedicalConditionsStore } from '@core/lookups';
import { Appointment, STATUS_LABELS, todayIso } from '@features/appointments';
import {
  AppointmentDetails,
  AppointmentDetailsData,
  AppointmentDetailsResult,
  AppointmentDialog,
  AppointmentDialogData,
  formatDayLabel,
} from '@features/appointments/ui';
import { PatientAttachments } from '@features/attachments/ui';
import { INVOICE_STATUS_LABELS } from '@features/invoices';
import { Patient, calculateAgeYears, formatAge, initials } from '@features/patients';
import { formatMoney } from '@shared/format/money';
import { PatientDialog, PatientDialogData } from '@features/patients/ui';
import { ConditionsDialog, ConditionsDialogData } from './conditions-dialog';
import { PatientProfileApi } from './patient-profile-api';
import { PatientProfileData } from './patient-profile.models';
import { VisitHistory } from './visit-history';

const TABS = ['visits', 'appointments', 'invoices', 'files'] as const;
/** Primary teeth only, before the first permanent molars. */
const PRIMARY_TEETH_UNTIL_AGE = 6;

/** One patient, everything the signed-in role may see about them. */
@Component({
  selector: 'app-patient-profile',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    PatientAttachments,
    VisitHistory,
  ],
  templateUrl: './patient-profile.html',
  styleUrl: './patient-profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientProfile {
  private readonly api = inject(PatientProfileApi);
  private readonly lookups = inject(LookupsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  readonly medical = inject(MedicalConditionsStore);
  readonly patientId = Number(this.route.snapshot.paramMap.get('patientId'));

  readonly canEdit = this.auth.can('patients.manage');
  readonly canEditMedical = this.auth.can('medical_history.manage');
  readonly canBook = this.auth.can('appointments.manage');
  readonly canViewVisits = this.auth.can('visits.view');
  readonly canRecordVisits = this.auth.can('visits.manage');
  readonly canViewInvoices = this.auth.can('invoices.view');
  readonly canViewFiles = this.auth.can('attachments.view');
  readonly seesAll = this.auth.can('appointments.view_all');

  readonly data = signal<PatientProfileData | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly openingBooking = signal(false);

  /** The tab is in the address, so coming back from a visit lands on the same one. */
  readonly tab = signal(this.firstTab());

  readonly statusLabels = STATUS_LABELS;
  readonly invoiceLabels = INVOICE_STATUS_LABELS;
  readonly dayLabel = formatDayLabel;
  readonly formatAge = formatAge;
  readonly initials = initials;
  readonly money = formatMoney;

  /** Null while the catalog is missing: "no allergies" is never said on a guess. */
  private readonly conditions = computed<MedicalCondition[] | null>(() => {
    const patient = this.data()?.patient;
    if (!patient || !this.medical.loaded()) return null;
    const known = patient.conditions.map((id) => this.medical.byId().get(id));
    return known.every((c) => c !== undefined) ? known : null;
  });
  readonly conditionsKnown = computed(() => this.conditions() !== null);
  readonly allergies = computed(() => this.conditions()?.filter((c) => c.type === 'Allergy') ?? []);
  readonly chronic = computed(() => this.conditions()?.filter((c) => c.type === 'Chronic') ?? []);

  /** In the clinic now: the visit is the next step. */
  readonly current = computed(
    () =>
      this.data()?.appointments.find(
        (a) => a.date === todayIso() && ['CheckedIn', 'InProgress'].includes(a.status),
      ) ?? null,
  );
  readonly next = computed(() => {
    const coming = this.data()?.appointments.filter(
      (a) => a.status === 'Scheduled' && a.date >= todayIso(),
    );
    const key = (a: Appointment) => `${a.date} ${a.startTime}`;
    return coming?.sort((a, b) => key(a).localeCompare(key(b)))[0] ?? null;
  });
  readonly dentition = computed(() => {
    const age = calculateAgeYears(this.data()?.patient.birthDate ?? '');
    return age !== null && age < PRIMARY_TEETH_UNTIL_AGE ? 'primary' : 'permanent';
  });

  constructor() {
    this.medical.load();
    this.refresh
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          return this.api.load(this.patientId).pipe(
            catchError((err: unknown) => {
              this.loading.set(false);
              this.error.set(
                this.results.message(err, 'تعذر تحميل ملف المريض. تحقق من الاتصال وأعد المحاولة.'),
              );
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.data.set(data);
        this.loading.set(false);
      });
    this.load();
  }

  load(): void {
    this.refresh.next();
  }

  selectTab(index: number): void {
    this.tab.set(index);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: TABS[index] },
      replaceUrl: true,
    });
  }

  /** A doctor opens the file for the teeth, reception for the appointments. */
  private firstTab(): number {
    const wanted = TABS.indexOf(
      this.route.snapshot.queryParamMap.get('tab') as (typeof TABS)[number],
    );
    if (wanted >= 0) return wanted;
    return TABS.indexOf(this.auth.can('visits.manage') ? 'visits' : 'appointments');
  }

  editPatient(patient: Patient): void {
    this.dialog
      .open<PatientDialog, PatientDialogData, Patient | undefined>(PatientDialog, {
        width: '560px',
        maxWidth: '95vw',
        data: { patient, conditions: this.medical.conditions() },
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.load();
      });
  }

  editConditions(patient: Patient): void {
    this.dialog
      .open<ConditionsDialog, ConditionsDialogData, boolean>(ConditionsDialog, {
        width: '520px',
        maxWidth: '95vw',
        data: {
          patientId: patient.id,
          patientName: patient.fullName,
          selected: patient.conditions,
          conditions: this.medical.conditions(),
        },
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.load();
      });
  }

  book(patient: Patient): void {
    this.withDoctors((doctors) => this.openBooking({ doctors, patient, date: todayIso() }));
  }

  openAppointment(appointment: Appointment): void {
    this.dialog
      .open<AppointmentDetails, AppointmentDetailsData, AppointmentDetailsResult>(
        AppointmentDetails,
        { width: '420px', maxWidth: '95vw', autoFocus: 'dialog', data: { appointment } },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result === 'changed') this.load();
        if (result === 'edit') {
          this.withDoctors((doctors) =>
            this.openBooking({ doctors, appointment, date: appointment.date }),
          );
        }
      });
  }

  private withDoctors(then: (doctors: DoctorOption[]) => void): void {
    if (this.openingBooking()) return;
    this.openingBooking.set(true);
    this.lookups
      .doctors()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (doctors) => {
          this.openingBooking.set(false);
          then(doctors);
        },
        error: (err: unknown) => {
          this.openingBooking.set(false);
          this.results.error(err, 'تعذر تحميل قائمة الأطباء. أعد المحاولة.');
        },
      });
  }

  private openBooking(data: AppointmentDialogData): void {
    this.dialog
      .open<AppointmentDialog, AppointmentDialogData, Appointment | undefined>(AppointmentDialog, {
        width: '600px',
        maxWidth: '95vw',
        data,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (!saved) return;
        this.selectTab(TABS.indexOf('appointments'));
        this.load();
      });
  }
}
