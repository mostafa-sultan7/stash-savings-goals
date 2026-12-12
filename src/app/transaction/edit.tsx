import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';

import { celebrationQueue } from '@/components/Celebration';
import { AppText, Button, Chip, ChipRow, DateField, LoadingView, Screen, SegmentedControl, TextField } from '@/components/ui';
import { deleteTransaction, getGoal, getTransaction, saveTransaction } from '@/db/repositories';
import { crossedMilestones, validateWithdrawal, type TxType } from '@/features/goals';
import { confirmDestructive, notify } from '@/lib/confirm';
import { todayKey } from '@/lib/date';
import { formatMoney, getCurrency, parseAmount, toInputString } from '@/lib/money';
import type { GoalTransaction, GoalWithSaved } from '@/types/models';

export default function EditTransaction() {
  const db = useSQLiteContext();
  const { goalId, id, type: typeParam } = useLocalSearchParams<{ goalId: string; id?: string; type?: TxType }>();
  const [goal, setGoal] = useState<GoalWithSaved | null>(null);
  const [original, setOriginal] = useState<GoalTransaction | null>(null);
  const [type, setType] = useState<TxType>(typeParam === 'withdrawal' ? 'withdrawal' : 'deposit');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(todayKey());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const g = await getGoal(db, goalId);
      if (id) {
        const t = await getTransaction(db, id);
        if (t && g) {
          setOriginal(t);
          setType(t.type);
          setAmountText(toInputString(t.amount, getCurrency(g.currency).decimals));
          setDate(t.date);
          setNotes(t.notes);
        }
      }
      setGoal(g);
    })();
  }, [db, goalId, id]);

  if (!goal) return <LoadingView />;
  const cur = getCurrency(goal.currency);
  // Saved amount excluding the transaction being edited.
  const base = goal.saved - (original ? (original.type === 'deposit' ? original.amount : -original.amount) : 0);
  const quick = [10, 20, 50, 100, 500].map((m) => m * 10 ** cur.decimals);

  const onSave = async () => {
    const amount = parseAmount(amountText, cur.decimals);
    if (amount === null || amount <= 0) return setError('Enter an amount greater than zero.');
    if (type === 'withdrawal') {
      const err = validateWithdrawal(amount, base);
      if (err) return setError(`${err} Available: ${formatMoney(Math.max(0, base), goal.currency)}.`);
    } else if (original?.type === 'deposit' && base + amount < 0) {
      return setError('This change would make the saved amount negative.');
    }
    setSaving(true);
    try {
      const before = goal.targetAmount ? goal.saved / goal.targetAmount : 0;
      await saveTransaction(db, { id, goalId, amount, type, date, notes });
      const after = goal.targetAmount ? (base + (type === 'deposit' ? amount : -amount)) / goal.targetAmount : 0;
      const crossed = crossedMilestones(before, after);
      if (crossed.length) celebrationQueue.push(goalId, crossed[crossed.length - 1]!);
      router.back();
    } catch (e) {
      notify('Could not save', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit entry' : type === 'deposit' ? 'Add deposit' : 'Record withdrawal' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save changes' : type === 'deposit' ? 'Add deposit' : 'Withdraw'} size="lg" onPress={onSave} loading={saving} />}>
        <AppText tone="muted">{goal.name} · saved {formatMoney(goal.saved, goal.currency)} of {formatMoney(goal.targetAmount, goal.currency)}</AppText>
        <SegmentedControl
          value={type}
          onChange={(t) => {
            setType(t);
            setError(undefined);
          }}
          options={[
            { value: 'deposit', label: 'Deposit' },
            { value: 'withdrawal', label: 'Withdrawal' },
          ]}
        />
        <TextField
          label="Amount"
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v);
            setError(undefined);
          }}
          keyboardType="decimal-pad"
          prefix={cur.symbol}
          error={error}
          autoFocus={!id}
          placeholder="0"
          style={{ fontSize: 22, fontWeight: '600' }}
          helper={type === 'withdrawal' ? `Available: ${formatMoney(Math.max(0, base), goal.currency)}` : undefined}
        />
        {type === 'deposit' ? (
          <ChipRow>
            {quick.map((q) => (
              <Chip key={q} label={formatMoney(q, goal.currency)} onPress={() => setAmountText(toInputString(q, cur.decimals))} />
            ))}
          </ChipRow>
        ) : null}
        <DateField label="Date" value={date} onChange={setDate} maxDate={todayKey()} />
        <TextField label="Note (optional)" value={notes} onChangeText={setNotes} maxLength={120} placeholder={type === 'deposit' ? 'e.g. Birthday money' : 'e.g. Car repair'} />
        {id ? (
          <Button
            title="Delete entry"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (original?.type === 'deposit' && base < 0) {
                notify('Can’t delete', 'Removing this deposit would leave a negative balance. Delete a withdrawal first.');
                return;
              }
              if (await confirmDestructive('Delete entry?', 'Progress will be recalculated.')) {
                await deleteTransaction(db, id, goalId);
                router.back();
              }
            }}
          />
        ) : null}
      </Screen>
    </>
  );
}
