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
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, forkJoin, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { DoctorOption, LookupsApi, MedicalConditionsStore } from '@core/lookups';
import {
  ACTIVE_STATUSES,
  Appointment,
  AppointmentStatus,
  AppointmentsApi,
  STATUS_LABELS,
  slotIndex,
  slotTime,
  todayIso,
} from '@features/appointments';
import {
  AppointmentDetails,
  AppointmentDetailsData,
  AppointmentDetailsResult,
  AppointmentDialog,
  AppointmentDialogData,
  formatDayLabel,
} from '@features/appointments/ui';
import { PatientDialog, PatientDialogData } from '@features/patients/ui';
import { DashboardApi, DashboardSummary } from './dashboard-api';
import { TodayBoard } from './today-board';

interface Stat {
  icon: string;
  label: string;
  value: string;
  hint?: string;
  /** An amount after the hint, isolated so the sign stays before the number. */
  hintAmount?: string;
}

/** Radius that makes the circumference 100, so each status share is its dash length. */
const RING_RADIUS = 15.915;

/** Short and readable: "25 د" under an hour, then "2 س 5 د". */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} د`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} س ${rest} د` : `${Math.floor(minutes / 60)} س`;
}

const money = (value: number): string => `$${value.toLocaleString('en-US')}`;

@Component({
  selector: 'app-dashboard',
  imports: [MatButtonModule, MatIconModule, RouterLink, TodayBoard],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly appointmentsApi = inject(AppointmentsApi);
  private readonly dashboardApi = inject(DashboardApi);
  private readonly lookups = inject(LookupsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly dialog = inject(MatDialog);
  private readonly conditions = inject(MedicalConditionsStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();

  readonly canBook = computed(() => this.auth.can('appointments.manage'));
  readonly canAddPatient = computed(() => this.auth.can('patients.manage'));
  readonly seesAll = computed(() => this.auth.can('appointments.view_all'));

  readonly now = signal(new Date());
  readonly loading = signal(true);
  readonly error = signal('');
  readonly doctors = signal<DoctorOption[]>([]);
  readonly appointments = signal<Appointment[]>([]);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly ringRadius = RING_RADIUS;

  readonly greeting = computed(() => {
    const hello = this.now().getHours() < 12 ? 'صباح الخير' : 'مساء الخير';
    return `${hello}، ${this.auth.fullName().split(' ')[0]}`;
  });
  readonly today = computed(() => formatDayLabel(todayIso(this.now())));
  readonly time = computed(() => this.now().toTimeString().slice(0, 5));

  readonly active = computed(() =>
    this.appointments().filter((a) => ACTIVE_STATUSES.includes(a.status)),
  );

  /** A doctor sees one lane, their own. */
  readonly lanes = computed(() =>
    this.seesAll()
      ? this.doctors()
      : this.doctors().filter((d) => d.fullName === this.auth.fullName()),
  );

  readonly waiting = computed(() =>
    this.active()
      .filter((a) => a.status === 'CheckedIn')
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((a) => ({ appointment: a, ...this.sinceStart(a) })),
  );

  readonly byStatus = computed(() => {
    const total = this.active().length;
    let offset = 25; // start at twelve o'clock
    return ACTIVE_STATUSES.map((status: AppointmentStatus) => {
      const count = this.active().filter((a) => a.status === status).length;
      const share = total ? (count / total) * 100 : 0;
      const part = { status, label: STATUS_LABELS[status], count, share, offset };
      offset -= share;
      return part;
    });
  });

  readonly stats = computed<Stat[]>(() => {
    const s = this.summary();
    if (!s) return [];
    const completed = this.active().filter((a) => a.status === 'Completed').length;
    const stats: Stat[] = [
      {
        icon: 'event',
        label: this.seesAll() ? 'مواعيد اليوم' : 'مواعيدي اليوم',
        value: String(this.active().length),
        hint: `المكتملة: ${completed}`,
      },
      { icon: 'hourglass_top', label: 'في الانتظار', value: String(this.waiting().length) },
    ];
    if (s.myVisitsThisMonth !== undefined) {
      stats.push({
        icon: 'medical_services',
        label: 'زياراتي هذا الشهر',
        value: String(s.myVisitsThisMonth),
      });
    }
    if (s.revenueToday !== undefined) {
      stats.push({
        icon: 'payments',
        label: 'إيراد اليوم',
        value: money(s.revenueToday),
        hint: s.revenueMonth !== undefined ? 'هذا الشهر:' : undefined,
        hintAmount: s.revenueMonth !== undefined ? money(s.revenueMonth) : undefined,
      });
    }
    if (s.outstanding !== undefined) {
      stats.push({
        icon: 'receipt_long',
        label: 'مستحقات غير مدفوعة',
        value: money(s.outstanding),
      });
    }
    if (s.patientsCount !== undefined) {
      stats.push({
        icon: 'group',
        label: 'المرضى المسجلون',
        value: s.patientsCount.toLocaleString('en-US'),
      });
    }
    return stats;
  });

  readonly money = money;

  constructor() {
    this.conditions.load();
    this.refresh
      .pipe(
        switchMap(() => {
          this.now.set(new Date());
          this.loading.set(true);
          this.error.set('');
          const date = todayIso(this.now());
          return forkJoin({
            appointments: this.appointmentsApi.list({ from: date, to: date }),
            doctors: this.lookups.doctors(),
            summary: this.dashboardApi.summary(),
          }).pipe(
            catchError((err: unknown) => {
              this.loading.set(false);
              this.error.set(
                this.results.message(err, 'تعذر تحميل لوحة اليوم. تحقق من الاتصال وأعد المحاولة.'),
              );
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ appointments, doctors, summary }) => {
        this.appointments.set(appointments);
        this.doctors.set(doctors);
        this.summary.set(summary);
        this.loading.set(false);
      });
    this.load();

    // Keeps the clock and the "now" line moving while the screen stays open.
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  load(): void {
    this.refresh.next();
  }

  /** Minutes between the booked time and now, as words. */
  private sinceStart(a: Appointment): { text: string; tone: 'late' | 'due' | 'early' } {
    const [h, m] = slotTime(slotIndex(a.startTime)).split(':').map(Number);
    const minutes = this.now().getHours() * 60 + this.now().getMinutes() - (h * 60 + m);
    if (minutes < 0) return { text: `موعده بعد ${duration(-minutes)}`, tone: 'early' };
    return { text: `موعده منذ ${duration(minutes)}`, tone: minutes >= 30 ? 'late' : 'due' };
  }

  openDetails(appointment: Appointment): void {
    this.dialog
      .open<AppointmentDetails, AppointmentDetailsData, AppointmentDetailsResult>(
        AppointmentDetails,
        { width: '420px', maxWidth: '95vw', autoFocus: 'dialog', data: { appointment } },
      )
      .afterClosed()
      .subscribe((result) => {
        if (result === 'changed') this.load();
        if (result === 'edit') this.book(appointment);
      });
  }

  book(appointment?: Appointment): void {
    this.dialog
      .open<AppointmentDialog, AppointmentDialogData, Appointment | undefined>(AppointmentDialog, {
        width: '600px',
        maxWidth: '95vw',
        data: { doctors: this.doctors(), date: appointment?.date ?? todayIso(), appointment },
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.load();
      });
  }

  addPatient(): void {
    this.dialog.open<PatientDialog, PatientDialogData>(PatientDialog, {
      width: '560px',
      maxWidth: '95vw',
      data: { conditions: this.conditions.conditions() },
    });
  }
}
