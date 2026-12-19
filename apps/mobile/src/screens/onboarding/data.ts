import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import type { UiOnboardingSlide } from '@libs/api-js';
import { uiOnboardingOptions } from '@libs/query-client';
import { getOnboardingDevice } from './onboarding-device';

export type OnboardingData = UiOnboardingSlide;

// The version that shipped this JS, an OTA update's included: the screenshots must match it.
const appVersion = Constants.expoConfig?.version ?? Application.nativeApplicationVersion ?? '0.0.0';

const useOnboardingData = () => {
  const query = useQuery(
    uiOnboardingOptions({
      version: appVersion,
      platform: Platform.OS,
      device: getOnboardingDevice(),
    }),
  );

  // Every step's image is on its way while the first one is read.
  useEffect(() => {
    if (query.data?.length)
      Image.prefetch(
        query.data.map((slide) => slide.images.dark),
        'disk',
      );
  }, [query.data]);

  return query;
};

export default useOnboardingData;
