// The TMDB rows the showcase keeps, table by table, in insertion order (parents first).
// Every query runs with $1 = movie ids, $2 = TV series ids, $3 = number of leading cast members.

const LANGUAGES = `('en', 'fr')`;

const MOVIE_CREDITS = `
  SELECT c.id FROM tmdb.movie_credit c
  WHERE c.movie_id = ANY($1) AND (
    c.job = 'Director'
    OR EXISTS (SELECT 1 FROM tmdb.movie_role r WHERE r.credit_id = c.id AND r."order" < $3)
  )`;

const TV_CREDITS = `
  SELECT c.id FROM tmdb.tv_series_credit c
  WHERE c.tv_series_id = ANY($2) AND (
    c.job IN ('Director', 'Creator')
    OR EXISTS (SELECT 1 FROM tmdb.tv_series_role r WHERE r.credit_id = c.id AND r."order" < $3)
  )`;

const PERSONS = `
  SELECT person_id FROM tmdb.movie_credit WHERE id IN (${MOVIE_CREDITS})
  UNION SELECT person_id FROM tmdb.tv_series_credit WHERE id IN (${TV_CREDITS})`;

const SEASONS = `SELECT id FROM tmdb.tv_season WHERE tv_series_id = ANY($2)`;

const COMPANIES = `
  SELECT company_id FROM tmdb.movie_production_company WHERE movie_id = ANY($1)
  UNION SELECT company_id FROM tmdb.tv_series_production_company WHERE tv_series_id = ANY($2)`;

const NETWORKS = `SELECT network_id FROM tmdb.tv_series_network WHERE tv_series_id = ANY($2)`;

const COLLECTIONS = `SELECT belongs_to_collection FROM tmdb.movie WHERE id = ANY($1)`;

// The views fall back to the title's original language when a translation is empty.
const movieLanguage = (column: string) =>
  `(${column} IN ${LANGUAGES} OR ${column} = (SELECT original_language FROM tmdb.movie m WHERE m.id = t.movie_id))`;
const seriesLanguage = (column: string, seriesId = 't.tv_series_id') =>
  `(${column} IN ${LANGUAGES} OR ${column} = (SELECT original_language FROM tmdb.tv_series s WHERE s.id = ${seriesId}))`;

// The best-rated images of each kind and language: enough for the views to pick from.
const topImages = (parent: string, languageFilter: string, perGroup = 2) => `
  id IN (
    SELECT id FROM (
      SELECT t.id, row_number() OVER (
        PARTITION BY t.${parent}, t.type, coalesce(t.iso_639_1, '')
        ORDER BY t.vote_average DESC NULLS LAST, t.id
      ) AS rank
      FROM tmdb.%TABLE% t
      WHERE ${languageFilter}
    ) ranked WHERE rank <= ${perGroup}
  )`;

export interface TableSpec {
  table: string;
  where?: string;
  // Replaces `t.*` when a column must be adjusted, e.g. a reference to a row left out.
  select?: string;
}

