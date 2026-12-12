import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { GoalCard } from '@/components/GoalCard';
import { AppText, Button, Card, Chip, ChipRow, EmptyState, Fab, FadeIn, LoadingView, Screen, SectionHeader } from '@/components/ui';
import content from '@/data/content.json';
import { listGoals } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';
import { useDefaultCurrency } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/money';
import { loadSampleGoals } from '@/services/sampleData';

export default function Dashboard() {
  const db = useSQLiteContext();
  const [currency] = useDefaultCurrency();
  const [showArchived, setShowArchived] = useState(false);
  const { data, loading, reload } = useFocusData(() => listGoals(db), [db]);
  if (loading || !data) return <LoadingView />;

  const active = data.filter((g) => g.status === 'active');
  const completed = data.filter((g) => g.status === 'completed');
  const archived = data.filter((g) => g.status === 'archived');
  const totals = new Map<string, { saved: number; target: number }>();
  for (const g of [...active, ...completed]) {
    const t = totals.get(g.currency) ?? { saved: 0, target: 0 };
    t.saved += g.saved;
    t.target += g.targetAmount;
    totals.set(g.currency, t);
  }
  const mainTotals = totals.get(currency) ?? [...totals.values()][0];
  const mainCurrency = totals.has(currency) ? currency : ([...totals.keys()][0] ?? currency);
  const tips = content.motivation.start;
  const tip = tips[new Date().getDate() % tips.length];

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        {data.length === 0 ? (
          <>
            <EmptyState icon="flag-outline" title="Start your first goal" message={tip} actionLabel="Create a goal" onAction={() => router.push('/goal/edit')} />
            <AppText variant="label" tone="muted">
              Popular goals
            </AppText>
            <ChipRow>
              {content.templates.map((t) => (
                <Chip key={t.name} label={t.name} color={t.color} onPress={() => router.push({ pathname: '/goal/edit', params: { template: t.name } })} />
              ))}
            </ChipRow>
            <Button
              title="Load example goals"
              variant="ghost"
              icon="sparkles-outline"
              onPress={async () => {
                await loadSampleGoals(db, currency);
                await reload();
              }}
            />
          </>
        ) : (
          <>
            <FadeIn>
              <Card tone="primary">
                <AppText variant="label" tone="onPrimary" style={{ opacity: 0.85 }}>
                  Total saved
                </AppText>
                <AppText variant="display" tone="onPrimary">
                  {formatMoney(mainTotals?.saved ?? 0, mainCurrency)}
                </AppText>
                <AppText variant="label" tone="onPrimary" style={{ opacity: 0.9 }}>
                  toward {formatMoney(mainTotals?.target ?? 0, mainCurrency)} across {active.length + completed.length} goal{active.length + completed.length === 1 ? '' : 's'}
                </AppText>
                {totals.size > 1 ? (
                  <AppText variant="caption" tone="onPrimary" style={{ opacity: 0.85, marginTop: 4 }}>
                    Plus {[...totals.entries()].filter(([c]) => c !== mainCurrency).map(([c, t]) => formatMoney(t.saved, c)).join(', ')} in other currencies
                  </AppText>
                ) : null}
              </Card>
            </FadeIn>
            <AppText variant="caption" tone="muted">
              These are your own records. They don’t reflect actual bank balances.
            </AppText>
            {active.length ? <SectionHeader title={`In progress (${active.length})`} /> : null}
            {active.map((g, i) => (
              <FadeIn key={g.id} delay={i * 40}>
                <GoalCard goal={g} />
              </FadeIn>
            ))}
            {completed.length ? <SectionHeader title={`Completed 🎉 (${completed.length})`} /> : null}
            {completed.map((g) => (
              <GoalCard key={g.id} goal={g} />
            ))}
            {archived.length ? (
              <SectionHeader title={`Archived (${archived.length})`} actionLabel={showArchived ? 'Hide' : 'Show'} onAction={() => setShowArchived(!showArchived)} />
            ) : null}
            {showArchived ? archived.map((g) => <GoalCard key={g.id} goal={g} />) : null}
          </>
        )}
      </Screen>
      <Fab accessibilityLabel="Create goal" onPress={() => router.push('/goal/edit')} />
    </View>
  );
}
