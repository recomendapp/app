import { Assets } from '../../constants/Assets';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';

export interface OnboardingData {
  id: number;
  image: string;
  text: string;
}

const useOnboardingData = (): OnboardingData[] => {
  const t = useTranslations();
  return [
    {
      id: 1,
      image: Assets.onboarding.tracking,
      text: upperFirst(t('pages.onboarding.tracking.description')),
    },
    {
      id: 2,
      image: Assets.onboarding.recos,
      text: upperFirst(t('pages.onboarding.recos.description')),
    },
    {
      id: 3,
      image: Assets.onboarding.playlists,
      text: upperFirst(t('pages.onboarding.playlists.description')),
    },
    {
      id: 4,
      image: Assets.onboarding.feed,
      text: upperFirst(t('pages.onboarding.feed.description')),
    },
    {
      id: 5,
      image: Assets.onboarding.socialSharing,
      text: upperFirst(t('pages.onboarding.social_sharing.description')),
    },
  ];
};

export default useOnboardingData;