export const TMDB_TABLES: TableSpec[] = [
  { table: 'gender' },
  { table: 'country' },
  { table: 'language' },
  { table: 'department' },
  { table: 'department_translation' },
  { table: 'job' },
  { table: 'job_translation' },
  { table: 'genre' },
  { table: 'genre_translation' },
  {
    table: 'keyword',
    where: `id IN (SELECT keyword_id FROM tmdb.movie_keyword WHERE movie_id = ANY($1)
      UNION SELECT keyword_id FROM tmdb.tv_series_keyword WHERE tv_series_id = ANY($2))`,
  },
  {
    table: 'company',
    where: `id IN (${COMPANIES})`,
    select: `t.id, t.name, t.description, t.headquarters, t.homepage, t.origin_country,
      CASE WHEN t.parent_company IN (${COMPANIES}) THEN t.parent_company END AS parent_company`,
  },
  { table: 'company_image', where: `company_id IN (${COMPANIES})` },
  { table: 'network', where: `id IN (${NETWORKS})` },
  { table: 'network_image', where: `network_id IN (${NETWORKS})` },
  { table: 'collection', where: `id IN (${COLLECTIONS})` },
  {
    table: 'collection_translation',
    where: `collection_id IN (${COLLECTIONS}) AND iso_639_1 IN ${LANGUAGES}`,
  },
  {
    table: 'collection_image',
    where: topImages(
      'collection_id',
      `t.collection_id IN (${COLLECTIONS}) AND (t.iso_639_1 IS NULL OR t.iso_639_1 IN ${LANGUAGES})`,
    ),
  },

  { table: 'movie', where: `id = ANY($1)` },
  { table: 'movie_translation', where: `movie_id = ANY($1) AND ${movieLanguage('t.iso_639_1')}` },
  {
    table: 'movie_image',
    where: topImages(
      'movie_id',
      `t.movie_id = ANY($1) AND (t.iso_639_1 IS NULL OR ${movieLanguage('t.iso_639_1')})`,
    ),
  },
  {
    table: 'movie_video',
    where: `movie_id = ANY($1) AND iso_639_1 IN ${LANGUAGES} AND type IN ('Trailer', 'Teaser')`,
  },
  { table: 'movie_genre', where: `movie_id = ANY($1)` },
  { table: 'movie_keyword', where: `movie_id = ANY($1)` },
  { table: 'movie_external_id', where: `movie_id = ANY($1)` },
  { table: 'movie_origin_country', where: `movie_id = ANY($1)` },
  { table: 'movie_production_company', where: `movie_id = ANY($1)` },
  { table: 'movie_production_country', where: `movie_id = ANY($1)` },
  { table: 'movie_release_date', where: `movie_id = ANY($1)` },
  { table: 'movie_spoken_language', where: `movie_id = ANY($1)` },

  { table: 'tv_series', where: `id = ANY($2)` },
  {
    table: 'tv_series_translation',
    where: `tv_series_id = ANY($2) AND ${seriesLanguage('t.iso_639_1')}`,
  },
  {
    table: 'tv_series_image',
    where: topImages(
      'tv_series_id',
      `t.tv_series_id = ANY($2) AND (t.iso_639_1 IS NULL OR ${seriesLanguage('t.iso_639_1')})`,
    ),
  },
  {
    table: 'tv_series_video',
    where: `tv_series_id = ANY($2) AND iso_639_1 IN ${LANGUAGES} AND type IN ('Trailer', 'Teaser')`,
  },
  { table: 'tv_series_genre', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_keyword', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_external_id', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_content_rating', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_language', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_spoken_language', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_origin_country', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_production_company', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_production_country', where: `tv_series_id = ANY($2)` },
  { table: 'tv_series_network', where: `tv_series_id = ANY($2)` },
  { table: 'tv_season', where: `tv_series_id = ANY($2)` },
  {
    table: 'tv_season_translation',
    where: `tv_season_id IN (${SEASONS}) AND ${seriesLanguage(
      't.iso_639_1',
      '(SELECT tv_series_id FROM tmdb.tv_season se WHERE se.id = t.tv_season_id)',
    )}`,
  },
  { table: 'tv_episode', where: `tv_season_id IN (${SEASONS})` },

  { table: 'person', where: `id IN (${PERSONS})` },
  { table: 'person_translation', where: `person_id IN (${PERSONS}) AND iso_639_1 IN ${LANGUAGES}` },
  { table: 'person_external_id', where: `person_id IN (${PERSONS})` },
  {
    table: 'person_image',
    where: `id IN (
      SELECT id FROM (
        SELECT t.id, row_number() OVER (PARTITION BY t.person_id ORDER BY t.vote_average DESC NULLS LAST, t.id) AS rank
        FROM tmdb.person_image t WHERE t.person_id IN (${PERSONS})
      ) ranked WHERE rank <= 2
    )`,
  },
  { table: 'movie_credit', where: `id IN (${MOVIE_CREDITS})` },
  { table: 'movie_role', where: `credit_id IN (${MOVIE_CREDITS})` },
  { table: 'tv_series_credit', where: `id IN (${TV_CREDITS})` },
  { table: 'tv_series_role', where: `credit_id IN (${TV_CREDITS})` },
  {
    table: 'tv_season_credit',
    where: `credit_id IN (${TV_CREDITS}) AND tv_season_id IN (${SEASONS})`,
  },
  {
    table: 'tv_episode_credit',
    where: `credit_id IN (${TV_CREDITS})
      AND tv_episode_id IN (SELECT id FROM tmdb.tv_episode WHERE tv_season_id IN (${SEASONS}))`,
  },
];

export const tableQuery = (spec: TableSpec): string => {
  const where = (spec.where ?? 'TRUE').replaceAll('%TABLE%', spec.table);
  return `SELECT coalesce(json_agg(kept ORDER BY kept::text), '[]'::json) AS rows
    FROM (SELECT ${spec.select ?? 't.*'} FROM tmdb.${spec.table} t WHERE ${where}) kept
    WHERE $1::bigint[] IS NOT NULL AND $2::bigint[] IS NOT NULL AND $3::int IS NOT NULL`;
};
