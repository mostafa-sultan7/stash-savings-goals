import { usePreference } from '@/hooks/usePreference';
import { DEFAULT_CURRENCY } from '@/lib/money';

export function useOnboardingDone() {
  return usePreference<boolean>('onboardingDone', false);
}

export function useDefaultCurrency() {
  return usePreference<string>('defaultCurrency', DEFAULT_CURRENCY);
}
