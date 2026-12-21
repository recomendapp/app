// Picks the onboarding images for an app, from libs/assets/static/onboarding/:
//   <version>/<locale>/<platform>/<device>/<slide>-<theme>.webp
// The highest version up to the app's wins, as a whole folder: never a mix of two versions. An app
// older than every folder takes the oldest: only a development build, still on the last release's
// version, asks for one, as older releases never call this route.
// Within it, the device falls back towards its platform's base device, then the locale to en-US.

export const ONBOARDING_SLIDES = [
  { key: 'home', file: 'home' },
  { key: 'tracking', file: 'tracking' },
  { key: 'recos', file: 'recos' },
  { key: 'playlists', file: 'playlists' },
  { key: 'feed', file: 'feed' },
  { key: 'social_sharing', file: 'social-sharing' },
] as const;

export type OnboardingSlideKey = (typeof ONBOARDING_SLIDES)[number]['key'];
export type OnboardingTheme = 'dark' | 'light';

export const DEFAULT_ONBOARDING_LOCALE = 'en-US';

// A platform without any images of its own borrows another's, from its base device, rather than
// showing no tour at all: Android shows the iPhone's until it has its own.
const PLATFORM_FALLBACKS: Record<string, string> = { android: 'ios' };

// Each device's next choice when it has no images; `null` marks the platform's base device.
const DEVICE_FALLBACKS: Record<string, Record<string, string | null>> = {
  ios: { 'iphone-duo': 'iphone', ipad: 'iphone', iphone: null },
  android: { tablet: 'phone', phone: null },
};

const PATH =
  /^onboarding\/(\d+\.\d+\.\d+)\/([^/]+)\/([^/]+)\/([^/]+)\/([a-z0-9-]+)-(dark|light)\.[a-z0-9]+$/;

type Version = [number, number, number];
const parseVersion = (version: string): Version | null => {
  const parts = version.split('.').map(Number);
  return parts.length === 3 && parts.every(Number.isInteger) ? (parts as Version) : null;
};
const compareVersions = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export const deviceChain = (platform: string, device: string): string[] => {
  const fallbacks = DEVICE_FALLBACKS[platform];
  if (!fallbacks) return [device];
  const base = Object.keys(fallbacks).find((name) => fallbacks[name] === null);
  const chain: string[] = [];
  let current: string | null | undefined = device in fallbacks ? device : base;
  while (current && !chain.includes(current)) {
    chain.push(current);
    current = fallbacks[current];
  }
  return chain;
};

export interface OnboardingRequest {
  version: string;
  platform: string;
  device: string;
  locale: string;
}

export interface ResolvedOnboarding {
  version: string;
  locale: string;
  device: string;
  // Asset paths by slide file and theme.
  images: Map<string, Partial<Record<OnboardingTheme, string>>>;
}

export function resolveOnboarding(
  request: OnboardingRequest,
  assetPaths: readonly string[],
): ResolvedOnboarding | null {
  const own = resolveForPlatform(request, assetPaths);
  if (own) return own;
  const fallback = PLATFORM_FALLBACKS[request.platform];
  if (!fallback) return null;
  const base = deviceChain(fallback, '').at(-1) ?? '';
  return resolveForPlatform({ ...request, platform: fallback, device: base }, assetPaths);
}

function resolveForPlatform(
  request: OnboardingRequest,
  assetPaths: readonly string[],
): ResolvedOnboarding | null {
  const requested = parseVersion(request.version);
  if (!requested) return null;

  // version -> "locale/platform/device" -> slide file -> theme -> path
  const folders = new Map<string, Map<string, ResolvedOnboarding['images']>>();
  for (const assetPath of assetPaths) {
    const match = PATH.exec(assetPath);
    if (!match) continue;
    const [, version, locale, platform, device, file, theme] = match;
    if (platform !== request.platform) continue;
    const byFolder = folders.get(version) ?? new Map();
    folders.set(version, byFolder);
    const folder = `${locale}/${device}`;
    const images = byFolder.get(folder) ?? new Map();
    byFolder.set(folder, images);
    images.set(file, { ...images.get(file), [theme]: assetPath });
  }

  const all = [...folders.keys()]
    .map((version) => ({ version, parsed: parseVersion(version) as Version }))
    .sort((a, b) => compareVersions(b.parsed, a.parsed));
  const upToApp = all.filter(({ parsed }) => compareVersions(parsed, requested) <= 0);
  const versions = upToApp.length ? upToApp : all.slice(-1);

  const devices = deviceChain(request.platform, request.device);
  const locales = [...new Set([request.locale, DEFAULT_ONBOARDING_LOCALE])];

  for (const { version } of versions) {
    const byFolder = folders.get(version);
    for (const device of devices) {
      for (const locale of locales) {
        const images = byFolder?.get(`${locale}/${device}`);
        if (images) return { version, locale, device, images };
      }
    }
  }
  return null;
}
