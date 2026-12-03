import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, concat, map, of, throwError, timer } from 'rxjs';

import { AuthService } from '@core/auth';
import { todayIso } from '@features/appointments';
import { AttachmentsApi } from './attachments-api';
import { Attachment, AttachmentUpload, UploadEvent } from './attachments.models';

const DELAY_MS = 300;

/** Keeps the files picked in this tab, until the page reloads. */
@Injectable()
export class MockAttachmentsApi extends AttachmentsApi {
  private readonly auth = inject(AuthService);
  private items: (Attachment & { patientId: number; file: Blob })[] = [];
  private nextId = 1;

  list(patientId: number): Observable<Attachment[]> {
    return timer(DELAY_MS).pipe(
      map(() => this.items.filter((a) => a.patientId === patientId).reverse()),
    );
  }

  upload(patientId: number, { file, title, visitId }: AttachmentUpload): Observable<UploadEvent> {
    const step = (progress: number) => timer(DELAY_MS).pipe(map(() => ({ progress })));
    const save = timer(DELAY_MS).pipe(
      map(() => {
        const saved = {
          id: this.nextId++,
          title,
          contentType: file.type,
          sizeBytes: file.size,
          uploadedBy: this.auth.fullName() ?? '',
          uploadedAt: todayIso(),
          visitId,
          patientId,
          file,
        };
        this.items = [...this.items, saved];
        return { saved };
      }),
    );
    return concat(step(40), step(80), save);
  }

  file(attachmentId: number): Observable<Blob> {
    const found = this.items.find((a) => a.id === attachmentId);
    return found
      ? of(found.file)
      : throwError(
          () => new HttpErrorResponse({ status: 404, error: { detail: 'الملف غير موجود.' } }),
        );
  }

  remove(attachmentId: number): Observable<void> {
    return timer(DELAY_MS).pipe(
      map(() => {
        this.items = this.items.filter((a) => a.id !== attachmentId);
      }),
    );
  }
}
