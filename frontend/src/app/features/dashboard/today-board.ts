import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import {
  Appointment,
  SLOT_COUNT,
  STATUS_LABELS,
  slotIndex,
  slotTime,
} from '@features/appointments';
import { DoctorOption } from '@core/lookups';

/** Today at a glance: one lane per doctor with a "now" line, and who is next in the waiting room. */
@Component({
  selector: 'app-today-board',
  imports: [MatButtonModule],
  templateUrl: './today-board.html',
  styleUrl: './today-board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodayBoard {
  readonly doctors = input.required<DoctorOption[]>();
  readonly appointments = input.required<Appointment[]>();
  readonly now = input.required<Date>();
  readonly open = output<Appointment>();

  readonly labels = STATUS_LABELS;
  readonly hours = Array.from({ length: SLOT_COUNT / 2 }, (_, i) => ({
    time: slotTime(i * 2),
    at: ((i * 2) / SLOT_COUNT) * 100,
  }));

  /** Position of the current time across the day, or null outside clinic hours. */
  readonly nowAt = computed(() => {
    const [h, m] = slotTime(0).split(':').map(Number);
    const minutes = this.now().getHours() * 60 + this.now().getMinutes() - (h * 60 + m);
    const at = (minutes / 30 / SLOT_COUNT) * 100;
    return at >= 0 && at <= 100 ? at : null;
  });

  readonly next = computed(
    () =>
      this.appointments()
        .filter((a) => a.status === 'CheckedIn')
        .sort((a, b) => a.startTime.localeCompare(b.startTime))[0] ?? null,
  );

  lane(doctor: DoctorOption): Appointment[] {
    return this.appointments().filter((a) => a.doctorId === doctor.id);
  }

  start(a: Appointment): number {
    return (slotIndex(a.startTime) / SLOT_COUNT) * 100;
  }

  width(a: Appointment): number {
    return ((slotIndex(a.endTime) - slotIndex(a.startTime)) / SLOT_COUNT) * 100;
  }
}
