import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { HttpPatientsApi } from './patients-api';
import { PatientUpsertRequest } from './patients.models';

const URL = `${environment.apiUrl}/patients`;
const SERVER = { patientId: 7, fullName: 'سامر', phone: '0944000111', dateOfBirth: '1992-04-18' };
const REQUEST: PatientUpsertRequest = {
  fullName: 'سامر',
  phone: '0944000111',
  birthDate: '1992-04-18',
  gender: 'M',
  conditions: [1],
};

function setup() {
  TestBed.configureTestingModule({
    providers: [HttpPatientsApi, provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    api: TestBed.inject(HttpPatientsApi),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('HttpPatientsApi', () => {
  it("translates the server's paging and field names", () => {
    const { api, http } = setup();
    let result: unknown;
    api.list({ q: 'سامر', page: 2, size: 1000 }).subscribe((page) => (result = page));

    const request = http.expectOne((r) => r.url === URL);
    expect(request.request.params.get('pageNumber')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('100');
    expect(request.request.params.get('search')).toBe('سامر');
    request.flush({ items: [SERVER], totalCount: 11 });

    expect(result).toMatchObject({ total: 11, items: [{ id: 7, birthDate: '1992-04-18' }] });
  });

  it('reads one patient with every field', () => {
    const { api, http } = setup();
    let patient: unknown;
    api.get(7).subscribe((p) => (patient = p));
    http.expectOne(`${URL}/7`).flush({ ...SERVER, address: 'دمشق' });
    expect(patient).toMatchObject({ id: 7, address: 'دمشق' });
  });

  it('saves the conditions on their own route', () => {
    const { api, http } = setup();
    let saved: unknown;
    api.update(7, REQUEST).subscribe((p) => (saved = p));

    const first = http.expectOne(`${URL}/7`);
    expect(first.request.body).toMatchObject({ dateOfBirth: '1992-04-18' });
    expect(first.request.body).not.toHaveProperty('conditions');
    first.flush(SERVER);
    const second = http.expectOne(`${URL}/7/conditions`);
    expect(second.request.body).toEqual({ conditionIds: [1] });
    second.flush(null);

    expect(saved).toMatchObject({ id: 7, conditions: [1] });
  });

  it('says so when the conditions are lost, and does not create the patient twice', () => {
    const { api, http } = setup();
    let detail = '';
    api.create(REQUEST).subscribe({ error: (e) => (detail = e.error.detail) });
    http.expectOne(URL).flush(SERVER);
    http.expectOne(`${URL}/7/conditions`).flush(null, { status: 500, statusText: 'Error' });
    expect(detail).toContain('لم تُحفظ الحالات الطبية');

    api.create(REQUEST).subscribe();
    expect(http.expectOne(`${URL}/7`).request.method).toBe('PUT');
  });
});
