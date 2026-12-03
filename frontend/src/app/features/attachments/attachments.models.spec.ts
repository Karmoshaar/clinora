import { MAX_FILE_BYTES, fileProblem } from './attachments.models';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]);

describe('fileProblem', () => {
  it('accepts a real PNG', async () => {
    expect(await fileProblem(new File([PNG], 'xray.png'))).toBe('');
  });

  it('rejects an executable renamed to an image', async () => {
    expect(await fileProblem(new File(['MZ program'], 'xray.png'))).toContain('محتوى الملف');
  });

  it('rejects a file over 10 MB', async () => {
    const big = new File([PNG, new Uint8Array(MAX_FILE_BYTES)], 'xray.png');
    expect(await fileProblem(big)).toContain('10 MB');
  });
});
