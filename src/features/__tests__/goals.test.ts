import {
  crossedMilestones,
  estimateCompletion,
  motivationBand,
  progress,
  recentDailyRate,
  requiredSaving,
  validateWithdrawal,
} from '../goals';

const dep = (amount: number, date: string) => ({ amount, type: 'deposit' as const, date });
const wd = (amount: number, date: string) => ({ amount, type: 'withdrawal' as const, date });

describe('progress', () => {
  it('nets deposits and withdrawals', () => {
    expect(progress(100000, [dep(30000, '2025-01-01'), dep(20000, '2025-01-15'), wd(5000, '2025-01-20')])).toEqual({
      saved: 45000,
      remaining: 55000,
      fraction: 0.45,
      reached: false,
    });
  });
  it('clamps when over target', () => {
    const p = progress(1000, [dep(1500, '2025-01-01')]);
    expect(p.remaining).toBe(0);
    expect(p.fraction).toBe(1);
    expect(p.reached).toBe(true);
  });
});

describe('requiredSaving', () => {
  it('rounds up so the plan always reaches the goal', () => {
    const r = requiredSaving(10000, '2025-01-01', '2025-01-10');
    expect(r).toEqual({ daysLeft: 10, perDay: 1000, perWeek: 5000, perMonth: 10000, overdue: false });
    const r2 = requiredSaving(1000, '2025-01-01', '2025-01-03');
    expect(r2!.perDay).toBe(334);
  });
  it('flags overdue goals and handles missing dates', () => {
    expect(requiredSaving(500, '2025-02-01', '2025-01-31')!.overdue).toBe(true);
    expect(requiredSaving(500, '2025-02-01', null)).toBeNull();
    expect(requiredSaving(0, '2025-02-01', '2025-03-01')!.perDay).toBe(0);
  });
});

describe('estimates', () => {
  it('uses the recent window, starting at the first deposit', () => {
    const txs = [dep(10000, '2025-03-01'), dep(10000, '2025-03-10')];
    expect(recentDailyRate(txs, '2025-03-10')).toBe(2000);
    expect(estimateCompletion(20000, txs, '2025-03-10')).toBe('2025-03-20');
  });
  it('returns null without positive saving', () => {
    expect(estimateCompletion(5000, [], '2025-03-10')).toBeNull();
    expect(estimateCompletion(5000, [dep(100, '2025-03-01'), wd(100, '2025-03-02')], '2025-03-10')).toBeNull();
    expect(estimateCompletion(0, [], '2025-03-10')).toBe('2025-03-10');
  });
  it('ignores deposits outside the window', () => {
    const txs = [dep(100000, '2024-01-01'), dep(900, '2025-03-01')];
    expect(recentDailyRate(txs, '2025-03-30', 30)).toBe(30);
  });
});

describe('milestones and validation', () => {
  it('detects crossed milestones', () => {
    expect(crossedMilestones(0.2, 0.55)).toEqual([0.25, 0.5]);
    expect(crossedMilestones(0.5, 0.5)).toEqual([]);
    expect(crossedMilestones(0.9, 1.2)).toEqual([1]);
  });
  it('blocks over-withdrawal', () => {
    expect(validateWithdrawal(500, 400)).toMatch(/more than/);
    expect(validateWithdrawal(400, 400)).toBeNull();
  });
  it('maps motivation bands', () => {
    expect(motivationBand(0)).toBe('start');
    expect(motivationBand(0.1)).toBe('early');
    expect(motivationBand(0.5)).toBe('half');
    expect(motivationBand(0.8)).toBe('close');
    expect(motivationBand(1)).toBe('done');
  });
});
