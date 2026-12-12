import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'My goals', tabBarLabel: 'Goals', tabBarIcon: tabIcon('flag') }} />
      <Tabs.Screen name="history" options={{ title: 'Deposit history', tabBarLabel: 'History', tabBarIcon: tabIcon('time') }} />
      <Tabs.Screen name="statistics" options={{ title: 'Statistics', tabBarLabel: 'Stats', tabBarIcon: tabIcon('bar-chart') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
