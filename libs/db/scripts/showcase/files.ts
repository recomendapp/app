import fs from 'node:fs';
import path from 'node:path';

export const SHOWCASE_DIR = path.resolve(import.meta.dirname, '../../showcase');
export const TMDB_DIR = path.join(SHOWCASE_DIR, 'tmdb');

// One row per line, so that a change to the selection diffs row by row.
export const writeRows = (table: string, rows: unknown[]) => {
  const body = rows.map((row) => `  ${JSON.stringify(row)}`).join(',\n');
  fs.writeFileSync(path.join(TMDB_DIR, `${table}.json`), rows.length ? `[\n${body}\n]\n` : '[]\n');
};

export const readRows = (table: string): unknown[] =>
  JSON.parse(fs.readFileSync(path.join(TMDB_DIR, `${table}.json`), 'utf8'));
