import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText, Badge, Card, IconCircle, ProgressBar, type IconName } from '@/components/ui';
import { formatDate } from '@/lib/date';
import { formatMoney, formatPercent } from '@/lib/money';
import type { GoalWithSaved } from '@/types/models';

export function GoalCard({ goal }: { goal: GoalWithSaved }) {
  const fraction = goal.targetAmount ? Math.min(1, Math.max(0, goal.saved / goal.targetAmount)) : 0;
  return (
    <Card onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })} accessibilityLabel={`${goal.name}, ${formatPercent(fraction)} saved`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconCircle icon={goal.icon as IconName} color={goal.color} size={46} />
        <View style={{ flex: 1 }}>
          <AppText variant="subheading" numberOfLines={1}>
            {goal.name}
          </AppText>
          <AppText variant="caption" tone="muted">
            {goal.targetDate ? `By ${formatDate(goal.targetDate)}` : 'No deadline'}
          </AppText>
        </View>
        {goal.status === 'completed' ? <Badge label="Reached" tone="success" /> : goal.status === 'archived' ? <Badge label="Archived" tone="muted" /> : <AppText variant="subheading" color={goal.color}>{formatPercent(fraction)}</AppText>}
      </View>
      <View style={{ marginVertical: 12 }}>
        <ProgressBar value={fraction} color={goal.color} height={10} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText variant="label">{formatMoney(goal.saved, goal.currency)}</AppText>
        <AppText variant="caption" tone="muted">
          of {formatMoney(goal.targetAmount, goal.currency)}
        </AppText>
      </View>
    </Card>
  );
}
