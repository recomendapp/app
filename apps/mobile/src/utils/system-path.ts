import { SupportedLocale, supportedLocales } from '@libs/i18n';

// The web's paths, as the share links and universal links carry them, mapped to the app's routes.
const toAppSegments = (segments: string[]): string[] => {
  let start = 0;
  while (start < segments.length && supportedLocales.includes(segments[start] as SupportedLocale)) {
    start++;
  }
  const rest = segments.slice(start);
  if (rest[0]?.startsWith('@')) return ['user', rest[0].slice(1), ...rest.slice(1)];
  return rest;
};

const rewritePath = (path: string): string => {
  const [pathname, query = ''] = path.split(/(?=[?#])/, 2);
  const segments = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  return '/' + toAppSegments(segments).join('/') + query;
};

export const rewriteSystemPath = (path: string, schemes: string[]): string => {
  try {
    if (path.startsWith('/')) return rewritePath(path);
    const [, scheme, rest] = /^([a-z][a-z0-9+.-]*):\/\/(.*)$/i.exec(path) ?? [];
    if (scheme === 'https' || scheme === 'http') return rewritePath(rest.replace(/^[^/?#]*/, ''));
    // Not parsed as a URL: recomend://@loup would read `@` as the end of credentials.
    if (scheme && schemes.includes(scheme)) return rewritePath(rest);
    return path;
  } catch {
    return path;
  }
};
