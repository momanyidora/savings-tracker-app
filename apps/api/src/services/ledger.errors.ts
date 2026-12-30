export class LedgerError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
    this.name = 'LedgerError';
  }
}

export const Errors = {
  accountNotFound: () => new LedgerError('ACCOUNT_NOT_FOUND', 'Account not found', 404),
  goalNotFound: () => new LedgerError('GOAL_NOT_FOUND', 'Goal not found', 404),
  txnNotFound: () => new LedgerError('TXN_NOT_FOUND', 'Transaction not found', 404),
  currencyMismatch: (a: string, b: string) => new LedgerError('CURRENCY_MISMATCH', `Currency mismatch: ${a} vs ${b}`),
  insufficientFunds: () => new LedgerError('INSUFFICIENT_FUNDS', 'Insufficient account balance', 422),
  insufficientGoalAllocation: () => new LedgerError('INSUFFICIENT_GOAL_ALLOCATION', 'Cannot unallocate more than allocated', 422),
  alreadyReversed: () => new LedgerError('ALREADY_REVERSED', 'Transaction already reversed', 409),
  cannotReverseReversal: () => new LedgerError('CANNOT_REVERSE_REVERSAL', 'Cannot reverse a reversal', 422),
  duplicateIdempotency: () => new LedgerError('IDEMPOTENCY_REPLAY', 'Duplicate request (idempotency key)', 200),
  amountNotPositive: () => new LedgerError('AMOUNT_NOT_POSITIVE', 'Amount must be > 0'),
  invalidAllocation: () => new LedgerError('INVALID_ALLOCATION', 'Allocation must reference a deposit transaction'),
};
