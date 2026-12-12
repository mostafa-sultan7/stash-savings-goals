import type { SQLiteDatabase } from 'expo-sqlite';

import type { TxType } from '@/features/goals';
import { createId, nowISO } from '@/lib/id';
import type { Goal, GoalStatus, GoalTransaction, GoalWithSaved } from '@/types/models';

interface GoalRow {
  id: string;
  name: string;
  description: string;
  target_amount: number;
  currency: string;
  target_date: string | null;
  icon: string;
  color: string;
  status: GoalStatus;
  completed_at: string | null;
  created_at: string;
  saved?: number | null;
  tx_count?: number | null;
}

interface TxRow {
  id: string;
  goal_id: string;
  amount: number;
  type: TxType;
  date: string;
  notes: string;
  created_at: string;
}

const toGoal = (r: GoalRow): GoalWithSaved => ({
  id: r.id,
  name: r.name,
  description: r.description,
  targetAmount: r.target_amount,
  currency: r.currency,
  targetDate: r.target_date,
  icon: r.icon,
  color: r.color,
  status: r.status,
  completedAt: r.completed_at,
  createdAt: r.created_at,
  saved: r.saved ?? 0,
  txCount: r.tx_count ?? 0,
});

const toTx = (r: TxRow): GoalTransaction => ({ id: r.id, goalId: r.goal_id, amount: r.amount, type: r.type, date: r.date, notes: r.notes, createdAt: r.created_at });

const GOAL_SELECT = `SELECT g.*,
  (SELECT SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END) FROM goal_transactions WHERE goal_id = g.id) AS saved,
  (SELECT COUNT(*) FROM goal_transactions WHERE goal_id = g.id) AS tx_count
  FROM goals g`;

export async function listGoals(db: SQLiteDatabase): Promise<GoalWithSaved[]> {
  return (await db.getAllAsync<GoalRow>(`${GOAL_SELECT} ORDER BY CASE g.status WHEN 'active' THEN 0 WHEN 'completed' THEN 1 ELSE 2 END, g.created_at DESC`)).map(toGoal);
}

export async function getGoal(db: SQLiteDatabase, id: string): Promise<GoalWithSaved | null> {
  const r = await db.getFirstAsync<GoalRow>(`${GOAL_SELECT} WHERE g.id = ?`, id);
  return r ? toGoal(r) : null;
}

export type GoalInput = Pick<Goal, 'name' | 'description' | 'targetAmount' | 'currency' | 'targetDate' | 'icon' | 'color'> & { id?: string };

export async function saveGoal(db: SQLiteDatabase, input: GoalInput): Promise<string> {
  if (input.id) {
    await db.runAsync(
      'UPDATE goals SET name = ?, description = ?, target_amount = ?, currency = ?, target_date = ?, icon = ?, color = ? WHERE id = ?',
      input.name.trim(), input.description.trim(), input.targetAmount, input.currency, input.targetDate, input.icon, input.color, input.id,
    );
    await syncStatus(db, input.id);
    return input.id;
  }
  const id = createId();
  await db.runAsync(
    'INSERT INTO goals (id, name, description, target_amount, currency, target_date, icon, color, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id, input.name.trim(), input.description.trim(), input.targetAmount, input.currency, input.targetDate, input.icon, input.color, 'active', nowISO(),
  );
  return id;
}

/** Marks a goal completed when saved >= target, and re-opens it when it drops below. Archived goals are left alone. */
export async function syncStatus(db: SQLiteDatabase, goalId: string): Promise<void> {
  const g = await getGoal(db, goalId);
  if (!g || g.status === 'archived') return;
  const reached = g.saved >= g.targetAmount;
  if (reached && g.status !== 'completed') await db.runAsync("UPDATE goals SET status = 'completed', completed_at = ? WHERE id = ?", nowISO(), goalId);
  if (!reached && g.status === 'completed') await db.runAsync("UPDATE goals SET status = 'active', completed_at = NULL WHERE id = ?", goalId);
}

export async function setArchived(db: SQLiteDatabase, id: string, archived: boolean): Promise<void> {
  await db.runAsync("UPDATE goals SET status = ? WHERE id = ?", archived ? 'archived' : 'active', id);
  if (!archived) await syncStatus(db, id);
}

export async function deleteGoal(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM goal_transactions WHERE goal_id = ?', id);
    await db.runAsync('DELETE FROM goals WHERE id = ?', id);
  });
}

export async function listTransactions(db: SQLiteDatabase, goalId?: string): Promise<(GoalTransaction & { goalName: string; currency: string; color: string })[]> {
  const rows = await db.getAllAsync<TxRow & { goal_name: string; currency: string; color: string }>(
    `SELECT t.*, g.name AS goal_name, g.currency, g.color FROM goal_transactions t JOIN goals g ON g.id = t.goal_id
     ${goalId ? 'WHERE t.goal_id = ?' : ''} ORDER BY t.date DESC, t.created_at DESC`,
    goalId ? [goalId] : [],
  );
  return rows.map((r) => ({ ...toTx(r), goalName: r.goal_name, currency: r.currency, color: r.color }));
}

export async function getTransaction(db: SQLiteDatabase, id: string): Promise<GoalTransaction | null> {
  const r = await db.getFirstAsync<TxRow>('SELECT * FROM goal_transactions WHERE id = ?', id);
  return r ? toTx(r) : null;
}

export async function saveTransaction(db: SQLiteDatabase, input: Omit<GoalTransaction, 'id' | 'createdAt'> & { id?: string }): Promise<void> {
  if (input.id) {
    await db.runAsync('UPDATE goal_transactions SET amount = ?, type = ?, date = ?, notes = ? WHERE id = ?', input.amount, input.type, input.date, input.notes.trim(), input.id);
  } else {
    await db.runAsync(
      'INSERT INTO goal_transactions (id, goal_id, amount, type, date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      createId(), input.goalId, input.amount, input.type, input.date, input.notes.trim(), nowISO(),
    );
  }
  await syncStatus(db, input.goalId);
}

export async function deleteTransaction(db: SQLiteDatabase, id: string, goalId: string): Promise<void> {
  await db.runAsync('DELETE FROM goal_transactions WHERE id = ?', id);
  await syncStatus(db, goalId);
}
