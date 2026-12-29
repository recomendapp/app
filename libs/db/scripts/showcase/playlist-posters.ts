// Gives the showcase playlists a cover, as their owners would: a 2×2 mosaic of the first titles'
// posters, or one title's backdrop. Fetched from TMDB's image CDN at seed time (no key needed);
// offline, the playlist keeps the app's placeholder.
import { inArray } from 'drizzle-orm';
import sharp from 'sharp';
import { db } from '../../src/lib/client';
import { tmdbMovieView, tmdbTvSeriesView } from '../../src/lib/schemas/tmdb';
import type { Media, ShowcasePlaylist } from '../../showcase/users';
import { uploadImage } from './storage';

const SIZE = 1024;
const CELL = SIZE / 2;
const CDN = 'https://image.tmdb.org/t/p';

type Paths = { poster: string | null; backdrop: string | null };

async function imagePaths(medias: Media[]) {
  const movieIds = medias.flatMap((m) => ('movie' in m ? [m.movie] : []));
  const tvIds = medias.flatMap((m) => ('tvSeries' in m ? [m.tvSeries] : []));
  const [movies, series] = await Promise.all([
    movieIds.length
      ? db
          .select({
            id: tmdbMovieView.id,
            poster: tmdbMovieView.posterPath,
            backdrop: tmdbMovieView.backdropPath,
          })
          .from(tmdbMovieView)
          .where(inArray(tmdbMovieView.id, movieIds))
      : [],
    tvIds.length
      ? db
          .select({
            id: tmdbTvSeriesView.id,
            poster: tmdbTvSeriesView.posterPath,
            backdrop: tmdbTvSeriesView.backdropPath,
          })
          .from(tmdbTvSeriesView)
          .where(inArray(tmdbTvSeriesView.id, tvIds))
      : [],
  ]);
  const byKey = new Map<string, Paths>([
    ...movies.map((r) => [`movie:${r.id}`, r] as const),
    ...series.map((r) => [`tv:${r.id}`, r] as const),
  ]);
  return (media: Media) =>
    byKey.get('movie' in media ? `movie:${media.movie}` : `tv:${media.tvSeries}`);
}

async function download(path: string, size: 'w500' | 'w1280') {
  const response = await fetch(`${CDN}/${size}${path}`);
  if (!response.ok) throw new Error(`TMDB image ${path}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const square = (image: Buffer, side: number) =>
  sharp(image).resize(side, side, { fit: 'cover', position: sharp.strategy.attention }).toBuffer();

async function mosaic(posters: string[]) {
  const cells = await Promise.all(
    posters.slice(0, 4).map(async (path) => square(await download(path, 'w500'), CELL)),
  );
  return sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#000' } })
    .composite(
      cells.map((input, i) => ({ input, left: (i % 2) * CELL, top: Math.floor(i / 2) * CELL })),
    )
    .webp({ quality: 80 })
    .toBuffer();
}

async function backdrop(path: string) {
  return sharp(await square(await download(path, 'w1280'), SIZE))
    .webp({ quality: 80 })
    .toBuffer();
}

/** Returns each playlist's file name to store in `playlist.poster`, by playlist id. */
export async function uploadPlaylistPosters(playlists: ShowcasePlaylist[]) {
  if (!(await fetch(CDN, { method: 'HEAD' }).catch(() => null))) {
    console.warn("Playlist covers skipped: TMDB's image CDN is unreachable.");
    return new Map<number, string>();
  }
  const pathsOf = await imagePaths(
    playlists.flatMap((p) => [
      ...p.items,
      ...(p.cover && p.cover !== 'mosaic' ? [p.cover.backdrop] : []),
    ]),
  );
  const posters = new Map<number, string>();
  await Promise.all(
    playlists.map(async (p) => {
      if (!p.cover) return;
      let image: Buffer;
      if (p.cover === 'mosaic') {
        const paths = p.items.map((item) => pathsOf(item)?.poster).filter((x): x is string => !!x);
        if (paths.length < 4)
          throw new Error(`Playlist ${p.key}: fewer than 4 posters for a mosaic`);
        image = await mosaic(paths);
      } else {
        const path = pathsOf(p.cover.backdrop)?.backdrop;
        if (!path) throw new Error(`Playlist ${p.key}: no backdrop`);
        image = await backdrop(path);
      }
      const filename = `showcase-${p.key}.webp`;
      posters.set(p.id, await uploadImage('playlist-posters', filename, image, 'image/webp'));
    }),
  );
  return posters;
}
