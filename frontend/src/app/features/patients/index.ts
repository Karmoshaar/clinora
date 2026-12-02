// Public API of the patients feature. Other features import ONLY from '@features/patients'.
export { HttpPatientsApi, PatientsApi } from './patients-api';
export { MockPatientsApi } from './mock-patients-api';
export type {
  ConditionType,
  Gender,
  MedicalCondition,
  Patient,
  PatientsPage,
  PatientsQuery,
  PatientUpsertRequest,
} from './patients.models';
