import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import {
  Appointment,
  AppointmentStatus,
  AppointmentsApi,
  STATUS_LABELS,
  todayIso,
} from '@features/appointments';
import { formatDayLabel } from '@features/appointments/ui';

/** What needs attention first: the exam under way, then who is waiting, then what is done. */
const ORDER: AppointmentStatus[] = ['InProgress', 'CheckedIn', 'Completed'];

/** The menu entry for visits: today's appointments that have, or can have, a visit. */
@Component({
  selector: 'app-visit-list',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './visit-list.html',
  styleUrl: './visit-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitList {
  private readonly api = inject(AppointmentsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);

  readonly labels = STATUS_LABELS;
  readonly records = computed(() => this.auth.can('visits.manage'));
  readonly loading = signal(true);
  readonly error = signal('');
  private readonly appointments = signal<Appointment[]>([]);

  readonly rows = computed(() =>
    this.appointments()
      .filter((a) => ORDER.includes(a.status))
      .sort(
        (a, b) =>
          ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
          a.startTime.localeCompare(b.startTime),
      ),
  );

  readonly today = formatDayLabel(todayIso());
  private readonly open = computed(() => this.rows().filter((a) => a.status !== 'Completed'));
  /** Whoever is on the chair now, otherwise the next one waiting. */
  readonly current = computed(() => this.open()[0] ?? null);
  readonly others = computed(() => this.open().slice(1));
  readonly done = computed(() => this.rows().filter((a) => a.status === 'Completed'));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const today = todayIso();
    this.api.list({ from: today, to: today }).subscribe({
      next: (items) => {
        this.appointments.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(
          this.results.message(err, 'تعذر تحميل زيارات اليوم. تحقق من الاتصال وأعد المحاولة.'),
        );
      },
    });
  }

  initials(fullName: string): string {
    return fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join('');
  }

  action(a: Appointment): string {
    if (a.status === 'Completed') return 'عرض الزيارة';
    return this.records() ? 'توثيق الزيارة' : 'فتح الزيارة';
  }
}
