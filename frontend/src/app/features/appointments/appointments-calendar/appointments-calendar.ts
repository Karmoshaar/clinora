import {
  AnimationCallbackEvent,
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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EMPTY, Subject, catchError, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { DoctorOption, LookupsApi } from '@core/lookups';
import { provideIsoDates } from '@shared/date/iso-date-adapter';
import {
  AppointmentDetails,
  AppointmentDetailsData,
  AppointmentDetailsResult,
} from '../appointment-details/appointment-details';
import { AppointmentDialog, AppointmentDialogData } from '../appointment-dialog/appointment-dialog';
import { AppointmentsApi } from '../appointments-api';
import { ACTIVE_STATUSES, Appointment, STATUS_LABELS } from '../appointments.models';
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
    MatDatepickerModule,
    MatIconModule,
    MatMenuModule,
    MatProgressBarModule,
  ],
  providers: provideIsoDates(),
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
  /** True once data has arrived: later reloads keep the grid instead of rebuilding it. */
  readonly loaded = signal(false);
  readonly refreshing = computed(() => this.loading() && this.loaded());
  /** The appointment the user just booked or moved to a new status. */
  readonly highlightId = signal<number | null>(null);
  /** Marked only when the fresh data arrives, so a slow server cannot use up the ring early. */
  private changedId: number | null = null;

  /** Cancelled and no-show free their slot, so they are not drawn. */
  readonly visible = computed(() =>
    this.appointments().filter((a) => ACTIVE_STATUSES.includes(a.status)),
  );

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

  /** Counted for the dates on screen only, so a day still loading never shows another day's queue. */
  readonly waiting = computed(() => {
    const shown = this.view() === 'week' ? this.days() : [this.date()];
    return this.visible().filter((a) => a.status === 'CheckedIn' && shown.includes(a.date)).length;
  });
  readonly isEmpty = computed(
    () => !this.loading() && !this.error() && this.visible().length === 0,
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
                this.loaded.set(false);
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
        this.highlightId.set(this.changedId);
        this.appointments.set(items);
        this.loading.set(false);
        this.loaded.set(true);
      });
    this.load();
  }

  load(): void {
    this.refresh.next();
  }

  setDate(value: string): void {
    if (!value) return;
    this.forgetChange();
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
    this.forgetChange();
    this.view.set(view);
    this.load();
  }

  setDoctor(id: number | null): void {
    this.forgetChange();
    this.doctorFilter.set(id);
    this.load();
  }

  openDay(date: string): void {
    this.forgetChange();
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

  forDoctor(doctor: DoctorOption): Appointment[] {
    return this.visible().filter((a) => a.doctorId === doctor.id && a.date === this.date());
  }

  forDay(date: string): Appointment[] {
    return this.visible().filter((a) => a.date === date);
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

  /** Fade only the block the user just cancelled. A change of day removes blocks at once. */
  leave(event: AnimationCallbackEvent, id: number): void {
    if (id !== this.changedId) {
      event.animationComplete();
      return;
    }
    event.target.addEventListener('animationend', () => event.animationComplete(), { once: true });
    event.target.classList.add('appt-out');
  }

  /** The ring plays once. Clearing the id lets the same block be marked again later. */
  onAnimationEnd(event: AnimationEvent, id: number): void {
    if (event.animationName.endsWith('ring') && this.highlightId() === id) {
      this.changedId = null;
      this.highlightId.set(null);
    }
  }

  private forgetChange(): void {
    this.changedId = null;
    this.highlightId.set(null);
  }

  openDetails(appointment: Appointment): void {
    const ref = this.dialog.open<
      AppointmentDetails,
      AppointmentDetailsData,
      AppointmentDetailsResult
    >(AppointmentDetails, {
      width: '420px',
      maxWidth: '95vw',
      autoFocus: 'dialog',
      data: { appointment },
    });
    ref.afterClosed().subscribe((result) => {
      if (result === 'changed') {
        this.changedId = appointment.id;
        this.load();
      }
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
      this.changedId = saved.id;
      this.load();
    });
  }
}
