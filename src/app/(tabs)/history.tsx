import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Card, Chip, ChipRow, Divider, EmptyState, ListRow, LoadingView, Screen, SegmentedControl } from '@/components/ui';
import { listGoals, listTransactions } from '@/db/repositories';
import type { TxType } from '@/features/goals';
import { useFocusData } from '@/hooks/useAsync';
import { formatDate } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

export default function History() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [goalId, setGoalId] = useState<string | null>(null);
  const [type, setType] = useState<TxType | 'all'>('all');
  const { data, loading } = useFocusData(async () => ({ txs: await listTransactions(db), goals: await listGoals(db) }), [db]);
  if (loading || !data) return <LoadingView />;
  const list = data.txs.filter((t) => (!goalId || t.goalId === goalId) && (type === 'all' || t.type === type));

  return (
    <Screen>
      <SegmentedControl
        value={type}
        onChange={setType}
        options={[
          { value: 'all', label: 'All' },
          { value: 'deposit', label: 'Deposits' },
          { value: 'withdrawal', label: 'Withdrawals' },
        ]}
      />
      {data.goals.length > 1 ? (
        <ChipRow>
          <Chip label="All goals" selected={!goalId} onPress={() => setGoalId(null)} />
          {data.goals.map((g) => (
            <Chip key={g.id} label={g.name} color={g.color} selected={goalId === g.id} onPress={() => setGoalId(goalId === g.id ? null : g.id)} />
          ))}
        </ChipRow>
      ) : null}
      {list.length === 0 ? (
        <EmptyState icon="time-outline" title="No entries yet" message="Deposits and withdrawals for all your goals will appear here." />
      ) : (
        <Card>
          {list.map((t, i) => (
            <View key={t.id}>
              {i ? <Divider /> : null}
              <ListRow
                title={t.goalName}
                subtitle={[formatDate(t.date), t.type === 'withdrawal' ? 'Withdrawal' : null, t.notes].filter(Boolean).join(' · ')}
                icon={t.type === 'deposit' ? 'arrow-down' : 'arrow-up'}
                iconColor={t.type === 'deposit' ? t.color : colors.danger}
                rightText={`${t.type === 'deposit' ? '+' : '−'}${formatMoney(t.amount, t.currency)}`}
                rightTone={t.type === 'deposit' ? 'success' : 'danger'}
                onPress={() => router.push({ pathname: '/transaction/edit', params: { goalId: t.goalId, id: t.id } })}
              />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
