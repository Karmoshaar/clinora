import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { filter } from 'rxjs';

import { ResultHandler } from '@core/http';
import { UnsavedWorkService } from '@core/unsaved-work';
import { normalizeDigits } from '@shared/date/digits';
import { formatMoney } from '@shared/format/money';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails } from './invoices.models';

export interface DiscountDialogData {
  invoice: InvoiceDetails;
}

function parseNonNegativeDecimal(raw: string): number | null {
  const clean = normalizeDigits(raw).replace(/,/g, '.').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
  const num = Number(clean);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function discountValidator(control: AbstractControl<string>): ValidationErrors | null {
  const raw = control.value.trim();
  if (!raw) return { required: true };
  return parseNonNegativeDecimal(raw) === null ? { format: true } : null;
}

@Component({
  selector: 'app-discount-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './discount-dialog.html',
  styleUrls: ['./invoice-dialog.scss', './discount-dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiscountDialog {
  private readonly api = inject(InvoicesApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<DiscountDialog, InvoiceDetails | undefined>);
  readonly data = inject<DiscountDialogData>(MAT_DIALOG_DATA);

  readonly money = formatMoney;
  readonly saving = signal(false);
  readonly submitError = signal('');

  readonly form = inject(NonNullableFormBuilder).group({
    discount: [String(this.data.invoice.discount), [discountValidator]],
  });

  constructor() {
    this.dialogRef.disableClose = true;
    this.dialogRef
      .backdropClick()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.requestClose());
    this.dialogRef
      .keydownEvents()
      .pipe(
        filter((e) => e.key === 'Escape'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.requestClose());

    this.form.controls.discount.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const normalized = normalizeDigits(value);
        if (normalized !== value) {
          this.form.controls.discount.setValue(normalized, { emitEvent: false });
        }
      });
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.form.dirty).subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close();
    });
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const discount = parseNonNegativeDecimal(this.form.controls.discount.value);
    if (discount === null) return;

    this.saving.set(true);
    this.submitError.set('');

    this.api
      .setDiscount(this.data.invoice.id, { discount })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.results.success('تم تطبيق الخصم.');
          this.dialogRef.close(updated);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.submitError.set(this.results.message(err, 'تعذر تطبيق الخصم. أعد المحاولة.'));
        },
      });
  }
}
