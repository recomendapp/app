import { describe, it, expect } from 'bun:test';
import { deviceChain, resolveOnboarding } from './onboarding-assets';

const set = (
  version: string,
  locale: string,
  platform: string,
  device: string,
  files = ['tracking', 'feed'],
) => files.map((file) => `onboarding/${version}/${locale}/${platform}/${device}/${file}-dark.webp`);

const request = { version: '1.20.0', platform: 'ios', device: 'iphone', locale: 'en-US' };

describe('resolveOnboarding', () => {
  it('takes the highest version up to the app', () => {
    const paths = [
      ...set('1.17.0', 'en-US', 'ios', 'iphone'),
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
      ...set('1.21.0', 'en-US', 'ios', 'iphone'),
    ];
    expect(resolveOnboarding(request, paths)?.version).toBe('1.19.0');
    expect(resolveOnboarding({ ...request, version: '1.18.0' }, paths)?.version).toBe('1.17.0');
    expect(resolveOnboarding({ ...request, version: '1.21.0' }, paths)?.version).toBe('1.21.0');
  });

  it('compares versions as numbers, not text', () => {
    const paths = [
      ...set('1.9.0', 'en-US', 'ios', 'iphone'),
      ...set('1.10.0', 'en-US', 'ios', 'iphone'),
    ];
    expect(resolveOnboarding({ ...request, version: '1.10.0' }, paths)?.version).toBe('1.10.0');
  });

  it('keeps a whole version folder rather than mixing slides of two versions', () => {
    const paths = [
      ...set('1.17.0', 'en-US', 'ios', 'iphone', ['tracking', 'feed']),
      ...set('1.19.0', 'en-US', 'ios', 'iphone', ['tracking']),
    ];
    const resolved = resolveOnboarding(request, paths);
    expect(resolved?.version).toBe('1.19.0');
    expect([...(resolved?.images.keys() ?? [])]).toEqual(['tracking']);
  });

  it('falls back from the device to its platform base device', () => {
    const paths = set('1.19.0', 'en-US', 'ios', 'iphone');
    expect(resolveOnboarding({ ...request, device: 'iphone-duo' }, paths)?.device).toBe('iphone');
    expect(resolveOnboarding({ ...request, device: 'ipad' }, paths)?.device).toBe('iphone');
  });

  it('prefers the device own images when the version has them', () => {
    const paths = [
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
      ...set('1.19.0', 'en-US', 'ios', 'iphone-duo'),
    ];
    expect(resolveOnboarding({ ...request, device: 'iphone-duo' }, paths)?.device).toBe(
      'iphone-duo',
    );
  });

  it('takes a newer version for the base device over an older one for the exact device', () => {
    const paths = [
      ...set('1.17.0', 'en-US', 'ios', 'ipad'),
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
    ];
    const resolved = resolveOnboarding({ ...request, device: 'ipad' }, paths);
    expect(resolved).toMatchObject({ version: '1.19.0', device: 'iphone' });
  });

  it('falls back to en-US for a locale without images', () => {
    const paths = [
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
      ...set('1.19.0', 'fr-FR', 'ios', 'iphone'),
    ];
    expect(resolveOnboarding({ ...request, locale: 'fr-FR' }, paths)?.locale).toBe('fr-FR');
    expect(resolveOnboarding({ ...request, locale: 'de-DE' }, paths)?.locale).toBe('en-US');
  });

  it('borrows the iPhone images on Android until it has its own', () => {
    const android = { ...request, platform: 'android', device: 'tablet' };
    expect(resolveOnboarding(android, set('1.19.0', 'en-US', 'ios', 'iphone'))).toMatchObject({
      version: '1.19.0',
      device: 'iphone',
    });
  });

  it('prefers an older version of its own platform over a newer borrowed one', () => {
    const paths = [
      ...set('1.17.0', 'en-US', 'android', 'phone'),
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
    ];
    expect(
      resolveOnboarding({ ...request, platform: 'android', device: 'phone' }, paths),
    ).toMatchObject({ version: '1.17.0', device: 'phone' });
  });

  it('never borrows on a platform without a fallback', () => {
    expect(
      resolveOnboarding(
        { ...request, platform: 'web', device: 'desktop' },
        set('1.19.0', 'en-US', 'ios', 'iphone'),
      ),
    ).toBeNull();
  });

  it('takes the oldest version for an app older than every folder', () => {
    const paths = [
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
      ...set('1.21.0', 'en-US', 'ios', 'iphone'),
    ];
    expect(resolveOnboarding({ ...request, version: '1.0.0' }, paths)?.version).toBe('1.19.0');
  });

  it('keeps both themes of a slide', () => {
    const paths = [
      'onboarding/1.19.0/en-US/ios/iphone/feed-dark.webp',
      'onboarding/1.19.0/en-US/ios/iphone/feed-light.webp',
    ];
    expect(resolveOnboarding(request, paths)?.images.get('feed')).toEqual({
      dark: 'onboarding/1.19.0/en-US/ios/iphone/feed-dark.webp',
      light: 'onboarding/1.19.0/en-US/ios/iphone/feed-light.webp',
    });
  });

  it('ignores assets outside the onboarding layout', () => {
    const paths = [
      'welcome/features/feed.mp4',
      'onboarding/latest/en-US/ios/iphone/feed-dark.webp',
      ...set('1.19.0', 'en-US', 'ios', 'iphone'),
    ];
    expect(resolveOnboarding(request, paths)?.version).toBe('1.19.0');
  });
});

describe('deviceChain', () => {
  it('walks to the base device', () => {
    expect(deviceChain('ios', 'iphone-duo')).toEqual(['iphone-duo', 'iphone']);
    expect(deviceChain('android', 'tablet')).toEqual(['tablet', 'phone']);
  });

  it('starts from the base device for an unknown one', () => {
    expect(deviceChain('ios', 'vision')).toEqual(['iphone']);
  });

  it('keeps the device alone on a platform without a table', () => {
    expect(deviceChain('web', 'desktop')).toEqual(['desktop']);
  });
});
