// Submits an App Store version for review once Apple has processed its build: waits for the build,
// attaches it to the version `eas metadata:push` prepared, and submits the version. The release
// itself stays manual (`automaticRelease: false` in apps/mobile/store.config.ts).
//
// Env: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH (.p8), ASC_APP_ID, APP_VERSION, BUILD_NUMBER.
// Runs on Node >= 22.18, which strips the types (.mts: an ES module, for the top-level await).

import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const API = 'https://api.appstoreconnect.apple.com/v1';
const PROCESSING_TIMEOUT_MS = 90 * 60 * 1000;
// Apple never processes a build in less than a few minutes: no point asking before.
const FIRST_POLL_DELAY_MS = 5 * 60 * 1000;
const POLL_INTERVAL_MS = 60 * 1000;
const SUBMITTABLE_STATES = [
  'PREPARE_FOR_SUBMISSION',
  'DEVELOPER_REJECTED',
  'REJECTED',
  'METADATA_REJECTED',
];

interface Resource {
  id: string;
  type: string;
  attributes: Record<string, unknown>;
}

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const keyId = env('ASC_KEY_ID');
const issuerId = env('ASC_ISSUER_ID');
const privateKey = createPrivateKey(readFileSync(env('ASC_KEY_PATH'), 'utf8'));
const appId = env('ASC_APP_ID');
const version = env('APP_VERSION');
const buildNumber = env('BUILD_NUMBER');

const base64url = (value: string | Buffer) => Buffer.from(value).toString('base64url');

// A fresh token per request: the wait for processing outlives the 20-minute maximum lifetime.
const token = () => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({ iss: issuerId, iat: now, exp: now + 10 * 60, aud: 'appstoreconnect-v1' }),
  );
  const signature = sign('sha256', Buffer.from(`${header}.${payload}`), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${header}.${payload}.${base64url(signature)}`;
};

async function api<T = Resource[]>(path: string, init: { method?: string; body?: unknown } = {}) {
  const response = await fetch(`${API}${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path}: ${response.status} ${await response.text()}`);
  }
  if (response.status === 204) return undefined as T;
  return ((await response.json()) as { data: T }).data;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForBuild = async () => {
  const query = new URLSearchParams({
    'filter[app]': appId,
    'filter[version]': buildNumber,
    'filter[preReleaseVersion.version]': version,
    'filter[preReleaseVersion.platform]': 'IOS',
  });
  const deadline = Date.now() + PROCESSING_TIMEOUT_MS;
  console.log(`Waiting for Apple to process build ${version} (${buildNumber})...`);
  await sleep(FIRST_POLL_DELAY_MS);
  for (;;) {
    const [build] = await api(`/builds?${query}`);
    const state = build?.attributes.processingState;
    if (state === 'VALID') return build;
    if (state === 'FAILED' || state === 'INVALID') {
      throw new Error(`Build ${version} (${buildNumber}) failed Apple's processing: ${state}`);
    }
    if (Date.now() > deadline) {
      throw new Error(`Build ${version} (${buildNumber}) still not processed: ${state ?? 'not found'}`);
    }
    console.log(`Build ${version} (${buildNumber}): ${state ?? 'not listed yet'}, waiting...`);
    await sleep(POLL_INTERVAL_MS);
  }
};

const findVersion = async () => {
  const query = new URLSearchParams({
    'filter[versionString]': version,
    'filter[platform]': 'IOS',
  });
  const [appStoreVersion] = await api(`/apps/${appId}/appStoreVersions?${query}`);
  if (!appStoreVersion) {
    throw new Error(`App Store version ${version} not found: did eas metadata:push create it?`);
  }
  return appStoreVersion;
};

// Only one review submission can be open per platform: reuse it if a previous run left one.
const openSubmission = async () => {
  const query = new URLSearchParams({
    'filter[app]': appId,
    'filter[platform]': 'IOS',
    'filter[state]': 'READY_FOR_REVIEW',
  });
  const [existing] = await api(`/reviewSubmissions?${query}`);
  if (existing) return existing;
  return api<Resource>('/reviewSubmissions', {
    method: 'POST',
    body: {
      data: {
        type: 'reviewSubmissions',
        attributes: { platform: 'IOS' },
        relationships: { app: { data: { type: 'apps', id: appId } } },
      },
    },
  });
};

const main = async () => {
  const appStoreVersion = await findVersion();
  const state = appStoreVersion.attributes.appStoreState;
  if (typeof state !== 'string' || !SUBMITTABLE_STATES.includes(state)) {
    console.log(`App Store version ${version} is ${state}: nothing to submit.`);
    return;
  }

  const build = await waitForBuild();
  await api(`/appStoreVersions/${appStoreVersion.id}/relationships/build`, {
    method: 'PATCH',
    body: { data: { type: 'builds', id: build.id } },
  });
  console.log(`Attached build ${buildNumber} to App Store version ${version}.`);

  const submission = await openSubmission();
  await api('/reviewSubmissionItems', {
    method: 'POST',
    body: {
      data: {
        type: 'reviewSubmissionItems',
        relationships: {
          reviewSubmission: { data: { type: 'reviewSubmissions', id: submission.id } },
          appStoreVersion: { data: { type: 'appStoreVersions', id: appStoreVersion.id } },
        },
      },
    },
  });
  await api(`/reviewSubmissions/${submission.id}`, {
    method: 'PATCH',
    body: { data: { type: 'reviewSubmissions', id: submission.id, attributes: { submitted: true } } },
  });
  console.log(`Submitted App Store version ${version} (${buildNumber}) for review.`);
};

await main();
