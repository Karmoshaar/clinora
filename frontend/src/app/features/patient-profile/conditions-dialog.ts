import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { filter, merge } from 'rxjs';

import { ResultHandler } from '@core/http';
import { MedicalCondition } from '@core/lookups';
import { UnsavedWorkService } from '@core/unsaved-work';
import { PatientProfileApi } from './patient-profile-api';

export interface ConditionsDialogData {
  patientId: number;
  patientName: string;
  selected: number[];
  conditions: MedicalCondition[];
}

/** Allergies and chronic conditions only, so a doctor can change them without the personal data. */
@Component({
  selector: 'app-conditions-dialog',
  imports: [MatButtonModule, MatCheckboxModule, MatDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>التاريخ الطبي</h2>
    <mat-dialog-content>
      <p>{{ data.patientName }}</p>
      @for (group of groups; track group.label) {
        <fieldset>
          <legend>{{ group.label }}</legend>
          @for (item of group.items; track item.id) {
            <mat-checkbox [checked]="selected().has(item.id)" (change)="toggle(item.id)">
              {{ item.nameAr }}
            </mat-checkbox>
          }
        </fieldset>
      }
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [disabled]="saving()" (click)="requestClose()">إلغاء</button>
      <button mat-flat-button type="button" [disabled]="saving()" (click)="save()">
        {{ saving() ? 'جاري الحفظ...' : 'حفظ' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    p {
      margin: 0 0 8px;
    }
    fieldset {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      margin: 0 0 12px;
      padding: 8px 12px;
      border: 1px solid var(--line);
      border-radius: var(--r-m);
    }
    legend {
      padding: 0 6px;
      color: var(--ink);
      font-weight: 600;
    }
    .error {
      color: var(--coral);
    }
  `,
})
export class ConditionsDialog {
  private readonly api = inject(PatientProfileApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly dialogRef = inject(MatDialogRef<ConditionsDialog, boolean>);
  readonly data = inject<ConditionsDialogData>(MAT_DIALOG_DATA);

  readonly groups = [
    { label: 'حساسية', items: this.data.conditions.filter((c) => c.type === 'Allergy') },
    { label: 'أمراض مزمنة', items: this.data.conditions.filter((c) => c.type === 'Chronic') },
  ];
  readonly selected = signal<ReadonlySet<number>>(new Set(this.data.selected));
  readonly saving = signal(false);
  readonly error = signal('');
  private readonly dirty = computed(
    () =>
      this.selected().size !== this.data.selected.length ||
      this.data.selected.some((id) => !this.selected().has(id)),
  );

  constructor() {
    this.dialogRef.disableClose = true;
    merge(
      this.dialogRef.backdropClick(),
      this.dialogRef.keydownEvents().pipe(filter((e) => e.key === 'Escape')),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.requestClose());
  }

  toggle(id: number): void {
    const next = new Set(this.selected());
    if (!next.delete(id)) next.add(id);
    this.selected.set(next);
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.dirty()).subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close(false);
    });
  }

  save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.updateConditions(this.data.patientId, [...this.selected()]).subscribe({
      next: () => {
        this.results.success('تم حفظ التاريخ الطبي.');
        this.dialogRef.close(true);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.results.message(err, 'تعذر حفظ التاريخ الطبي. أعد المحاولة.'));
      },
    });
  }
}
