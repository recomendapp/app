import { rewriteSystemPath } from './system-path';

const schemes = ['recomend'];

describe('rewriteSystemPath', () => {
  it('drops the locale prefix of a web link', () => {
    expect(rewriteSystemPath('https://recomend.app/fr-FR/film/12', schemes)).toBe('/film/12');
  });

  it('maps a profile link to the user route', () => {
    expect(rewriteSystemPath('https://recomend.app/en-US/@loup/films?sort=date', schemes)).toBe(
      '/user/loup/films?sort=date',
    );
  });

  it('reads the host of a custom scheme as the first segment', () => {
    expect(rewriteSystemPath('recomend://@loup', schemes)).toBe('/user/loup');
    expect(rewriteSystemPath('recomend://fr-FR/tv-series/3', schemes)).toBe('/tv-series/3');
  });

  it('rewrites a bare path', () => {
    expect(rewriteSystemPath('/fr-FR/@loup?x=1', schemes)).toBe('/user/loup?x=1');
  });

  it('leaves other schemes and app paths alone', () => {
    const devClient = 'exp+recomend://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081';
    expect(rewriteSystemPath(devClient, schemes)).toBe(devClient);
    expect(rewriteSystemPath('/film/12', schemes)).toBe('/film/12');
    expect(rewriteSystemPath('https://recomend.app/', schemes)).toBe('/');
  });
});
