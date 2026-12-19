import { queryOptions } from '@tanstack/react-query';
import { uiFeaturesControllerListAll, uiOnboardingControllerListAll } from '@libs/api-js';
import { uiKeys, type UiOnboardingQuery } from './uiKeys';

export const uiFeaturesOptions = () => {
  return queryOptions({
    queryKey: uiKeys.features(),
    queryFn: async () => {
      const { data, error } = await uiFeaturesControllerListAll();
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
  });
};

export const uiOnboardingOptions = (query: UiOnboardingQuery) => {
  return queryOptions({
    queryKey: uiKeys.onboarding(query),
    queryFn: async () => {
      const { data, error } = await uiOnboardingControllerListAll({ query });
      if (error) throw error;
      if (data === undefined) throw new Error('No data');
      return data;
    },
  });
};
