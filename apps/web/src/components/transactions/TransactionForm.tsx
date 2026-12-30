'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/useIdempotency';
import { createDeposit, createTransfer, createWithdrawal, type AccountSummary, type GoalSummary } from '@/lib/transactions';
import { AccountSelect } from './AccountSelect';
import { AmountInput } from './AmountInput';
import { GoalSelect } from './GoalSelect';

type Mode = 'deposit' | 'withdrawal' | 'transfer';
interface Props {
  accounts: AccountSummary[];
  goals: GoalSummary[];
  initialMode?: Mode;
  initialAccountId?: string;
  initialFromAccountId?: string;
  initialGoalId?: string;
}
const errorMessages: Record<string, string> = {
  INSUFFICIENT_FUNDS: 'Not enough balance in that account.',
  INSUFFICIENT_GOAL_ALLOCATION: 'That goal has less allocated than the amount being withdrawn.',
  CURRENCY_MISMATCH: 'The account and goal currencies must match.',
  AMOUNT_NOT_POSITIVE: 'Amount must be greater than zero.', SAME_ACCOUNT: 'Choose different source and destination accounts.',
  ACCOUNT_ARCHIVED: 'That account is archived.', ACCOUNT_NOT_FOUND: 'Account not found.', GOAL_NOT_FOUND: 'Goal not found.',
};

export function TransactionForm({ accounts, goals, initialMode = 'deposit', initialAccountId, initialFromAccountId, initialGoalId }: Props) {
  const router = useRouter();
  const idempotency = useIdempotencyKey();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [accountId, setAccountId] = useState(initialAccountId ?? '');
  const [fromAccountId, setFromAccountId] = useState(initialFromAccountId ?? '');
  const [toAccountId, setToAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [goalId, setGoalId] = useState(initialGoalId ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const account = useMemo(() => accounts.find((item) => item.id === accountId), [accounts, accountId]);
  const fromAccount = useMemo(() => accounts.find((item) => item.id === fromAccountId), [accounts, fromAccountId]);
  const toAccount = useMemo(() => accounts.find((item) => item.id === toAccountId), [accounts, toAccountId]);
  const currency = mode === 'transfer' ? fromAccount?.currencyCode ?? 'USD' : account?.currencyCode ?? 'USD';
  const mismatch = Boolean(mode === 'transfer' && fromAccount && toAccount && fromAccount.currencyCode !== toAccount.currencyCode);
  const canSubmit = !busy && Number(amount) > 0 && (mode === 'transfer'
    ? Boolean(fromAccountId && toAccountId && fromAccountId !== toAccountId && !mismatch)
    : Boolean(accountId));

  useEffect(() => {
    if (!account || !goalId) return;
    const selectedGoal = goals.find((item) => item.id === goalId);
    if (selectedGoal && selectedGoal.currencyCode !== account.currencyCode) setGoalId('');
  }, [account, goalId, goals]);

  function changeMode(next: Mode) {
    if (next === mode) return;
    setMode(next); setAmount(''); setDescription(''); setGoalId(''); setError(null); setSuccess(false); idempotency.rotate();
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try {
      const idempotencyKey = idempotency.get();
      const normalizedAmount = amount.endsWith('.') ? amount.slice(0, -1) : amount;
      if (mode === 'deposit') await createDeposit({ accountId, amount: normalizedAmount, description: description || undefined, goalId: goalId || undefined, idempotencyKey });
      else if (mode === 'withdrawal') await createWithdrawal({ accountId, amount: normalizedAmount, description: description || undefined, goalId: goalId || undefined, idempotencyKey });
      else await createTransfer({ fromAccountId, toAccountId, amount: normalizedAmount, description: description || undefined, idempotencyKey });
      setSuccess(true);
      window.setTimeout(() => router.push('/transactions'), 800);
    } catch (reason) {
      const code = reason instanceof ApiError ? reason.code : undefined;
      setError((code && errorMessages[code]) || (reason instanceof Error ? reason.message : 'Something went wrong.'));
      // Keep the key for network/5xx failures: the server may have committed
      // before the response was lost. Definite client errors can use a fresh key.
      if (reason instanceof ApiError && reason.status !== undefined && reason.status < 500) idempotency.rotate();
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-5">
    <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">{(['deposit', 'withdrawal', 'transfer'] as Mode[]).map((item) => <button key={item} type="button" onClick={() => changeMode(item)} className={`flex-1 rounded-md py-2 text-sm font-medium capitalize transition ${mode === item ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'}`}>{item === 'withdrawal' ? 'Withdraw' : item}</button>)}</div>
    {mode !== 'transfer' ? <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} label={mode === 'deposit' ? 'Into account' : 'From account'} /> :
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><AccountSelect accounts={accounts} value={fromAccountId} onChange={setFromAccountId} label="From" /><AccountSelect accounts={accounts} value={toAccountId} onChange={setToAccountId} label="To" excludeId={fromAccountId} error={mismatch ? 'Currencies must match' : undefined} /></div>}
    <AmountInput value={amount} onChange={setAmount} currency={currency} hint={mode === 'withdrawal' && account ? `Available: ${account.formatted}` : mode === 'transfer' && fromAccount ? `Available: ${fromAccount.formatted}` : undefined} />
    {mode !== 'transfer' && <GoalSelect goals={goals} value={goalId} onChange={setGoalId} currency={account?.currencyCode} optional hint={mode === 'deposit' ? 'Allocate this deposit to a goal in the same currency.' : 'Unallocate this amount from the goal.'} />}
    <div><label htmlFor="transaction-description" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Description <span className="font-normal text-slate-400">(optional)</span></label><input id="transaction-description" type="text" maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder={mode === 'deposit' ? 'e.g. Salary' : mode === 'withdrawal' ? 'e.g. Emergency repair' : 'e.g. Move to savings account'} className="w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100" /></div>
    {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</div>}
    {success && <div role="status" className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"><CheckCircle2 size={16} />{mode === 'deposit' ? 'Deposit recorded.' : mode === 'withdrawal' ? 'Withdrawal recorded.' : 'Transfer complete.'} Redirecting…</div>}
    <button type="submit" disabled={!canSubmit} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{busy && <Loader2 size={16} className="animate-spin" />}{mode === 'deposit' ? 'Record Deposit' : mode === 'withdrawal' ? 'Record Withdrawal' : 'Transfer'}</button>
  </form>;
}
