import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SelectField, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useDefaultCurrency } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { CURRENCIES } from '@/lib/money';
import { loadSampleGoals } from '@/services/sampleData';

export default function Settings() {
  const db = useSQLiteContext();
  const [currency, setCurrency] = useDefaultCurrency();
  return (
    <Screen>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <SelectField label="Default currency for new goals" value={currency} searchable onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />
          <ThemeModePicker />
        </View>
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button title="Load example goals" variant="secondary" icon="sparkles-outline" onPress={async () => { await loadSampleGoals(db, currency); notify('Example goals added'); }} />
          <Button
            title="Delete all data"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Delete all data?', 'Every goal and transaction will be permanently removed from this device.', 'Delete everything')) {
                await db.execAsync('DELETE FROM goal_transactions; DELETE FROM goals;');
                notify('All data deleted');
              }
            }}
          />
        </View>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} keeps your records on this device only. Amounts are your own notes and are not linked to any bank account.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
