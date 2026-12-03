import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { formatDayLabel } from '@features/appointments/ui';
import { VisitRecord } from '@features/visits';
import { ToothChart, ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';
import { Dentition } from '@shared/ui/tooth-chart/teeth';

/** The cumulative chart next to the visits behind it: picking a tooth keeps only its visits. */
@Component({
  selector: 'app-visit-history',
  imports: [MatButtonModule, ToothChart],
  templateUrl: './visit-history.html',
  styleUrl: './visit-history.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitHistory {
  readonly visits = input.required<readonly VisitRecord[]>();
  readonly teeth = input.required<readonly ToothProcedure[]>();
  readonly startWith = input<Dentition>('permanent');

  readonly dentition = linkedSignal(() => this.startWith());
  readonly tooth = signal<number | null>(null);
  readonly shown = computed(() => {
    const tooth = this.tooth();
    return tooth === null
      ? this.visits()
      : this.visits().filter((v) => v.items.some((i) => i.toothNumber === tooth));
  });
  readonly dayLabel = formatDayLabel;
}
