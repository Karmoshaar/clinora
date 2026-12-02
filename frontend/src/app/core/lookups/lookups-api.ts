import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { MedicalCondition } from './lookups.models';

export abstract class LookupsApi {
  abstract medicalConditions(): Observable<MedicalCondition[]>;
}

@Injectable()
export class HttpLookupsApi extends LookupsApi {
  private readonly http = inject(HttpClient);

  medicalConditions(): Observable<MedicalCondition[]> {
    return this.http.get<MedicalCondition[]>(`${environment.apiUrl}/medical-conditions`);
  }
}
