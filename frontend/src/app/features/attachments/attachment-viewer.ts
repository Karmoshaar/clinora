import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { ResultHandler } from '@core/http';
import { AttachmentsApi } from './attachments-api';
import { Attachment } from './attachments.models';

const MIN_ZOOM = 100;
const MAX_ZOOM = 400;
const STEP = 50;

/** Shows an X-ray with zoom, or offers a PDF to open. Both can be saved. */
@Component({
  selector: 'app-attachment-viewer',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatProgressBarModule],
  templateUrl: './attachment-viewer.html',
  styleUrl: './attachment-viewer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentViewer {
  private readonly api = inject(AttachmentsApi);
  private readonly results = inject(ResultHandler);
  private readonly destroyRef = inject(DestroyRef);
  readonly attachment = inject<Attachment>(MAT_DIALOG_DATA);

  readonly isImage = this.attachment.contentType.startsWith('image/');
  readonly fileName = `${this.attachment.title}.${this.attachment.contentType.split('/')[1]}`;
  readonly url = signal('');
  readonly error = signal('');
  readonly zoom = signal(MIN_ZOOM);
  readonly min = MIN_ZOOM;
  readonly max = MAX_ZOOM;

  constructor() {
    this.destroyRef.onDestroy(() => URL.revokeObjectURL(this.url()));
    this.load();
  }

  load(): void {
    this.error.set('');
    this.api
      .file(this.attachment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => this.url.set(URL.createObjectURL(blob)),
        error: (err: unknown) =>
          this.error.set(this.results.message(err, 'تعذر فتح الملف. تحقق من الاتصال.')),
      });
  }

  zoomBy(direction: 1 | -1): void {
    this.zoom.update((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z + direction * STEP)));
  }
}
