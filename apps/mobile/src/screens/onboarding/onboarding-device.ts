import * as Device from 'expo-device';
import { Platform } from 'react-native';

// The iPhone Duo has a screen format of its own, so it gets its own onboarding images.
const IPHONE_DUO_MODEL_IDS = new Set(['iPhone19,4']);

/** The device form the API picks onboarding images for (see ui/onboarding in apps/api). */
export const getOnboardingDevice = (): string => {
  const isTablet = Device.deviceType === Device.DeviceType.TABLET;
  if (Platform.OS === 'android') return isTablet ? 'tablet' : 'phone';
  if (Device.modelId && IPHONE_DUO_MODEL_IDS.has(Device.modelId)) return 'iphone-duo';
  return isTablet ? 'ipad' : 'iphone';
};
