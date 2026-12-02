import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

import { UnsavedWorkService } from './unsaved-work.service';

export interface HasUnsavedWork {
  hasUnsavedChanges?: () => boolean;
}

export const unsavedWorkGuard: CanDeactivateFn<HasUnsavedWork> = (component) => {
  const unsaved = inject(UnsavedWorkService);
  const dirty = Boolean(component?.hasUnsavedChanges?.()) || unsaved.hasUnsavedChanges();
  return unsaved.confirmIfDirty(dirty);
};
