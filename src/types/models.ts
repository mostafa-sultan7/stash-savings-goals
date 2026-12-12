import type { TxType } from '@/features/goals';

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface Goal {
  id: string;
  name: string;
  description: string;
  targetAmount: number;
  currency: string;
  targetDate: string | null;
  icon: string;
  color: string;
  status: GoalStatus;
  completedAt: string | null;
  createdAt: string;
}

export interface GoalWithSaved extends Goal {
  saved: number;
  txCount: number;
}

export interface GoalTransaction {
  id: string;
  goalId: string;
  amount: number;
  type: TxType;
  date: string;
  notes: string;
  createdAt: string;
}
