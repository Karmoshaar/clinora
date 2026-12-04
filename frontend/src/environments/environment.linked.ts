// `npm run start:linked`: sign-in, patients and medical conditions come from the real API on 5083.
// Everything else is still sample data, because the backend does not serve it yet.
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5083/api',
  useMock: true,
  linkAuthAndPatients: true,
};
