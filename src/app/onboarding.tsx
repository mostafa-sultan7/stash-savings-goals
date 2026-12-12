import React from 'react';

import { Onboarding, SelectField, type OnboardingSlide } from '@/components/ui';
import slides from '@/data/onboarding.json';
import { useDefaultCurrency, useOnboardingDone } from '@/hooks/useSettings';
import { CURRENCIES } from '@/lib/money';

export default function OnboardingScreen() {
  const [, setDone] = useOnboardingDone();
  const [currency, setCurrency] = useDefaultCurrency();
  return (
    <Onboarding
      slides={slides as OnboardingSlide[]}
      onDone={() => setDone(true)}
      extra={<SelectField label="Default currency" value={currency} searchable onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />}
    />
  );
}
