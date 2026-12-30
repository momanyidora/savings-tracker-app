import { apiFetch } from './api';

export interface AccountSummary { id: string; name: string; currencyCode: string; accountType: string; balanceMinor: string; formatted: string; status: string }
export interface GoalSummary { id: string; name: string; currencyCode: string; targetAmountMinor: string; allocatedMinor: string; progressPct: number; status: string }
export interface TransactionEntry { accountId: string; accountName: string; amountMinor: string; currencyCode: string; formatted: string }
export interface Transaction {
  id: string; type: 'deposit' | 'withdrawal' | 'transfer' | 'adjustment' | 'reversal';
  status: 'posted' | 'reversed'; description: string | null; occurredAt: string;
  reversesTransactionId: string | null; reversedByTransactionId: string | null; entries: TransactionEntry[];
}

export async function listAccounts() {
  return (await apiFetch<{ accounts: AccountSummary[] }>('/analytics/accounts')).accounts;
}
export async function listGoals() {
  return (await apiFetch<{ goals: GoalSummary[] }>('/analytics/goals')).goals;
}
export interface ListTransactionsParams { accountId?: string; goalId?: string; type?: string; from?: string; to?: string; page?: number; pageSize?: number }
export async function listTransactions(params: ListTransactionsParams = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') query.set(key, String(value)); });
  const encoded = query.toString();
  const suffix = encoded ? `?${encoded}` : '';
  return (await apiFetch<{ transactions: Transaction[] }>(`/transactions${suffix}`)).transactions;
}

interface MutationResult { transaction: Transaction; replayed?: boolean }
export function createDeposit(input: { accountId: string; amount: string; description?: string; goalId?: string; idempotencyKey: string }) {
  return apiFetch<MutationResult>('/transactions/deposits', { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({ accountId: input.accountId, amount: input.amount, description: input.description, goalId: input.goalId }) });
}
export function createWithdrawal(input: { accountId: string; amount: string; description?: string; goalId?: string; idempotencyKey: string }) {
  return apiFetch<MutationResult>('/transactions/withdrawals', { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({ accountId: input.accountId, amount: input.amount, description: input.description, goalId: input.goalId }) });
}
export function createTransfer(input: { fromAccountId: string; toAccountId: string; amount: string; description?: string; idempotencyKey: string }) {
  return apiFetch<MutationResult>('/transactions/transfers', { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({ fromAccountId: input.fromAccountId, toAccountId: input.toAccountId, amount: input.amount, description: input.description }) });
}
export function reverseTransaction(input: { transactionId: string; idempotencyKey: string }) {
  return apiFetch<MutationResult>(`/transactions/${input.transactionId}/reverse`, { method: 'POST', headers: { 'Idempotency-Key': input.idempotencyKey }, body: JSON.stringify({}) });
}
