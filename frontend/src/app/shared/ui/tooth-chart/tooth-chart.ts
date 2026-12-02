import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { Dentition, FISSURE_PATHS, TOOTH_PATHS, Tooth, layoutTeeth, toothName } from './teeth';

/** One procedure recorded on one tooth, as the server reports it. */
export interface ToothProcedure {
  tooth: number;
  service: string;
  /** yyyy-MM-dd */
  date: string;
}

/**
 * Interactive FDI chart. It draws and selects, and shows what was done on the selected tooth.
 * It knows nothing about visits, prices or roles: the screen using it decides what a pick means.
 */
@Component({
  selector: 'app-tooth-chart',
  imports: [MatButtonToggleModule],
  templateUrl: './tooth-chart.html',
  styleUrl: './tooth-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToothChart {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly procedures = input<readonly ToothProcedure[]>([]);
  readonly selected = model<number | null>(null);
  readonly dentition = model<Dentition>('permanent');

  readonly paths = TOOTH_PATHS;
  readonly fissures = FISSURE_PATHS;
  readonly teeth = computed(() => layoutTeeth(this.dentition()));
  readonly treated = computed(() => new Set(this.procedures().map((p) => p.tooth)));

  /** The one tooth in the tab order; arrows move it. */
  private readonly cursor = signal<number | null>(null);
  readonly tabStop = computed(() => {
    const numbers = this.teeth().map((t) => t.number);
    const wanted = this.cursor() ?? this.selected();
    return wanted !== null && numbers.includes(wanted) ? wanted : numbers[0];
  });

  readonly selectedName = computed(() => {
    const number = this.selected();
    return number === null ? '' : toothName(number);
  });

  /** Newest first. */
  readonly selectedProcedures = computed(() =>
    this.procedures()
      .filter((p) => p.tooth === this.selected())
      .sort((a, b) => b.date.localeCompare(a.date)),
  );

  setDentition(dentition: Dentition): void {
    this.dentition.set(dentition);
    this.selected.set(null);
    this.cursor.set(null);
  }

  /** A second click on the selected tooth clears the selection. */
  pick(number: number): void {
    this.cursor.set(number);
    this.selected.set(this.selected() === number ? null : number);
  }

  onKey(event: KeyboardEvent, tooth: Tooth): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.pick(tooth.number);
      return;
    }
    // Arrows follow what is on screen, so they do not flip with the page direction.
    const step: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    const move = step[event.key];
    if (!move) return;
    event.preventDefault();
    const next = this.teeth().find(
      (t) => t.arch === tooth.arch + move[0] && t.column === tooth.column + move[1],
    );
    if (!next) return;
    this.cursor.set(next.number);
    this.host.nativeElement.querySelector<SVGGElement>(`[data-tooth="${next.number}"]`)?.focus();
  }

  label(tooth: Tooth): string {
    const done = this.treated().has(tooth.number) ? '، معالج' : '';
    return `السن ${tooth.number}، ${tooth.name}${done}`;
  }
}
