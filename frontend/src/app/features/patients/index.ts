// Public API of the patients feature. Other features import ONLY from '@features/patients'.
export { HttpPatientsApi, PatientsApi } from './patients-api';
export { MockPatientsApi } from './mock-patients-api';
export type {
  Gender,
  Patient,
  PatientsPage,
  PatientsQuery,
  PatientUpsertRequest,
} from './patients.models';
export { calculateAgeYears, formatAge, initials } from './patients.format';
