import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { MockPatientsApi } from './mock-patients-api';

describe('MockPatientsApi', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('paginates the sample patients', async () => {
    const api = new MockPatientsApi();

    const page1Promise = firstValueFrom(api.list({ page: 1, size: 10 }));
    vi.advanceTimersByTime(400);
    const page1 = await page1Promise;

    expect(page1.total).toBe(25);
    expect(page1.items).toHaveLength(10);

    const page3Promise = firstValueFrom(api.list({ page: 3, size: 10 }));
    vi.advanceTimersByTime(400);
    const page3 = await page3Promise;

    expect(page3.items).toHaveLength(5);
    expect(page3.items[0].id).not.toBe(page1.items[0].id);
  });

  it('searches by name, phone, and national id', async () => {
    const api = new MockPatientsApi();

    const byName = firstValueFrom(api.list({ q: 'سامر', page: 1, size: 10 }));
    vi.advanceTimersByTime(400);
    expect((await byName).items.some((p) => p.fullName.includes('سامر'))).toBe(true);

    const byPhone = firstValueFrom(api.list({ q: '0944000111', page: 1, size: 10 }));
    vi.advanceTimersByTime(400);
    expect((await byPhone).items).toHaveLength(1);

    const byNationalId = firstValueFrom(api.list({ q: '01010100002', page: 1, size: 10 }));
    vi.advanceTimersByTime(400);
    expect((await byNationalId).items[0].fullName).toBe('نور الهدى الشامي');
  });

  it('creates a patient and rejects duplicate nationalId with 409', async () => {
    const api = new MockPatientsApi();

    const createPromise = firstValueFrom(
      api.create({
        fullName: 'مريض جديد',
        phone: '0911223344',
        birthDate: '1995-05-05',
        gender: 'M',
        nationalId: '99999999901',
        address: 'دمشق',
        conditions: [1],
      }),
    );
    vi.advanceTimersByTime(400);
    const created = await createPromise;
    expect(created.id).toBeGreaterThan(25);

    const dupPromise = firstValueFrom(
      api.create({
        fullName: 'مريض مكرر',
        phone: '0911223345',
        birthDate: '1996-05-05',
        gender: 'F',
        nationalId: '99999999901',
        conditions: [],
      }),
    );
    vi.advanceTimersByTime(400);
    await expect(dupPromise).rejects.toMatchObject({
      status: 409,
    } satisfies Partial<HttpErrorResponse>);
  });

  it('rejects updating a patient with another patient nationalId (409)', async () => {
    const api = new MockPatientsApi();

    const updatePromise = firstValueFrom(
      api.update(1, {
        fullName: 'سامر حداد',
        phone: '0944000111',
        birthDate: '1992-04-18',
        gender: 'M',
        nationalId: '01010100002',
        conditions: [1, 5],
      }),
    );
    vi.advanceTimersByTime(400);
    await expect(updatePromise).rejects.toMatchObject({
      status: 409,
    } satisfies Partial<HttpErrorResponse>);
  });
});
