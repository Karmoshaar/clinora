// Public API of core/auth. Other code imports ONLY from '@core/auth'.
export { AuthApi, HttpAuthApi } from './auth-api';
export { DEMO_ACCOUNTS, MockAuthApi } from './mock-auth-api';
export type { DemoAccount } from './mock-auth-api';
export { authGuard, roleGuard } from './auth.guards';
export { AuthService } from './auth.service';
export { ROLE_LABELS } from './auth.models';
export type { LoginRequest, LoginResponse, Role, Session } from './auth.models';
export { errorInterceptor } from './error.interceptor';
export { jwtInterceptor } from './jwt.interceptor';
