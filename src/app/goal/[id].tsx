import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Celebration, celebrationQueue } from '@/components/Celebration';
import { AppText, Badge, Button, Card, Divider, EmptyState, IconButton, IconCircle, ListRow, LoadingView, Ring, Row, Screen, SectionHeader, StatCard, type IconName } from '@/components/ui';
import content from '@/data/content.json';
import { deleteGoal, getGoal, listTransactions, setArchived } from '@/db/repositories';
import { estimateCompletion, MILESTONES, motivationBand, progress, requiredSaving } from '@/features/goals';
import { useFocusData } from '@/hooks/useAsync';
import { confirmDestructive } from '@/lib/confirm';
import { formatDate, relativeDay, todayKey } from '@/lib/date';
import { formatMoney, formatPercent } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';

export default function GoalDetails() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const { data, loading, reload } = useFocusData(async () => {
    const goal = await getGoal(db, id);
    if (!goal) return null;
    return { goal, txs: await listTransactions(db, id) };
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      const m = celebrationQueue.take(id);
      if (m !== null) setCelebrate(m);
    }, [id]),
  );

  if (loading) return <LoadingView />;
  if (!data) return <Screen><EmptyState icon="alert-circle-outline" title="Goal not found" actionLabel="Go back" onAction={() => router.back()} /></Screen>;
  const { goal, txs } = data;
  const today = todayKey();
  const p = progress(goal.targetAmount, txs);
  const req = requiredSaving(p.remaining, today, goal.targetDate);
  const eta = estimateCompletion(p.remaining, txs, today);
  const band = motivationBand(p.fraction);
  const messages = content.motivation[band];
  const message = messages[(goal.name.length + txs.length) % messages.length];
  const deposits = txs.filter((t) => t.type === 'deposit').length;
  const cur = goal.currency;

  return (
    <>
      <Stack.Screen
        options={{
          title: goal.name,
          headerRight: () => <IconButton icon="create-outline" accessibilityLabel="Edit goal" onPress={() => router.push({ pathname: '/goal/edit', params: { id } })} />,
        }}
      />
      <Screen>
        <Card>
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Ring progress={p.fraction} size={150} thickness={14} color={goal.color}>
              <IconCircle icon={goal.icon as IconName} color={goal.color} size={44} />
              <AppText variant="heading">{formatPercent(p.fraction)}</AppText>
            </Ring>
            <AppText variant="title" align="center">
              {formatMoney(p.saved, cur)}
            </AppText>
            <AppText tone="muted">of {formatMoney(goal.targetAmount, cur)}</AppText>
            {goal.status !== 'active' ? <Badge label={goal.status === 'completed' ? `Reached ${goal.completedAt ? formatDate(goal.completedAt.slice(0, 10)) : ''}` : 'Archived'} tone={goal.status === 'completed' ? 'success' : 'muted'} /> : null}
            <AppText variant="label" tone="primary" align="center">
              {message}
            </AppText>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
          {MILESTONES.map((m) => (
            <Badge key={m} label={`${m * 100}% ${p.fraction >= m ? '✓' : ''}`} tone={p.fraction >= m ? 'success' : 'muted'} />
          ))}
        </View>

        {goal.status !== 'archived' ? (
          <Row>
            <Button title="Deposit" icon="add" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/transaction/edit', params: { goalId: id, type: 'deposit' } })} />
            <Button title="Withdraw" icon="remove" variant="secondary" style={{ flex: 1 }} disabled={p.saved <= 0} onPress={() => router.push({ pathname: '/transaction/edit', params: { goalId: id, type: 'withdrawal' } })} />
          </Row>
        ) : null}

        <Row>
          <StatCard label="Remaining" value={formatMoney(p.remaining, cur)} icon="hourglass-outline" />
          <StatCard
            label="Estimated finish"
            value={p.reached ? 'Done' : eta ? formatDate(eta, 'short') : '—'}
            hint={p.reached ? undefined : eta ? `${eta.slice(0, 4)} · at recent pace` : 'Add deposits to estimate'}
            icon="speedometer-outline"
          />
        </Row>

        {goal.targetDate && !p.reached ? (
          <Card>
            <AppText variant="subheading">To reach it by {formatDate(goal.targetDate)}</AppText>
            {req?.overdue ? (
              <AppText tone="danger" style={{ marginTop: 6 }}>
                The target date has passed. Edit the goal to set a new date.
              </AppText>
            ) : req ? (
              <>
                <AppText variant="caption" tone="muted">
                  Target date is {relativeDay(goal.targetDate).toLowerCase()}, counting today as a saving day
                </AppText>
                <Row style={{ marginTop: 12 }}>
                  {[['Per day', req.perDay], ['Per week', req.perWeek], ['Per month', req.perMonth]].map(([label, v]) => (
                    <View key={label as string} style={{ flex: 1, alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: colors.surfaceAlt }}>
                      <AppText variant="caption" tone="muted">
                        {label as string}
                      </AppText>
                      <AppText variant="subheading" numberOfLines={1} adjustsFontSizeToFit>
                        {formatMoney(v as number, cur)}
                      </AppText>
                    </View>
                  ))}
                </Row>
              </>
            ) : null}
          </Card>
        ) : null}

        {goal.description ? (
          <Card>
            <AppText variant="label" tone="muted">
              About this goal
            </AppText>
            <AppText>{goal.description}</AppText>
          </Card>
        ) : null}

        <SectionHeader title={`History (${deposits} deposit${deposits === 1 ? '' : 's'})`} />
        <Card>
          {txs.length === 0 ? (
            <AppText tone="muted">No deposits yet. Add your first one to get started.</AppText>
          ) : (
            txs.map((t, i) => (
              <View key={t.id}>
                {i ? <Divider /> : null}
                <ListRow
                  title={t.type === 'deposit' ? 'Deposit' : 'Withdrawal'}
                  subtitle={[formatDate(t.date), t.notes].filter(Boolean).join(' · ')}
                  icon={t.type === 'deposit' ? 'arrow-down' : 'arrow-up'}
                  iconColor={t.type === 'deposit' ? colors.success : colors.danger}
                  rightText={`${t.type === 'deposit' ? '+' : '−'}${formatMoney(t.amount, cur)}`}
                  rightTone={t.type === 'deposit' ? 'success' : 'danger'}
                  onPress={() => router.push({ pathname: '/transaction/edit', params: { goalId: id, id: t.id } })}
                />
              </View>
            ))
          )}
        </Card>

        <Button
          title={goal.status === 'archived' ? 'Unarchive' : 'Archive goal'}
          variant="ghost"
          icon="archive-outline"
          onPress={async () => {
            await setArchived(db, id, goal.status !== 'archived');
            await reload();
          }}
        />
        <Button
          title="Delete goal"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete goal?', `${goal.name} and its ${txs.length} transaction${txs.length === 1 ? '' : 's'} will be removed.`)) {
              await deleteGoal(db, id);
              router.back();
            }
          }}
        />
      </Screen>
      <Celebration
        visible={celebrate !== null}
        title={celebrate === 1 ? 'Goal reached!' : `${(celebrate ?? 0) * 100}% saved!`}
        message={(content.milestones as Record<string, string>)[String(celebrate)] ?? ''}
        onClose={() => setCelebrate(null)}
      />
    </>
  );
}
