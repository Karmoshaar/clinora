import { Injectable, inject } from '@angular/core';

import { Toast } from '@shared/ui/toast';
import { extractErrorMessage } from './problem-details';

/** Central notification handler: shows server ProblemDetails messages and falls back only on network/5xx. */
@Injectable({ providedIn: 'root' })
export class ResultHandler {
  private readonly toast = inject(Toast);

  success(message: string): void {
    this.toast.show(message);
  }

  error(err: unknown, fallback?: string): string {
    const text = extractErrorMessage(err, fallback);
    this.toast.show(text);
    return text;
  }

  message(err: unknown, fallback?: string): string {
    return extractErrorMessage(err, fallback);
  }
}
