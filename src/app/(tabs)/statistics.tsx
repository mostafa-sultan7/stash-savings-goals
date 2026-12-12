import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, BarChart, Card, EmptyState, LoadingView, ProgressBar, Row, Screen, SectionHeader, StatCard } from '@/components/ui';
import { listGoals, listTransactions } from '@/db/repositories';
import { recentDailyRate } from '@/features/goals';
import { useFocusData } from '@/hooks/useAsync';
import { useDefaultCurrency } from '@/hooks/useSettings';
import { addMonths, MONTH_SHORT, startOfMonth, todayKey } from '@/lib/date';
import { formatMoney, formatPercent } from '@/lib/money';

export default function Statistics() {
  const db = useSQLiteContext();
  const [defaultCurrency] = useDefaultCurrency();
  const { data, loading } = useFocusData(async () => ({ goals: await listGoals(db), txs: await listTransactions(db) }), [db]);
  if (loading || !data) return <LoadingView />;
  if (!data.goals.length) return <Screen><EmptyState icon="bar-chart-outline" title="No statistics yet" message="Create a goal and add deposits to see your saving trends." /></Screen>;

  const currencies = [...new Set(data.goals.map((g) => g.currency))];
  const cur = currencies.includes(defaultCurrency) ? defaultCurrency : currencies[0]!;
  const goals = data.goals.filter((g) => g.currency === cur);
  const txs = data.txs.filter((t) => t.currency === cur);
  const today = todayKey();
  const thisMonth = startOfMonth(today);
  const deposits = txs.filter((t) => t.type === 'deposit');
  const totalSaved = goals.reduce((a, g) => a + g.saved, 0);
  const monthNet = txs.filter((t) => t.date >= thisMonth).reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0);
  const avgDeposit = deposits.length ? Math.round(deposits.reduce((a, t) => a + t.amount, 0) / deposits.length) : 0;
  const rate = recentDailyRate(txs, today, 90);
  const series = Array.from({ length: 6 }, (_, i) => {
    const m = addMonths(thisMonth, i - 5).slice(0, 7);
    const value = txs.filter((t) => t.date.startsWith(m)).reduce((a, t) => a + (t.type === 'deposit' ? t.amount : -t.amount), 0);
    return { label: MONTH_SHORT[Number(m.slice(5)) - 1]!, value: Math.max(0, value) };
  });

  return (
    <Screen>
      <Row>
        <StatCard label="Total saved" value={formatMoney(totalSaved, cur, { compact: true })} icon="wallet-outline" tone="success" />
        <StatCard label="This month" value={formatMoney(monthNet, cur, { compact: true, signed: true })} icon="calendar-outline" />
      </Row>
      <Row>
        <StatCard label="Average deposit" value={formatMoney(avgDeposit, cur)} icon="add-circle-outline" hint={`${deposits.length} deposits`} />
        <StatCard label="Monthly pace" value={formatMoney(Math.round(rate * 30.4375), cur)} icon="speedometer-outline" hint="last 90 days" />
      </Row>
      <Row>
        <StatCard label="Goals reached" value={`${goals.filter((g) => g.status === 'completed').length} / ${goals.length}`} icon="trophy-outline" />
      </Row>
      <SectionHeader title="Net saved per month" />
      <Card>
        <BarChart data={series} showValues formatValue={(v) => formatMoney(v, cur, { compact: true })} accessibilityLabel={`Net saved per month: ${series.map((s) => `${s.label} ${formatMoney(s.value, cur)}`).join(', ')}`} />
      </Card>
      <SectionHeader title="Goal progress" />
      <Card>
        {goals.map((g) => {
          const f = g.targetAmount ? Math.min(1, g.saved / g.targetAmount) : 0;
          return (
            <View key={g.id} style={{ paddingVertical: 8, gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="label">{g.name}</AppText>
                <AppText variant="label" tone="muted">
                  {formatPercent(f)}
                </AppText>
              </View>
              <ProgressBar value={f} color={g.color} height={6} />
            </View>
          );
        })}
      </Card>
      {currencies.length > 1 ? (
        <AppText variant="caption" tone="muted">
          Showing {cur} goals. Amounts in other currencies are not converted.
        </AppText>
      ) : null}
    </Screen>
  );
}
