import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { HttpLookupsApi, LookupsApi } from './lookups-api';
import { DoctorOption, MedicalCondition } from './lookups.models';
import { MockLookupsApi } from './mock-lookups-api';

/**
 * For linked mode: conditions must be the server's, or their numbers would not match the saved
 * patients. Doctors stay sample, because the sample appointments refer to them.
 */
@Injectable()
export class LinkedLookupsApi extends LookupsApi {
  private readonly server = inject(HttpLookupsApi);
  private readonly sample = inject(MockLookupsApi);

  medicalConditions(): Observable<MedicalCondition[]> {
    return this.server.medicalConditions();
  }

  doctors(): Observable<DoctorOption[]> {
    return this.sample.doctors();
  }
}
