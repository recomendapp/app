// Fills the showcase database: the TMDB rows of libs/db/showcase/tmdb, the reference data, then
// the fictional users of libs/db/showcase/users.ts. Replaces whatever the showcase held.
//
// Usage: bun libs/db/scripts/showcase/seed.ts   (refuses any database but the showcase's)
import { randomBytes } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import { LexoRank } from 'lexorank';
import { db } from '../../src/lib/client';
import {
  account,
  bookmark,
  follow,
  followPerson,
  logMovie,
  logMovieWatchedDate,
  logTvSeries,
  pinnedItem,
  playlist,
  playlistItem,
  playlistLike,
  playlistMember,
  playlistSaved,
  profile,
  reco,
  reviewMovie,
  reviewMovieComment,
  reviewMovieLike,
  reviewTvSeries,
  reviewTvSeriesLike,
  user,
} from '../../src/lib/schemas';
import { tmdbMovieCredit } from '../../src/lib/schemas/tmdb';
import {
  seedExploreParadisePicture,
  seedI18n,
  seedProviders,
  seedSystemConfig,
} from '../../src/lib/seed';
import { TMDB_TABLES } from './tmdb-tables';
import { readRows } from './files';
import { uploadAvatar } from './avatars';
import { SHOWCASE_MARKER } from './marker';
import {
  FOLLOWED_DIRECTORS,
  FOLLOWS,
  PINNED,
  PLAYLISTS,
  RECOS,
  REVIEW_COMMENTS,
  REVIEW_LIKES,
  REVIEWS,
  TYPICAL_RATING,
  USERS,
  WATCHING,
  WATCHLIST,
  type Media,
  type ShowcaseUser,
  type Username,
} from '../../showcase/users';

const DAY = 24 * 60 * 60 * 1000;
// New at each seed, printed at the end: the accounts are fictional, the captures sign in by code.
const showcasePassword = randomBytes(9).toString('base64url');
const now = Date.now();
// Spread through the day, so that activities of the same day don't share a timestamp.
const ago = (days: number, salt = 0) =>
  new Date(now - days * DAY - (salt % 600) * 60 * 1000).toISOString();

