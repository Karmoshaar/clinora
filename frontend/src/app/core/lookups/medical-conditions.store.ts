import { Injectable, computed, inject, signal } from '@angular/core';

import { ResultHandler } from '@core/http';
import { LookupsApi } from './lookups-api';
import { MedicalCondition } from './lookups.models';

@Injectable({ providedIn: 'root' })
export class MedicalConditionsStore {
  private readonly api = inject(LookupsApi);
  private readonly results = inject(ResultHandler);

  readonly conditions = signal<MedicalCondition[]>([]);
  readonly byId = computed(() => new Map(this.conditions().map((c) => [c.id, c])));
  readonly loaded = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  load(force = false): void {
    if (this.loading() || (this.loaded() && !force)) {
      return;
    }
    this.loading.set(true);
    this.error.set('');

    this.api.medicalConditions().subscribe({
      next: (items) => {
        this.conditions.set(items);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(this.results.error(err, 'تعذر تحميل قائمة التنبيهات الطبية.'));
      },
    });
  }
}
