// Local development. useMock=true runs every screen on in-browser sample data.
// Set it to false and point apiUrl at the ASP.NET Core API (Swagger URL minus /swagger) to use the backend.
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5083/api',
  useMock: true,
  linkAuthAndPatients: false,
};
