import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Chip, ChipRow, ColorPicker, DateField, IconCircle, IconPicker, LoadingView, Screen, SelectField, TextField, type IconName } from '@/components/ui';
import content from '@/data/content.json';
import { getGoal, saveGoal } from '@/db/repositories';
import { useDefaultCurrency } from '@/hooks/useSettings';
import { notify } from '@/lib/confirm';
import { addDays, todayKey } from '@/lib/date';
import { CURRENCIES, getCurrency, parseAmount, toInputString } from '@/lib/money';

const ICONS: readonly IconName[] = ['car-sport', 'phone-portrait', 'shield-checkmark', 'airplane', 'heart', 'home', 'school', 'laptop', 'bicycle', 'gift', 'camera', 'game-controller', 'medkit', 'paw', 'diamond', 'umbrella', 'rocket', 'flag'];

export default function EditGoal() {
  const db = useSQLiteContext();
  const { id, template } = useLocalSearchParams<{ id?: string; template?: string }>();
  const [defaultCurrency] = useDefaultCurrency();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [currency, setCurrency] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState<string | null>(null);
  const [icon, setIcon] = useState<IconName>('flag');
  const [color, setColor] = useState('#10B981');
  const [hasTx, setHasTx] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; target?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const applyTemplate = (n: string) => {
    const t = content.templates.find((x) => x.name === n);
    if (!t) return;
    setName(t.name);
    setIcon(t.icon as IconName);
    setColor(t.color);
  };

  useEffect(() => {
    if (template) applyTemplate(template);
    if (!id) return;
    getGoal(db, id).then((g) => {
      if (g) {
        setName(g.name);
        setDescription(g.description);
        setTarget(toInputString(g.targetAmount, getCurrency(g.currency).decimals));
        setCurrency(g.currency);
        setTargetDate(g.targetDate);
        setIcon(g.icon as IconName);
        setColor(g.color);
        setHasTx(g.txCount > 0);
      }
      setLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, template]);

  const cur = getCurrency(currency ?? defaultCurrency);

  const onSave = async () => {
    const e: typeof errors = {};
    if (!name.trim()) e.name = 'Give your goal a name.';
    else if (name.trim().length > 40) e.name = 'Keep the name under 40 characters.';
    const amount = parseAmount(target, cur.decimals);
    if (amount === null || amount <= 0) e.target = 'Enter a target greater than zero.';
    if (targetDate && targetDate < todayKey() && !id) e.date = 'Pick a date in the future.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const gid = await saveGoal(db, { id, name, description, targetAmount: amount!, currency: cur.code, targetDate, icon, color });
      if (id) router.back();
      else router.replace({ pathname: '/goal/[id]', params: { id: gid } });
    } catch (err) {
      notify('Could not save', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit goal' : 'New goal' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save' : 'Create goal'} size="lg" onPress={onSave} loading={saving} />}>
        <Card>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <IconCircle icon={icon} color={color} size={68} />
            <AppText variant="subheading">{name.trim() || 'Your goal'}</AppText>
          </View>
        </Card>
        {!id ? (
          <ChipRow>
            {content.templates.map((t) => (
              <Chip key={t.name} label={t.name} color={t.color} selected={name === t.name} onPress={() => applyTemplate(t.name)} />
            ))}
          </ChipRow>
        ) : null}
        <TextField label="Goal name" value={name} onChangeText={setName} error={errors.name} maxLength={40} placeholder="e.g. Trip to Japan" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextField containerStyle={{ flex: 1 }} label="Target amount" value={target} onChangeText={setTarget} keyboardType="decimal-pad" prefix={cur.symbol} error={errors.target} placeholder="0" />
          <View style={{ width: 120 }}>
            {hasTx ? (
              <TextField label="Currency" value={cur.code} editable={false} helper="Locked" />
            ) : (
              <SelectField label="Currency" value={cur.code} searchable onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c.code, label: c.code, description: c.name }))} />
            )}
          </View>
        </View>
        <DateField label="Target date (optional)" value={targetDate} onChange={setTargetDate} minDate={id ? undefined : addDays(todayKey(), 1)} clearable onClear={() => setTargetDate(null)} placeholder="No deadline" error={errors.date} />
        <TextField label="Description (optional)" value={description} onChangeText={setDescription} multiline maxLength={300} placeholder="Why this matters to you" />
        <IconPicker value={icon} onChange={setIcon} icons={ICONS} color={color} />
        <ColorPicker value={color} onChange={setColor} />
      </Screen>
    </>
  );
}
