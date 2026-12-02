import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EMPTY, Subject, catchError, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { DoctorOption, LookupsApi } from '@core/lookups';
import {
  AppointmentDetails,
  AppointmentDetailsData,
  AppointmentDetailsResult,
} from '../appointment-details/appointment-details';
import { AppointmentDialog, AppointmentDialogData } from '../appointment-dialog/appointment-dialog';
import { AppointmentsApi } from '../appointments-api';
import { Appointment, STATUS_LABELS } from '../appointments.models';
import {
  SLOT_COUNT,
  addDays,
  dayName,
  slotIndex,
  slotTime,
  todayIso,
  weekDays,
} from '../appointments.time';

type View = 'day' | 'week';

@Component({
  selector: 'app-appointments-calendar',
  imports: [
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
  ],
  templateUrl: './appointments-calendar.html',
  styleUrl: './appointments-calendar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppointmentsCalendar {
  private readonly api = inject(AppointmentsApi);
  private readonly lookups = inject(LookupsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();

  readonly canManage = computed(() => this.auth.can('appointments.manage'));
  readonly seesAll = computed(() => this.auth.can('appointments.view_all'));

  readonly date = signal(todayIso());
  readonly view = signal<View>('day');
  readonly doctorFilter = signal<number | null>(null);
  readonly doctors = signal<DoctorOption[]>([]);
  readonly appointments = signal<Appointment[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly statusLabels = STATUS_LABELS;
  readonly slots = Array.from({ length: SLOT_COUNT }, (_, i) => i);
  readonly slotLabel = slotTime;
  readonly hourLabels = this.slots.filter((i) => i % 2 === 0);

  readonly days = computed(() => weekDays(this.date()));

  /** A doctor sees one column, their own. Everyone else sees the doctors the filter allows. */
  readonly columns = computed(() => {
    const all = this.doctors();
    if (!this.seesAll()) {
      const mine = all.filter((d) => d.fullName === this.auth.fullName());
      return mine.length
        ? mine
        : all.filter((d) => this.appointments().some((a) => a.doctorId === d.id));
    }
    const filter = this.doctorFilter();
    return filter ? all.filter((d) => d.id === filter) : all;
  });

  readonly gridColumns = computed(
    () => `64px repeat(${Math.max(1, this.columns().length)}, minmax(150px, 1fr))`,
  );

  readonly waiting = computed(
    () => this.appointments().filter((a) => a.status === 'CheckedIn').length,
  );
  readonly isEmpty = computed(
    () => !this.loading() && !this.error() && this.appointments().length === 0,
  );

  constructor() {
    this.lookups
      .doctors()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (doctors) => this.doctors.set(doctors),
        error: (err: unknown) =>
          this.results.error(err, 'تعذر تحميل قائمة الأطباء. أعد تحميل الصفحة.'),
      });

    this.refresh
      .pipe(
        // switchMap drops the previous request, so a slow old day never replaces the one on screen.
        switchMap(() => {
          this.loading.set(true);
          this.error.set('');
          const days = this.view() === 'week' ? this.days() : [this.date()];
          return this.api
            .list({
              from: days[0],
              to: days[days.length - 1],
              doctorId: this.doctorFilter() ?? undefined,
            })
            .pipe(
              catchError((err: unknown) => {
                this.loading.set(false);
                this.error.set(
                  this.results.message(err, 'تعذر تحميل المواعيد. تحقق من الاتصال وأعد المحاولة.'),
                );
                return EMPTY;
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((items) => {
        this.appointments.set(items);
        this.loading.set(false);
      });
    this.load();
  }

  load(): void {
    this.refresh.next();
  }

  setDate(value: string): void {
    if (!value) return;
    this.date.set(value);
    this.load();
  }

  shift(step: number): void {
    this.setDate(addDays(this.date(), this.view() === 'week' ? step * 7 : step));
  }

  goToday(): void {
    this.setDate(todayIso());
  }

  setView(view: View): void {
    this.view.set(view);
    this.load();
  }

  setDoctor(id: number | null): void {
    this.doctorFilter.set(id);
    this.load();
  }

  openDay(date: string): void {
    this.date.set(date);
    this.view.set('day');
    this.load();
  }

  dayName = dayName;

  readonly doctorFilterLabel = computed(() => {
    const doctor = this.doctors().find((d) => d.id === this.doctorFilter());
    return doctor ? `د. ${doctor.fullName}` : 'كل الأطباء';
  });

  readonly isToday = computed(() => this.date() === todayIso());

  /** The date input is invisible and covers the label, so a click anywhere opens the picker. */
  openPicker(event: Event): void {
    (event.target as HTMLInputElement).showPicker?.();
  }

  forDoctor(doctor: DoctorOption): Appointment[] {
    return this.appointments().filter((a) => a.doctorId === doctor.id && a.date === this.date());
  }

  forDay(date: string): Appointment[] {
    return this.appointments().filter((a) => a.date === date);
  }

  rowStart(a: Appointment): number {
    return slotIndex(a.startTime) + 2;
  }

  rowSpan(a: Appointment): number {
    return Math.max(1, slotIndex(a.endTime) - slotIndex(a.startTime));
  }

  /** Waiting patients are the thing the front desk must notice, so they are announced above the grid. */
  openBooking(doctorId?: number, startTime?: string): void {
    this.openDialog({ doctors: this.doctors(), doctorId, date: this.date(), startTime });
  }

  openDetails(appointment: Appointment): void {
    const ref = this.dialog.open<
      AppointmentDetails,
      AppointmentDetailsData,
      AppointmentDetailsResult
    >(AppointmentDetails, { width: '440px', maxWidth: '95vw', data: { appointment } });
    ref.afterClosed().subscribe((result) => {
      if (result === 'changed') this.load();
      if (result === 'edit') {
        this.openDialog({ doctors: this.doctors(), appointment, date: appointment.date });
      }
    });
  }

  private openDialog(data: AppointmentDialogData): void {
    const ref = this.dialog.open<AppointmentDialog, AppointmentDialogData, Appointment | undefined>(
      AppointmentDialog,
      { width: '600px', maxWidth: '95vw', data },
    );
    ref.afterClosed().subscribe((saved) => {
      if (!saved) return;
      // Show the day of the saved appointment so the new block is visible.
      if (saved.date !== this.date()) this.date.set(saved.date);
      this.load();
    });
  }
}
