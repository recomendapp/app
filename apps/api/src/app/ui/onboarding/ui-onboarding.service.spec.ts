import { describe, it, expect, mock } from 'bun:test';
import type { Mocked } from '@libs/testing';
import type { I18nService } from 'nestjs-i18n';
import { UiOnboardingService } from './ui-onboarding.service';

const BASE_URL = 'https://assets.example.com/static';
process.env.ASSETS_BASE_URL = BASE_URL;

const folder = 'onboarding/1.0.0/en-US/ios/iphone';
const paths = ['tracking', 'recos', 'playlists', 'feed', 'social-sharing'].map(
  (file) => `${folder}/${file}-dark.webp`,
);

function service() {
  const i18n = {
    t: mock((key: string, options: { lang: string }) => `${key}:${options.lang}`),
  } as unknown as Mocked<I18nService>;
  return new UiOnboardingService(i18n);
}

const query = { version: '1.19.0', platform: 'ios', device: 'iphone' };

describe('UiOnboardingService', () => {
  it('lists the slides in order, with translated text and full image URLs', () => {
    const slides = service().listAll(query, 'fr-FR', paths);

    expect(slides.map((slide) => slide.key)).toEqual([
      'tracking',
      'recos',
      'playlists',
      'feed',
      'social_sharing',
    ]);
    expect(slides[0]).toEqual({
      key: 'tracking',
      text: 'onboarding.tracking:fr-FR',
      images: { dark: `${BASE_URL}/${folder}/tracking-dark.webp`, light: null },
    });
    expect(slides[4].images.dark).toBe(`${BASE_URL}/${folder}/social-sharing-dark.webp`);
  });

  it('leaves out a slide without an image', () => {
    const slides = service().listAll(
      query,
      'en-US',
      paths.filter((p) => !p.includes('/recos-')),
    );
    expect(slides.map((slide) => slide.key)).not.toContain('recos');
  });

  it('returns no slides when nothing fits the app', () => {
    expect(
      service().listAll({ ...query, platform: 'web', device: 'desktop' }, 'en-US', paths),
    ).toEqual([]);
  });

  it('serves the images shipped in libs/assets', () => {
    expect(service().listAll(query, 'en-US')).toHaveLength(5);
  });
});
