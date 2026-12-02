import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map, of } from 'rxjs';

import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

/** Tracks dirty forms/screens and prompts before discarding unsaved changes. */
@Injectable({ providedIn: 'root' })
export class UnsavedWorkService {
  private readonly dialog = inject(MatDialog);
  private readonly checks = new Set<() => boolean>();

  register(isDirty: () => boolean): () => void {
    this.checks.add(isDirty);
    return () => this.checks.delete(isDirty);
  }

  hasUnsavedChanges(): boolean {
    for (const check of this.checks) {
      if (check()) return true;
    }
    return false;
  }

  confirmIfDirty(
    isDirty: boolean,
    message = 'لديك تغييرات غير محفوظة. هل تريد المغادرة دون حفظ؟',
  ): Observable<boolean> {
    if (!isDirty) {
      return of(true);
    }
    return this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        width: '400px',
        maxWidth: '92vw',
        data: { message },
      })
      .afterClosed()
      .pipe(map((confirmed) => Boolean(confirmed)));
  }
}
