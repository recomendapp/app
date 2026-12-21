// A local stack of fictional data for store and onboarding screenshots, in place of the dev stack:
// same docker-compose.yaml, ports and credentials, but its own project and data (tmp/showcase).
//
// Usage: bun showcase <up|down|seed|reset|extract|capture>
//   up       stops the dev stack, starts the showcase, migrates and seeds it
//   down     stops the showcase and starts the dev stack again, its data untouched
//   seed     seeds the showcase again from libs/db/showcase
//   reset    deletes the showcase's data, then `up`
//   extract  refreshes libs/db/showcase/tmdb from SHOWCASE_SOURCE_URL (read-only)
//   capture  takes the onboarding and store screenshots (apps/mobile/scripts/showcase-capture.ts)
import fs from 'node:fs';
import path from 'node:path';
import { $ } from 'bun';
import { SHOWCASE_MARKER } from './marker';

const ROOT = path.resolve(import.meta.dirname, '../../../..');
const DATA_DIR = './tmp/showcase';
const PROJECT = 'recomend-showcase';
const SERVICES = ['db', 'redis', 'typesense', 'rustfs'];
const SETUP_SERVICES = ['rustfs-setup', 'assets-sync'];

$.cwd(ROOT);
const devEnv = { ...process.env };
delete devEnv['STACK_DATA_DIR'];
const showcaseEnv = { ...devEnv, STACK_DATA_DIR: DATA_DIR };

const showcase = (args: string[]) => $`docker compose -p ${PROJECT} ${args}`.env(showcaseEnv);
const dev = (args: string[]) => $`docker compose ${args}`.env(devEnv);

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} isn't set: copy .env.template to .env.`);
  return value;
};

const psql = async (query: string) =>
  (
    await showcase([
      'exec',
      '-T',
      'db',
      'psql',
      '-U',
      env('DB_USER'),
      '-d',
      env('DB_NAME'),
      '-Atc',
      query,
    ]).text()
  ).trim();

// Marks a database the showcase just created, so that the seed can tell it from the dev one.
async function markDatabase() {
  const comment = await psql(
    `SELECT coalesce(shobj_description(oid, 'pg_database'), '') FROM pg_database WHERE datname = current_database()`,
  );
  if (comment === SHOWCASE_MARKER) return;
  if ((await psql(`SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL`)) === 't') {
    throw new Error(
      `The showcase database has data but no '${SHOWCASE_MARKER}' mark: run \`bun showcase reset\`.`,
    );
  }
  await psql(`COMMENT ON DATABASE "${env('DB_NAME')}" IS '${SHOWCASE_MARKER}'`);
}

async function seed() {
  await $`bun libs/db/scripts/showcase/seed.ts`;
}

async function up() {
  await dev(['stop']);
  await showcase(['up', '-d', '--wait', ...SERVICES]);
  await showcase(['up', ...SETUP_SERVICES]);
  await markDatabase();
  await $`bunx drizzle-kit migrate --config=libs/db/drizzle.config.ts`;
  await seed();
  console.log(
    'The showcase stack is up: `bun start` serves it. `bun showcase down` brings the dev stack back.',
  );
}

async function down() {
  await showcase(['stop']);
  await dev(['up', '-d', '--wait', ...SERVICES]);
}

async function reset() {
  await showcase(['down']);
  fs.rmSync(path.join(ROOT, DATA_DIR), { recursive: true, force: true });
  await up();
}

const commands: Record<string, () => Promise<void>> = {
  up,
  down,
  seed,
  reset,
  extract: async () => {
    await $`bun libs/db/scripts/showcase/extract.ts`;
  },
  capture: async () => {
    await $`bun apps/mobile/scripts/showcase-capture.ts ${process.argv.slice(3)}`;
  },
};

const command = commands[process.argv[2] ?? ''];
if (!command) {
  console.error(`Usage: bun showcase <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
await command();
