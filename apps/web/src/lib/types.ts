export interface Overview {
  displayCurrency: string; totalSavingsMinor: string; totalSavingsFormatted: string;
  accountsExcludedByCurrency: number; conversionPending: boolean;
  convertedAccountCount: number;
  conversionNotes: { accountId: string; fromCurrency: string; rate: string; fetchedAt: string }[];
  monthDepositsMinor: string; monthWithdrawalsMinor: string; monthNetMinor: string;
  monthDepositsFormatted: string; monthWithdrawalsFormatted: string;
  activeGoals: number; completedGoals: number; totalGoals: number;
  overallGoalProgressPct: number; transactionCount: number;
}
export interface TrendPoint {
  month: string; label: string; depositsMinor: string; withdrawalsMinor: string;
  netMinor: string; cumulativeMinor: string;
}
export interface Consistency {
  monthsTracked: number; monthsWithDeposit: number; consistencyPct: number;
  bestMonth: { month: string; depositsMinor: string } | null;
  currentStreakMonths: number; longestStreakMonths: number;
}
export interface GoalPerf {
  id: string; name: string; currencyCode: string; targetAmountMinor: string;
  allocatedMinor: string; progressPct: number; status: string; targetDate: string | null;
  monthlyPaceNeededMinor: string | null;
}
export interface AccountRow {
  id: string; name: string; currencyCode: string; accountType: string;
  balanceMinor: string; formatted: string; status: string;
}
export interface ActivityItem {
  id: string; type: string; status: string; description: string | null; occurredAt: string;
  entries: { accountId: string; accountName: string; amountMinor: string; currencyCode: string; formatted: string }[];
}
