import type { UiOnboardingControllerListAllData } from '@libs/api-js';

export type UiOnboardingQuery = UiOnboardingControllerListAllData['query'];

export const uiKeys = {
  base: 'ui' as const,

  backgrounds: () => [uiKeys.base, 'backgrounds'] as const,

  features: () => [uiKeys.base, 'features'] as const,

  onboarding: (query: UiOnboardingQuery) => [uiKeys.base, 'onboarding', query] as const,
};
