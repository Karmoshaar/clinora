import { HttpClient, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Attachment, AttachmentUpload, UploadEvent } from './attachments.models';

export abstract class AttachmentsApi {
  abstract list(patientId: number): Observable<Attachment[]>;
  abstract upload(patientId: number, upload: AttachmentUpload): Observable<UploadEvent>;
  /** The file itself, through the protected route: a plain link would carry no token. */
  abstract file(attachmentId: number): Observable<Blob>;
  abstract remove(attachmentId: number): Observable<void>;
}

@Injectable()
export class HttpAttachmentsApi extends AttachmentsApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  list(patientId: number): Observable<Attachment[]> {
    return this.http.get<Attachment[]>(`${this.url}/patients/${patientId}/attachments`);
  }

  upload(patientId: number, { file, title, visitId }: AttachmentUpload): Observable<UploadEvent> {
    const body = new FormData();
    body.append('file', file);
    body.append('title', title);
    if (visitId !== null) body.append('visitId', String(visitId));
    return this.http
      .post<Attachment>(`${this.url}/patients/${patientId}/attachments`, body, {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        map((event): UploadEvent | null => {
          if (event.type === HttpEventType.UploadProgress) {
            return { progress: Math.round((100 * event.loaded) / (event.total ?? file.size)) };
          }
          return event.type === HttpEventType.Response ? { saved: event.body! } : null;
        }),
        filter((event) => event !== null),
      );
  }

  file(attachmentId: number): Observable<Blob> {
    return this.http.get(`${this.url}/attachments/${attachmentId}/file`, { responseType: 'blob' });
  }

  remove(attachmentId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/attachments/${attachmentId}`);
  }
}
