import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ResultHandler } from '@core/http';
import { LookupsApi } from './lookups-api';
import { MedicalConditionsStore } from './medical-conditions.store';

describe('MedicalConditionsStore', () => {
  it('loads and caches medical conditions', () => {
    const medicalConditions = vi
      .fn()
      .mockReturnValue(
        of([{ id: 1, type: 'Allergy', nameAr: 'حساسية البنسلين', nameEn: 'Penicillin' }]),
      );
    TestBed.configureTestingModule({
      providers: [
        { provide: LookupsApi, useValue: { medicalConditions } },
        { provide: ResultHandler, useValue: { error: vi.fn() } },
      ],
    });

    const store = TestBed.inject(MedicalConditionsStore);
    store.load();
    store.load();

    expect(medicalConditions).toHaveBeenCalledTimes(1);
    expect(store.loaded()).toBe(true);
    expect(store.byId().get(1)?.nameAr).toBe('حساسية البنسلين');
  });

  it('reports errors via ResultHandler instead of failing silently', () => {
    const error = vi.fn().mockReturnValue('تعذر تحميل قائمة التنبيهات الطبية.');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LookupsApi,
          useValue: {
            medicalConditions: () => throwError(() => new HttpErrorResponse({ status: 500 })),
          },
        },
        { provide: ResultHandler, useValue: { error } },
      ],
    });

    const store = TestBed.inject(MedicalConditionsStore);
    store.load();

    expect(error).toHaveBeenCalledTimes(1);
    expect(store.error()).toBe('تعذر تحميل قائمة التنبيهات الطبية.');
    expect(store.loaded()).toBe(false);
  });
});
