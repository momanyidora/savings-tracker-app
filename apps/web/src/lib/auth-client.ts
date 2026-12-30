import { apiFetch } from './api';

export interface AuthUser { id: string; email: string; displayCurrency: string; emailVerifiedAt: string | null; createdAt: string }
export function authRegister(input: { email: string; password: string; displayCurrency?: string }) {
  return apiFetch<{ user: AuthUser }>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
}
export function authLogin(input: { email: string; password: string }) {
  return apiFetch<{ user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
}
export async function authLogout() { await apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST', body: JSON.stringify({}) }); }
export function authMe() { return apiFetch<{ user: AuthUser }>('/auth/me'); }
export function authChangePassword(input: { currentPassword: string; newPassword: string }) {
  return apiFetch<{ ok: boolean; message: string }>('/auth/change-password', { method: 'POST', body: JSON.stringify(input) });
}
export function authUpdatePreferences(input: { displayCurrency: string }) {
  return apiFetch<{ user: AuthUser }>('/auth/preferences', { method: 'PATCH', body: JSON.stringify(input) });
}
export function authForgotPassword(email: string) {
  return apiFetch<{ ok: boolean; message: string }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
}
export function authResetPassword(input: { token: string; newPassword: string }) {
  return apiFetch<{ ok: boolean; message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify(input) });
}
export function authResendVerification() {
  return apiFetch<{ ok: boolean; message: string }>('/auth/resend-verification', { method: 'POST', body: JSON.stringify({}) });
}
