import type { SQLiteDatabase } from 'expo-sqlite';

import { saveGoal, saveTransaction } from '@/db/repositories';
import { addDays, addMonths, todayKey } from '@/lib/date';
import { getCurrency } from '@/lib/money';

export async function loadSampleGoals(db: SQLiteDatabase, currency: string): Promise<void> {
  const s = 10 ** getCurrency(currency).decimals;
  const t = todayKey();
  const goals: { name: string; icon: string; color: string; target: number; months: number | null; deposits: [number, number][]; description: string }[] = [
    { name: 'Emergency fund', icon: 'shield-checkmark', color: '#10B981', target: 5000, months: 10, deposits: [[-120, 600], [-90, 400], [-60, 450], [-30, 500], [-5, 350]], description: 'Three months of essential expenses.' },
    { name: 'Trip to Japan', icon: 'airplane', color: '#0EA5E9', target: 3200, months: 7, deposits: [[-75, 300], [-45, 250], [-15, 300]], description: 'Two weeks in spring.' },
    { name: 'New phone', icon: 'phone-portrait', color: '#8B5CF6', target: 900, months: null, deposits: [[-50, 300], [-20, 300], [-3, 300]], description: '' },
  ];
  for (const g of goals) {
    const id = await saveGoal(db, { name: g.name, description: g.description, targetAmount: g.target * s, currency, targetDate: g.months ? addMonths(t, g.months) : null, icon: g.icon, color: g.color });
    for (const [offset, amount] of g.deposits) {
      await saveTransaction(db, { goalId: id, amount: amount * s, type: 'deposit', date: addDays(t, offset), notes: '' });
    }
  }
}
