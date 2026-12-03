export interface Attachment {
  id: number;
  title: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  /** yyyy-MM-dd */
  uploadedAt: string;
  visitId: number | null;
}

/** A visit the file may be linked to. */
export interface VisitOption {
  id: number;
  date: string;
  diagnosis: string;
}

export interface AttachmentUpload {
  file: File;
  title: string;
  visitId: number | null;
}

/** Percent while sending, then the saved attachment. */
export type UploadEvent = { progress: number } | { saved: Attachment };

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const SIGNATURES: readonly (readonly number[])[] = [
  [0xff, 0xd8, 0xff], // JPEG
  [0x89, 0x50, 0x4e, 0x47], // PNG
  [0x25, 0x50, 0x44, 0x46], // PDF
];

/**
 * Says why a file cannot be uploaded, or '' when it can. Reads the first bytes, because an
 * extension can lie. The server checks again and has the last word.
 */
export async function fileProblem(file: File): Promise<string> {
  if (file.size === 0) return 'الملف فارغ. اختر ملفاً آخر.';
  if (file.size > MAX_FILE_BYTES) return 'حجم الملف أكبر من 10 MB. اختر ملفاً أصغر.';
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const known = SIGNATURES.some((signature) => signature.every((byte, i) => head[i] === byte));
  return known ? '' : 'محتوى الملف ليس صورة JPG أو PNG ولا ملف PDF.';
}

export function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
