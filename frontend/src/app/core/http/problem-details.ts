import { HttpErrorResponse } from '@angular/common/http';

export interface ProblemDetails {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

const GENERIC_ERROR = 'تعذر إكمال الطلب. أعد المحاولة بعد قليل.';

/**
 * Extracts the server's ProblemDetails message (detail -> title) for 4xx responses.
 * Falls back to a generic message only when there is no usable server response (network/5xx).
 */
export function extractErrorMessage(error: unknown, fallback = GENERIC_ERROR): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (error.status === 0 || error.status >= 500) {
    return fallback;
  }
  const body = error.error as ProblemDetails | string | null | undefined;
  if (body && typeof body === 'object') {
    const detail = body.detail?.trim();
    if (detail) return detail;
    const title = body.title?.trim();
    if (title) return title;
  }
  return fallback;
}
