// Copies the TMDB rows of the titles in libs/db/showcase/selection.json from a source database
// (production, read-only) into libs/db/showcase/tmdb/<table>.json, which the showcase seed loads.
//
// Usage: SHOWCASE_SOURCE_URL=postgres://... bun libs/db/scripts/showcase/extract.ts
import fs from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import { TMDB_TABLES, tableQuery } from './tmdb-tables';
import { SHOWCASE_DIR, TMDB_DIR, writeRows } from './files';

interface Selection {
  castPerTitle: number;
  movies: number[];
  tvSeries: number[];
}

async function main() {
  const url = process.env['SHOWCASE_SOURCE_URL'];
  if (!url) throw new Error('Set SHOWCASE_SOURCE_URL to the database to extract from.');

  const selection: Selection = JSON.parse(
    fs.readFileSync(path.join(SHOWCASE_DIR, 'selection.json'), 'utf8'),
  );
  const params = [selection.movies, selection.tvSeries, selection.castPerTitle];

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query('BEGIN TRANSACTION READ ONLY');
    fs.rmSync(TMDB_DIR, { recursive: true, force: true });
    fs.mkdirSync(TMDB_DIR, { recursive: true });

    for (const spec of TMDB_TABLES) {
      const { rows } = await client.query<{ rows: unknown[] }>(tableQuery(spec), params);
      writeRows(spec.table, rows[0].rows);
      console.log(`${spec.table}: ${rows[0].rows.length}`);
    }

    const found = (table: string) =>
      new Set(
        (
          JSON.parse(fs.readFileSync(path.join(TMDB_DIR, `${table}.json`), 'utf8')) as {
            id: number;
          }[]
        ).map((row) => row.id),
      );
    const movies = found('movie');
    const series = found('tv_series');
    const missing = [
      ...selection.movies.filter((id) => !movies.has(id)).map((id) => `movie ${id}`),
      ...selection.tvSeries.filter((id) => !series.has(id)).map((id) => `TV series ${id}`),
    ];
    if (missing.length > 0) throw new Error(`Not in the source database: ${missing.join(', ')}`);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
