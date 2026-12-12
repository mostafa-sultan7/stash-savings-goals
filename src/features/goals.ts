import { addDays, diffDays, type DateKey } from '@/lib/date';

export type TxType = 'deposit' | 'withdrawal';

export interface TxLike {
  amount: number;
  type: TxType;
  date: DateKey;
}

export interface Progress {
  saved: number;
  remaining: number;
  /** 0..1 (clamped) */
  fraction: number;
  reached: boolean;
}

export function savedAmount(txs: readonly TxLike[]): number {
  return txs.reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0);
}

export function progress(target: number, txs: readonly TxLike[]): Progress {
  const saved = savedAmount(txs);
  const remaining = Math.max(0, target - saved);
  const fraction = target > 0 ? Math.max(0, Math.min(1, saved / target)) : 0;
  return { saved, remaining, fraction, reached: target > 0 && saved >= target };
}

export interface RequiredSaving {
  daysLeft: number;
  perDay: number;
  perWeek: number;
  perMonth: number;
  overdue: boolean;
}

/**
 * How much must be saved per day / week / month to reach the remaining amount
 * by the target date (inclusive of today). Amounts are rounded up so that
 * following the plan always reaches the goal.
 */
export function requiredSaving(remaining: number, today: DateKey, targetDate: DateKey | null): RequiredSaving | null {
  if (!targetDate) return null;
  const daysLeft = diffDays(today, targetDate) + 1;
  if (remaining <= 0) return { daysLeft: Math.max(0, daysLeft), perDay: 0, perWeek: 0, perMonth: 0, overdue: false };
  if (daysLeft <= 0) return { daysLeft: 0, perDay: remaining, perWeek: remaining, perMonth: remaining, overdue: true };
  const weeks = Math.max(1, Math.ceil(daysLeft / 7));
  const months = Math.max(1, Math.ceil(daysLeft / 30.4375));
  return {
    daysLeft,
    perDay: Math.ceil(remaining / daysLeft),
    perWeek: Math.ceil(remaining / weeks),
    perMonth: Math.ceil(remaining / months),
    overdue: false,
  };
}

/**
 * Average net saving per day over the recent window. The window starts at the
 * later of (today - windowDays) and the first transaction, so a brand-new goal
 * isn't penalised for days before it existed.
 */
export function recentDailyRate(txs: readonly TxLike[], today: DateKey, windowDays = 90): number {
  if (!txs.length) return 0;
  const first = txs.reduce((m, t) => (t.date < m ? t.date : m), txs[0]!.date);
  const windowStart = addDays(today, -(windowDays - 1));
  const start = first > windowStart ? first : windowStart;
  const net = savedAmount(txs.filter((t) => t.date >= start && t.date <= today));
  const days = Math.max(1, diffDays(start, today) + 1);
  return net / days;
}

/** Estimated completion date at the recent saving rate, or null if the rate isn't positive. */
export function estimateCompletion(remaining: number, txs: readonly TxLike[], today: DateKey, windowDays = 90): DateKey | null {
  if (remaining <= 0) return today;
  const rate = recentDailyRate(txs, today, windowDays);
  if (rate <= 0) return null;
  const days = Math.ceil(remaining / rate);
  if (days > 365 * 100) return null;
  return addDays(today, days);
}

export const MILESTONES = [0.25, 0.5, 0.75, 1] as const;

/** Milestones crossed when progress moves from `before` to `after` (fractions). */
export function crossedMilestones(before: number, after: number): number[] {
  return MILESTONES.filter((m) => before < m && after >= m);
}

/** Validates a withdrawal: you can't take out more than is saved. */
export function validateWithdrawal(amount: number, saved: number): string | null {
  if (amount > saved) return 'You can’t withdraw more than the amount saved.';
  return null;
}

export function motivationBand(fraction: number): 'start' | 'early' | 'half' | 'close' | 'done' {
  if (fraction >= 1) return 'done';
  if (fraction >= 0.75) return 'close';
  if (fraction >= 0.4) return 'half';
  if (fraction > 0) return 'early';
  return 'start';
}
