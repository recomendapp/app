import { Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import { assetPathList } from '@libs/assets';
import type { SupportedLocale } from '@libs/i18n';
import { parseResponseDto } from '../../../utils/parse-response-dto';
import { ONBOARDING_SLIDES, resolveOnboarding } from './onboarding-assets';
import { ListAllUiOnboardingSlidesQueryDto, UiOnboardingSlideDto } from './ui-onboarding.dto';

@Injectable()
export class UiOnboardingService {
  constructor(private readonly i18n: I18nService) {}

  // Without images for this app, the list is empty and the app skips the tour.
  listAll(
    query: ListAllUiOnboardingSlidesQueryDto,
    locale: SupportedLocale,
    assetPaths: readonly string[] = assetPathList,
  ): UiOnboardingSlideDto[] {
    const resolved = resolveOnboarding({ ...query, locale }, assetPaths);
    if (!resolved) return [];

    return ONBOARDING_SLIDES.flatMap((slide) => {
      const images = resolved.images.get(slide.file);
      if (!images?.dark) return [];
      return [
        parseResponseDto(
          UiOnboardingSlideDto,
          {
            key: slide.key,
            text: this.i18n.t(`onboarding.${slide.key}`, { lang: locale }),
            images: { dark: images.dark, light: images.light ?? null },
          },
          { excludeExtraneousValues: true },
        ),
      ];
    });
  }
}
