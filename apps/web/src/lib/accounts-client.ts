import { apiFetch } from './api';
export interface Account { id: string; name: string; currencyCode: string; accountType: string; status: 'active' | 'archived'; balanceMinor: string; formatted: string; createdAt?: string; }
export interface AccountEntry { transactionId: string; type: string; status: string; description: string | null; occurredAt: string; amountMinor: string; formatted: string; }
export async function listAccountsFull() { return (await apiFetch<{ accounts: Account[] }>('/accounts')).accounts; }
export function getAccountDetail(id: string) { return apiFetch<{ account: Account; balanceMinor: string; formatted: string; entries: AccountEntry[] }>(`/accounts/${id}`); }
export function createAccountApi(input: { name: string; currencyCode: string; accountType: string; openingBalance: string }) { return apiFetch<{ account: Account }>('/accounts', { method: 'POST', body: JSON.stringify(input) }); }
export function updateAccountApi(id: string, input: { name?: string; accountType?: string; status?: string }) { return apiFetch<{ account: Account }>(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(input) }); }
export function deleteAccountApi(id: string) { return apiFetch<{ ok: boolean }>(`/accounts/${id}`, { method: 'DELETE' }); }
