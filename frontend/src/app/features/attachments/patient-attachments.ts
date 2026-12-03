import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';

import { AuthService } from '@core/auth';
import { ResultHandler } from '@core/http';
import { ConfirmDialog, ConfirmDialogData } from '@core/unsaved-work';
import { AttachmentViewer } from './attachment-viewer';
import { AttachmentsApi } from './attachments-api';
import { Attachment, VisitOption, fileProblem, formatSize } from './attachments.models';

/** X-rays and reports of one patient: pick, check, upload, view. */
@Component({
  selector: 'app-patient-attachments',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './patient-attachments.html',
  styleUrl: './patient-attachments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientAttachments implements OnInit {
  private readonly api = inject(AttachmentsApi);
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultHandler);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly patientId = input.required<number>();
  readonly visits = input<readonly VisitOption[]>([]);

  readonly canUpload = this.auth.can('attachments.upload');
  readonly canDelete = this.auth.can('attachments.delete');
  readonly formatSize = formatSize;

  readonly items = signal<Attachment[] | null>(null);
  readonly error = signal('');
  readonly file = signal<File | null>(null);
  readonly fileError = signal('');
  readonly progress = signal<number | null>(null);
  readonly removing = signal<number | null>(null);

  readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    visitId: [null as number | null],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.api
      .list(this.patientId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.items.set(items),
        error: (err: unknown) =>
          this.error.set(this.results.message(err, 'تعذر تحميل المرفقات. تحقق من الاتصال.')),
      });
  }

  async pick(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // the same file can be picked again after a cancel
    if (!file) return;
    const problem = await fileProblem(file);
    this.fileError.set(problem);
    this.file.set(problem ? null : file);
    this.form.reset({ title: file.name.replace(/\.[^.]+$/, '').slice(0, 150), visitId: null });
  }

  cancel(): void {
    this.file.set(null);
    this.fileError.set('');
  }

  upload(): void {
    const file = this.file();
    if (!file || this.progress() !== null) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { title, visitId } = this.form.getRawValue();
    this.progress.set(0);
    this.fileError.set('');
    this.api.upload(this.patientId(), { file, title: title.trim(), visitId }).subscribe({
      next: (event) => {
        if ('progress' in event) {
          this.progress.set(event.progress);
          return;
        }
        this.items.update((items) => [event.saved, ...(items ?? [])]);
        this.progress.set(null);
        this.file.set(null);
        this.results.success('تم رفع الملف.');
      },
      error: (err: unknown) => {
        this.progress.set(null);
        this.fileError.set(this.results.message(err, 'تعذر رفع الملف. أعد المحاولة.'));
      },
    });
  }

  open(attachment: Attachment): void {
    this.dialog.open(AttachmentViewer, {
      width: '900px',
      maxWidth: '95vw',
      autoFocus: 'dialog',
      data: attachment,
    });
  }

  remove(attachment: Attachment): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        width: '400px',
        maxWidth: '92vw',
        data: {
          title: 'حذف المرفق؟',
          message: `لن يظهر «${attachment.title}» في ملف المريض بعد الحذف.`,
          confirmLabel: 'حذف',
          cancelLabel: 'إلغاء',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed || this.removing() !== null) return;
        this.removing.set(attachment.id);
        this.api.remove(attachment.id).subscribe({
          next: () => {
            this.items.update((items) => items?.filter((a) => a.id !== attachment.id) ?? null);
            this.removing.set(null);
            this.results.success('تم الحذف.');
          },
          error: (err: unknown) => {
            this.removing.set(null);
            this.results.error(err, 'تعذر حذف المرفق. أعد المحاولة.');
          },
        });
      });
  }

  visitLabel(id: number | null): string {
    return this.visits().find((v) => v.id === id)?.diagnosis ?? '';
  }
}
