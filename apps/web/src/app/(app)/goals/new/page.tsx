'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { createGoalApi } from '@/lib/goals-client';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'KES', 'UGX', 'TZS', 'ZAR', 'NGN', 'INR', 'JPY'];
const CATEGORIES = [
  { value: '', label: 'None' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'travel', label: 'Travel' },
  { value: 'vehicle', label: 'Vehicle' },
  { value: 'home', label: 'Home' },
  { value: 'education', label: 'Education' },
  { value: 'gadget', label: 'Gadget' },
  { value: 'other', label: 'Other' },
];

export default function NewGoalPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('medium');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSubmit = name.trim().length > 0 && Number(targetAmount) > 0 && !submitting;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await createGoalApi({
        name: name.trim(),
        description: description.trim() || undefined,
        targetAmount,
        currencyCode,
        targetDate: targetDate || undefined,
        category: category || undefined,
        priority,
      });
      router.push(`/goals/${result.goal.id}`);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not create goal.';
      setError(humanize(message));
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg p-6">
      <Link href="/goals" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100">
        <ArrowLeft size={16} /> Back to goals
      </Link>
      <h1 className="mb-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">New Goal</h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Set a target amount and optional deadline.</p>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div>
          <label htmlFor="goal-name" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Goal name</label>
          <input id="goal-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Emergency Fund, Vacation, New Laptop" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="goal-description" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Description <span className="font-normal text-slate-400">(optional)</span></label>
          <textarea id="goal-description" maxLength={500} rows={2} value={description} onChange={(event) => setDescription(event.target.value)}
            placeholder="What is this goal for?" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="goal-target" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Target amount</label>
            <div className="flex items-center rounded-lg border border-slate-300">
              <span className="px-3 text-sm font-medium text-slate-500 dark:text-slate-400">{currencyCode}</span>
              <input id="goal-target" required type="text" inputMode="decimal" value={targetAmount}
                onChange={(event) => {
                  const value = event.target.value.replace(/[^0-9.]/g, '');
                  if (/^\d*\.?\d{0,2}$/.test(value)) setTargetAmount(value);
                }} placeholder="0.00" className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-lg font-medium outline-none" />
            </div>
          </div>
          <div>
            <label htmlFor="goal-currency" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Currency</label>
            <select id="goal-currency" value={currencyCode} onChange={(event) => setCurrencyCode(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
              {CURRENCIES.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="goal-date" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Target date <span className="font-normal text-slate-400">(optional)</span></label>
            <input id="goal-date" type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="goal-category" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Category</label>
            <select id="goal-category" value={category} onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
              {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">Priority</legend>
          <div className="flex gap-2">
            {['low', 'medium', 'high'].map((value) => <button key={value} type="button" aria-pressed={priority === value}
              onClick={() => setPriority(value)} className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize ${priority === value ? 'bg-blue-600 text-white' : 'border border-slate-300 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
              {value}
            </button>)}
          </div>
        </fieldset>
        {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"><AlertCircle size={14} className="mt-0.5 shrink-0" /><span>{error}</span></div>}
        <button type="submit" disabled={!canSubmit} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          {submitting && <Loader2 size={14} className="animate-spin" />} Create goal
        </button>
      </form>
    </main>
  );
}

function humanize(message: string): string {
  const messages: Record<string, string> = {
    TARGET_NOT_POSITIVE: 'Target must be greater than zero.',
    UNKNOWN_CURRENCY: 'That currency is not supported.',
  };
  return messages[message] ?? message;
}
