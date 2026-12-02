import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom, of } from 'rxjs';

import { UnsavedWorkService } from './unsaved-work.service';

describe('UnsavedWorkService', () => {
  it('allows leaving immediately when not dirty without opening a dialog', async () => {
    const open = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: MatDialog, useValue: { open } }],
    });
    const service = TestBed.inject(UnsavedWorkService);

    const allowed = await firstValueFrom(service.confirmIfDirty(false));
    expect(allowed).toBe(true);
    expect(open).not.toHaveBeenCalled();
  });

  it('prompts via ConfirmDialog when dirty and returns user choice', async () => {
    const open = vi.fn().mockReturnValue({ afterClosed: () => of(true) });
    TestBed.configureTestingModule({
      providers: [{ provide: MatDialog, useValue: { open } }],
    });
    const service = TestBed.inject(UnsavedWorkService);

    const allowed = await firstValueFrom(service.confirmIfDirty(true));
    expect(open).toHaveBeenCalledTimes(1);
    expect(allowed).toBe(true);
  });

  it('tracks registered dirty checks and unregisters cleanly', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: MatDialog, useValue: { open: vi.fn() } }],
    });
    const service = TestBed.inject(UnsavedWorkService);

    let dirty = true;
    const unregister = service.register(() => dirty);
    expect(service.hasUnsavedChanges()).toBe(true);

    dirty = false;
    expect(service.hasUnsavedChanges()).toBe(false);

    dirty = true;
    unregister();
    expect(service.hasUnsavedChanges()).toBe(false);
  });
});