const hash = (key: string) => [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const ratingOf = (username: string, mediaId: number) =>
  Math.min(
    10,
    Math.max(1, TYPICAL_RATING[mediaId] + [-1, 0, 0, 1][hash(`${username}:${mediaId}`) % 4]),
  );

const mediaKey = (media: Media) =>
  'movie' in media ? `movie:${media.movie}` : `tv:${media.tvSeries}`;
const mediaColumns = (media: Media) =>
  'movie' in media
    ? { type: 'movie' as const, movieId: media.movie }
    : { type: 'tv_series' as const, tvSeriesId: media.tvSeries };

async function assertShowcaseDatabase() {
  const { rows } = await db.execute<{ comment: string | null }>(
    sql`SELECT shobj_description(oid, 'pg_database') AS comment FROM pg_database WHERE datname = current_database()`,
  );
  if (rows[0]?.comment !== SHOWCASE_MARKER) {
    throw new Error(
      `Refusing to seed: this database isn't the showcase's (no '${SHOWCASE_MARKER}' comment). Run \`bun showcase up\` first.`,
    );
  }
}

async function clear() {
  const tables = [
    ...TMDB_TABLES.map((spec) => `tmdb.${spec.table}`),
    'auth."user"',
    'public.explore',
  ];
  await db.execute(sql.raw(`TRUNCATE ${tables.join(', ')} CASCADE`));
}

async function loadTmdb() {
  for (const spec of TMDB_TABLES) {
    const rows = readRows(spec.table);
    if (rows.length === 0) continue;
    const table = sql.raw(`tmdb.${spec.table}`);
    await db.execute(
      sql`INSERT INTO ${table} OVERRIDING SYSTEM VALUE SELECT * FROM json_populate_recordset(NULL::${table}, ${JSON.stringify(rows)}::json)`,
    );
  }
  const { rows: identities } = await db.execute<{ table_name: string; column_name: string }>(
    sql`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'tmdb' AND is_identity = 'YES'`,
  );
  for (const { table_name, column_name } of identities) {
    await db.execute(
      sql.raw(
        `SELECT setval(pg_get_serial_sequence('tmdb.${table_name}', '${column_name}'), coalesce(max(${column_name}), 0) + 1, false) FROM tmdb.${table_name}`,
      ),
    );
  }
}

async function seedUsers() {
  // The API hashes with bcrypt (apps/api auth.service.ts), not better-auth's default.
  const password = await bcrypt.hash(showcasePassword, 10);
  const people = Object.values(USERS);
  const idOf = (name: Username) => USERS[name].id;

  const avatars = await Promise.all(people.map((person, i) => uploadAvatar(person.username, i)));
  await db.insert(user).values(
    people.map((person, i) => ({
      id: person.id,
      name: person.name,
      email: `${person.username}@example.com`,
      emailVerified: true,
      image: avatars[i],
      username: person.username,
      displayUsername: person.username,
      language: 'en-US',
      createdAt: ago(400, hash(person.username)),
      updatedAt: ago(400, hash(person.username)),
    })),
  );
  await db.insert(profile).values(
    people.map((person) => ({
      id: person.id,
      bio: person.bio,
      isPremium: person.isPremium ?? false,
      isPrivate: person.isPrivate ?? false,
      welcomedAt: ago(400, hash(person.username)),
    })),
  );
  await db.insert(account).values(
    people.map((person) => ({
      id: `showcase-${person.username}`,
      accountId: person.id,
      providerId: 'credential',
      userId: person.id,
      password,
      createdAt: ago(400),
      updatedAt: ago(400),
    })),
  );

  await db.insert(follow).values(
    FOLLOWS.map((f, i) => ({
      followerId: idOf(f.follower),
      followingId: idOf(f.following),
      status: f.pending ? ('pending' as const) : ('accepted' as const),
      createdAt: ago(200 - i),
    })),
  );

  const reviewDay = new Map(REVIEWS.map((r) => [`${r.user}:${mediaKey(r.media)}`, r.daysAgo]));
  const logIds = new Map<string, number>();

  for (const [name, person] of Object.entries(USERS) as [Username, ShowcaseUser][]) {
    const movies = person.movies.map((movieId, i) => {
      const at = ago(
        reviewDay.get(`${name}:movie:${movieId}`) ?? 3 + i * 5,
        hash(`${name}${movieId}`),
      );
      const rating = ratingOf(name, movieId);
      return {
        movieId,
        userId: person.id,
        rating,
        ratedAt: at,
        isLiked: rating >= 9,
        likedAt: rating >= 9 ? at : null,
        watchCount: 1,
        firstWatchedAt: at,
        lastWatchedAt: at,
        createdAt: at,
        updatedAt: at,
      };
    });
    if (movies.length) {
      const inserted = await db
        .insert(logMovie)
        .values(movies)
        .returning({ id: logMovie.id, movieId: logMovie.movieId, at: logMovie.createdAt });
      for (const row of inserted) logIds.set(`${name}:movie:${row.movieId}`, row.id);
      await db.insert(logMovieWatchedDate).values(
        inserted.map((row) => ({
          logMovieId: row.id,
          watchedDate: new Date(row.at),
          format: 'streaming' as const,
        })),
      );
    }

    const series = person.tvSeries.map((tvSeriesId, i) => {
      const at = ago(
        reviewDay.get(`${name}:tv:${tvSeriesId}`) ?? 2 + i * 6,
        hash(`${name}${tvSeriesId}`),
      );
      const rating = ratingOf(name, tvSeriesId);
      const watching = WATCHING.find((w) => w.user === name && w.tvSeries === tvSeriesId);
      return {
        tvSeriesId,
        userId: person.id,
        rating: watching ? null : rating,
        ratedAt: watching ? null : at,
        isLiked: !watching && rating >= 9,
        likedAt: !watching && rating >= 9 ? at : null,
        ...(watching ? { status: 'watching' as const } : {}),
        lastSeasonSeen: watching?.season ?? null,
        lastEpisodeSeen: watching?.episode ?? null,
        watchCount: watching ? 0 : 1,
        lastWatchedAt: at,
        createdAt: at,
        updatedAt: at,
      };
    });
    if (series.length) {
      const inserted = await db
        .insert(logTvSeries)
        .values(series)
        .returning({ id: logTvSeries.id, tvSeriesId: logTvSeries.tvSeriesId });
      for (const row of inserted) logIds.set(`${name}:tv:${row.tvSeriesId}`, row.id);
    }
  }

  const logOf = (name: Username, media: Media) => {
    const id = logIds.get(`${name}:${mediaKey(media)}`);
    if (id === undefined)
      throw new Error(`${name} has no log for ${mediaKey(media)}: add it to their titles.`);
    return id;
  };

  for (const review of REVIEWS) {
    const values = {
      id: logOf(review.user, review.media),
      title: review.title ?? null,
      body: review.body,
      createdAt: ago(review.daysAgo),
      updatedAt: ago(review.daysAgo),
    };
    await db.insert('movie' in review.media ? reviewMovie : reviewTvSeries).values(values);
  }
  for (const like of REVIEW_LIKES) {
    const values = {
      reviewId: logOf(like.review.user, like.review.media),
      userId: idOf(like.user),
      createdAt: ago(1, hash(like.user)),
    };
    await db
      .insert('movie' in like.review.media ? reviewMovieLike : reviewTvSeriesLike)
      .values(values);
  }
  for (const comment of REVIEW_COMMENTS) {
    if (!('movie' in comment.review.media))
      throw new Error('Only movie review comments are seeded.');
    await db.insert(reviewMovieComment).values({
      reviewId: logOf(comment.review.user, comment.review.media),
      userId: idOf(comment.user),
      body: comment.body,
      createdAt: ago(comment.daysAgo, hash(comment.user)),
      updatedAt: ago(comment.daysAgo, hash(comment.user)),
    });
  }

  await db.insert(reco).values(
    RECOS.map((r) => ({
      userId: idOf(r.to),
      senderId: idOf(r.from),
      comment: r.comment ?? null,
      status: 'active' as const,
      createdAt: ago(r.daysAgo, hash(r.from)),
      updatedAt: ago(r.daysAgo, hash(r.from)),
      ...mediaColumns(r.media),
    })),
  );

  await db.insert(bookmark).values(
    WATCHLIST.map((w) => ({
      userId: idOf(w.user),
      status: 'active' as const,
      createdAt: ago(w.daysAgo),
      updatedAt: ago(w.daysAgo),
      ...mediaColumns(w.media),
    })),
  );

  const playlistIds = new Map<string, number>();
  for (const p of PLAYLISTS) {
    const [created] = await db
      .insert(playlist)
      .values({
        userId: idOf(p.owner),
        title: p.title,
        description: p.description ?? null,
        visibility: p.visibility,
        createdAt: ago(p.daysAgo),
        updatedAt: ago(p.daysAgo),
      })
      .returning({ id: playlist.id });
    playlistIds.set(p.key, created.id);

    let rank = LexoRank.middle();
    await db.insert(playlistItem).values(
      p.items.map((item, i) => {
        rank = rank.genNext();
        return {
          playlistId: created.id,
          userId: idOf(p.owner),
          rank: rank.toString(),
          createdAt: ago(p.daysAgo - i * 0.5),
          updatedAt: ago(p.daysAgo - i * 0.5),
          ...mediaColumns(item),
        };
      }),
    );
    if (p.members?.length) {
      await db.insert(playlistMember).values(
        p.members.map((m) => ({
          playlistId: created.id,
          userId: idOf(m.user),
          role: m.role,
          createdAt: ago(p.daysAgo),
        })),
      );
    }
    if (p.likedBy?.length) {
      await db.insert(playlistLike).values(
        p.likedBy.map((name, i) => ({
          playlistId: created.id,
          userId: idOf(name),
          createdAt: ago(Math.max(0, p.daysAgo - 3 - i), hash(name)),
        })),
      );
    }
    if (p.savedBy?.length) {
      await db.insert(playlistSaved).values(
        p.savedBy.map((name) => ({
          playlistId: created.id,
          userId: idOf(name),
          createdAt: ago(Math.max(0, p.daysAgo - 2)),
        })),
      );
    }
  }

  let rank = LexoRank.middle();
  await db.insert(pinnedItem).values(
    PINNED.map((p) => {
      rank = rank.genNext();
      const target =
        'playlist' in p.item
          ? { type: 'playlist' as const, playlistId: playlistIds.get(p.item.playlist) }
          : mediaColumns(p.item);
      return {
        userId: idOf(p.user),
        rank: rank.toString(),
        createdAt: ago(10),
        updatedAt: ago(10),
        ...target,
      };
    }),
  );

  for (const f of FOLLOWED_DIRECTORS) {
    const directors = await db
      .select({ personId: tmdbMovieCredit.personId })
      .from(tmdbMovieCredit)
      .where(and(eq(tmdbMovieCredit.movieId, f.movie), eq(tmdbMovieCredit.job, 'Director')));
    if (directors.length) {
      await db
        .insert(followPerson)
        .values(
          directors.map((d) => ({
            userId: idOf(f.user),
            personId: d.personId,
            createdAt: ago(30),
          })),
        )
        .onConflictDoNothing();
    }
  }
}

async function refreshMaterializedViews() {
  const { rows } = await db.execute<{ name: string }>(
    sql`SELECT schemaname || '.' || matviewname AS name FROM pg_matviews WHERE schemaname IN ('public', 'tmdb')`,
  );
  for (const { name } of rows) await db.execute(sql.raw(`REFRESH MATERIALIZED VIEW ${name}`));
}

async function main() {
  await assertShowcaseDatabase();
  await clear();
  console.log('Loading the TMDB selection...');
  await loadTmdb();
  await seedI18n(db);
  await seedSystemConfig(db);
  await seedExploreParadisePicture(db);
  await seedProviders(db);
  console.log('Seeding the showcase users...');
  await seedUsers();
  await refreshMaterializedViews();
  console.log(`Showcase ready: sign in as alex@example.com / ${showcasePassword}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
