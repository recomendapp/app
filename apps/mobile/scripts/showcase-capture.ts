// Captures the app on the showcase stack, for the onboarding tour and the store listings:
//   --version  frames them into libs/assets/static/onboarding/<version>/en-US/<platform>/<device>/
//              <slide>-dark.webp, for the release Release Please's pull request names
//   --store    lays them out under the onboarding texts, in English and French, into
//              apps/mobile/store/apple/screenshot/ and store/google/<locale>/images/
//
// Usage: bun showcase capture [--version <x.y.z>] [--store] [--platform ios|android] [--build]
//   --build    rebuilds the app; otherwise the last capture build is reused
//
// Needs `bun showcase up`, Maestro, Xcode and the Android SDK. Everything runs against
// localhost: the script serves the API itself, with its public URLs pointing there.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { parseArgs } from 'node:util';
import { $ } from 'bun';
import sharp from 'sharp';
import { Client } from 'pg';
import Colors from '../src/constants/Colors';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const MOBILE = path.join(ROOT, 'apps/mobile');
const SIGN_IN_FLOW = path.join(MOBILE, '.maestro/showcase/sign-in.yaml');
const CAPTURE_FLOW = path.join(MOBILE, '.maestro/showcase/capture.yaml');
const OUTPUT = path.join(MOBILE, '.maestro/showcase/output');
const APP_ID = 'com.recomend.app';
// Its own port, so that `bun start` can keep running alongside.
const API_PORT = 19101;
// Serves the flow the sign-in code the API just stored (apps/mobile/.maestro/showcase/otp.js).
const OTP_PORT = 19102;
const SLIDES = ['home', 'tracking', 'recos', 'playlists', 'feed', 'social-sharing'];
// The onboarding images are English only; the store listings are in English and French.
const ONBOARDING_LOCALE = 'en-US';
const STORE_LOCALES = ['en-US', 'fr-FR'];
const STORE_DEVICES = ['iphone', 'ipad', 'iphone-duo', 'phone'];

interface Frame {
  width: number;
  bezel: number;
  radius: number;
  camera?: 'island' | 'hole';
}

interface Capture {
  locale: string;
  platform: string;
  device: string;
  frame: Frame;
  // The slides' screenshots, as <slide>.png.
  dir: string;
}

interface IosDevice {
  device: string;
  type: string;
  frame: Frame;
}

// One simulator per onboarding device: its own screen format, its own images.
const IOS_DEVICES: IosDevice[] = [
  {
    device: 'iphone',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro-Max',
    frame: { width: 960, bezel: 24, radius: 0.125, camera: 'island' },
  },
  {
    device: 'ipad',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPad-Pro-13-inch-M5-12GB',
    frame: { width: 1200, bezel: 36, radius: 0.03 },
  },
  {
    device: 'iphone-duo',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPhone-Duo',
    frame: { width: 1080, bezel: 24, radius: 0.08 },
  },
];

const ANDROID_FRAME: Frame = { width: 960, bezel: 24, radius: 0.1, camera: 'hole' };
const ANDROID_AVD = process.env['SHOWCASE_ANDROID_AVD'] ?? 'Medium_Phone_API_37.0';
const SDK =
  process.env['ANDROID_HOME'] ?? path.join(process.env['HOME'] ?? '', 'Library/Android/sdk');
const ADB = path.join(SDK, 'platform-tools/adb');

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    version: { type: 'string' },
    platform: { type: 'string' },
    store: { type: 'boolean', default: false },
    build: { type: 'boolean', default: false },
  },
});
const version = values.version;
if ((!version && !values.store) || (version && !/^\d+\.\d+\.\d+$/.test(version))) {
  console.error(
    'Usage: bun showcase capture [--version <x.y.z>] [--store] [--platform ios|android] [--build]',
  );
  process.exit(1);
}
const platforms = values.platform ? [values.platform] : ['ios', 'android'];
const locales = [
  ...new Set([...(version ? [ONBOARDING_LOCALE] : []), ...(values.store ? STORE_LOCALES : [])]),
];
// The devices a locale needs: every one for the onboarding, the store's for the store only.
const needs = (locale: string, device: string) =>
  (version !== undefined && locale === ONBOARDING_LOCALE) ||
  (values.store && STORE_DEVICES.includes(device));

const log = (message: string) =>
  console.log(`\x1b[2m${new Date().toLocaleTimeString()}\x1b[0m ${message}`);

// Reads a dotenv file into an object, without touching process.env.
const readEnv = (file: string): Record<string, string> =>
  Object.fromEntries(
    fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .map((line) => /^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => [match[1], match[2]]),
  );

// 127.0.0.1 rather than localhost: the API validates URLs (avatars) against a top-level domain,
// which an IP address doesn't need.
const toLocalhost = (url: string | undefined) => {
  if (!url) return undefined;
  const parsed = new URL(url);
  parsed.hostname = '127.0.0.1';
  return parsed.toString().replace(/\/$/, '');
};

// ---------------------------------------------------------------------------------------------
// The API, serving the showcase with every public URL on localhost (simulators reach it there,
// the emulator through adb reverse).
async function startApi(): Promise<{ api: ChildProcess; ports: number[] }> {
  if (
    await fetch(`http://localhost:${API_PORT}/`).then(
      () => true,
      () => false,
    )
  ) {
    throw new Error(`Port ${API_PORT} is taken: is another capture running?`);
  }
  const apiEnv = readEnv(path.join(ROOT, 'apps/api/.env'));
  const assetsBaseUrl = toLocalhost(apiEnv['ASSETS_BASE_URL']);
  const s3PublicEndpoint = toLocalhost(apiEnv['S3_PUBLIC_ENDPOINT'] ?? apiEnv['S3_ENDPOINT']);
  const ports = [
    API_PORT,
    ...[assetsBaseUrl, s3PublicEndpoint].flatMap((url) => (url ? [Number(new URL(url).port)] : [])),
  ];

  log('Starting the API on localhost...');
  await $`bunx nx run api:build`.cwd(ROOT).quiet();
  // The built API, without the watcher `nx serve` would add: it writes into the same dist as `bun start`.
  const api = spawn(
    'bun',
    ['--env-file=../../.env', '--env-file=.env', '../../dist/apps/api/main.js'],
    {
      cwd: path.join(ROOT, 'apps/api'),
      detached: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        PORT: String(API_PORT),
        API_URL: `http://localhost:${API_PORT}`,
        ...(assetsBaseUrl && { ASSETS_BASE_URL: assetsBaseUrl }),
        ...(s3PublicEndpoint && { S3_PUBLIC_ENDPOINT: s3PublicEndpoint }),
      },
    },
  );
  const deadline = Date.now() + 5 * 60 * 1000;
  while (
    !(await fetch(`http://localhost:${API_PORT}/`).then(
      (r) => r.ok,
      () => false,
    ))
  ) {
    if (Date.now() > deadline || api.exitCode !== null) throw new Error('The API did not start.');
    await Bun.sleep(2000);
  }
  return { api, ports: [...new Set(ports)] };
}

const stopProcessGroup = (child: ChildProcess) => {
  if (child.pid && child.exitCode === null) {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      // Already gone.
    }
  }
};

const buildEnv = {
  ...process.env,
  APP_VARIANT: 'development',
  EXPO_PUBLIC_API_URL: `http://localhost:${API_PORT}`,
  EXPO_PUBLIC_SKIP_ONBOARDING: 'true',
  EXPO_PUBLIC_DISABLE_AUTO_PLAY: 'true',
  SHOWCASE_BUILD: 'true',
  SENTRY_DISABLE_AUTO_UPLOAD: 'true',
};

const findFiles = (dir: string, match: (name: string) => boolean): string[] =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? findFiles(full, match) : match(entry.name) ? [full] : [];
      })
    : [];

// The failed command and its screenshot, from Maestro's own report.
function maestroFailure(reports: string): string {
  const [commandsFile] = findFiles(reports, (name) => name === 'commands.json').sort(
    (a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs,
  );
  if (!commandsFile) return 'no report';
  const commands = JSON.parse(fs.readFileSync(commandsFile, 'utf8')) as {
    command: Record<string, unknown>;
    metadata?: { status?: string; error?: { message?: string } };
  }[];
  const failed = commands.find((c) => c.metadata?.status === 'FAILED');
  const screenshots = path.join(path.dirname(commandsFile), 'screenshots');
  return `${failed?.metadata?.error?.message ?? 'unknown error'} (screenshots: ${screenshots})`;
}

// One sign-in at a time across every device: all sign in as Alex, and each new code voids the last.
let signInQueue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T>(task: () => Promise<T>): Promise<T> => {
  const run = signInQueue.then(task);
  signInQueue = run.catch(() => undefined);
  return run;
};

async function maestro(device: string, flow: string, out: string) {
  const reports = path.join(out, '.maestro', path.basename(flow, '.yaml'));
  const run =
    await $`maestro --device ${device} test ${flow} -e OTP_URL=http://localhost:${OTP_PORT}/otp --test-output-dir ${reports}`
      .cwd(out)
      .quiet()
      .nothrow();
  fs.appendFileSync(path.join(out, 'maestro.log'), `${run.stdout}${run.stderr}`);
  if (run.exitCode !== 0)
    throw new Error(`Maestro failed on ${device}: ${maestroFailure(reports)}`);
  return reports;
}

// Signs each device in, one at a time, then captures on all of them at once. Each device writes
// its screenshots into its own folder, named by slide.
async function runMaestro(devices: string[], dir: string) {
  await Promise.all(
    devices.map(async (device) => {
      const out = path.join(dir, device.replace(/[^a-zA-Z0-9-]/g, '_'));
      fs.rmSync(out, { recursive: true, force: true });
      fs.mkdirSync(out, { recursive: true });
      await oneAtATime(() => maestro(device, SIGN_IN_FLOW, out));
      const reports = await maestro(device, CAPTURE_FLOW, out);
      // Maestro keeps the flow's screenshots in its report: <reports>/<run>/capture/takeScreenshot.
      for (const shot of findFiles(reports, (name) => name.endsWith('.png'))) {
        if (path.basename(path.dirname(shot)) === 'takeScreenshot')
          fs.copyFileSync(shot, path.join(out, path.basename(shot)));
      }
    }),
  );
}

// ---------------------------------------------------------------------------------------------
// iOS: dedicated simulators, in English, dark, the status bar at 9:41.
const simctl = (...args: string[]) => $`xcrun simctl ${args}`.quiet();

async function iosSimulator(device: IosDevice, locale: string): Promise<string> {
  const name = `Recomend Showcase ${device.device}`;
  const { devices } = JSON.parse(await simctl('list', 'devices', 'available', '-j').text()) as {
    devices: Record<string, { name: string; udid: string }[]>;
  };
  let udid = Object.values(devices)
    .flat()
    .find((d) => d.name === name)?.udid;
  if (!udid) {
    const { runtimes } = JSON.parse(await simctl('list', 'runtimes', 'available', '-j').text()) as {
      runtimes: {
        identifier: string;
        version: string;
        supportedDeviceTypes: { identifier: string }[];
      }[];
    };
    const runtime = runtimes
      .filter((r) => r.supportedDeviceTypes.some((t) => t.identifier === device.type))
      .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))[0];
    if (!runtime)
      throw new Error(`No simulator runtime supports ${device.type}: install it from Xcode.`);
    udid = (await simctl('create', name, device.type, runtime.identifier).text()).trim();
  }
  await $`xcrun simctl boot ${udid}`.quiet().nothrow();
  await simctl('bootstatus', udid, '-b');
  const languages = await $`xcrun simctl spawn ${udid} defaults read -g AppleLanguages`
    .quiet()
    .nothrow()
    .text();
  if (languages.match(/[\w-]+/)?.[0] !== locale) {
    await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLanguages', '-array', locale);
    await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLocale', locale.replace('-', '_'));
    await simctl('shutdown', udid);
    await simctl('boot', udid);
    await simctl('bootstatus', udid, '-b');
  }
  await simctl('ui', udid, 'appearance', 'dark');
  // Full battery, not charging: a charging one turns green.
  await simctl(
    'status_bar',
    udid,
    'override',
    '--time',
    '9:41',
    '--dataNetwork',
    'wifi',
    '--wifiBars',
    '3',
    '--cellularMode',
    'active',
    '--cellularBars',
    '4',
    '--batteryState',
    'discharging',
    '--batteryLevel',
    '100',
  );
  return udid;
}

let iosBuild: Promise<string> | undefined;
const buildIos = () => (iosBuild ??= buildIosOnce());

async function buildIosOnce(): Promise<string> {
  const derivedData = path.join(MOBILE, 'ios/build/showcase');
  const findApp = () => {
    const products = path.join(derivedData, 'Build/Products/Release-iphonesimulator');
    const app = fs.existsSync(products)
      ? fs.readdirSync(products).find((f) => f.endsWith('.app'))
      : undefined;
    return app ? path.join(products, app) : undefined;
  };
  const existing = findApp();
  if (existing && !values.build) return existing;

  log('Building the iOS app in Release (long the first time)...');
  await $`npx expo prebuild --platform ios`.cwd(MOBILE).env(buildEnv).quiet();
  const workspace = fs
    .readdirSync(path.join(MOBILE, 'ios'))
    .find((f) => f.endsWith('.xcworkspace'));
  if (!workspace) throw new Error('No Xcode workspace after prebuild.');
  const scheme = workspace.replace('.xcworkspace', '');
  await $`xcodebuild -workspace ${path.join('ios', workspace)} -scheme ${scheme} -configuration Release -sdk iphonesimulator -destination ${'generic/platform=iOS Simulator'} -derivedDataPath ${derivedData} build`
    .cwd(MOBILE)
    .env(buildEnv)
    .quiet();
  const app = findApp();
  if (!app) throw new Error('The iOS build produced no app.');
  return app;
}

async function captureIos(dir: string, locale: string): Promise<Capture[]> {
  const devices = IOS_DEVICES.filter((d) => needs(locale, d.device));
  if (devices.length === 0) return [];
  const [app, udids] = await Promise.all([
    buildIos(),
    Promise.all(devices.map((d) => iosSimulator(d, locale))),
  ]);
  for (const udid of udids) {
    await simctl('install', udid, app);
    // The session lives in the keychain, which survives a clean install.
    await simctl('keychain', udid, 'reset');
  }
  log(`Capturing on ${devices.map((d) => d.device).join(', ')} in ${locale}...`);
  await runMaestro(udids, dir);
  return devices.map((device, i) => ({
    locale,
    platform: 'ios',
    device: device.device,
    frame: device.frame,
    dir: path.join(dir, udids[i].replace(/[^a-zA-Z0-9-]/g, '_')),
  }));
}

// ---------------------------------------------------------------------------------------------
// Android: one emulator, dark, the demo status bar at 9:41; localhost forwarded to this machine.
const adb = (serial: string, ...args: string[]) => $`${ADB} -s ${serial} ${args}`.quiet();

async function androidEmulator(ports: number[]): Promise<string> {
  const running = async () => {
    const lines = (await $`${ADB} devices`.quiet().text()).split('\n');
    for (const serial of lines
      .map((l) => l.split('\t')[0])
      .filter((s) => s.startsWith('emulator-'))) {
      const name = (await $`${ADB} -s ${serial} emu avd name`.quiet().nothrow().text())
        .split('\n')[0]
        .trim();
      if (name === ANDROID_AVD) return serial;
    }
    return undefined;
  };
  let serial = await running();
  if (!serial) {
    log(`Starting the ${ANDROID_AVD} emulator...`);
    spawn(
      path.join(SDK, 'emulator/emulator'),
      ['-avd', ANDROID_AVD, '-no-boot-anim', '-no-snapshot-save'],
      {
        detached: true,
        stdio: 'ignore',
      },
    ).unref();
    const deadline = Date.now() + 3 * 60 * 1000;
    while (!(serial = await running())) {
      if (Date.now() > deadline) throw new Error(`The ${ANDROID_AVD} emulator did not start.`);
      await Bun.sleep(2000);
    }
  }
  while (
    (await adb(serial, 'shell', 'getprop', 'sys.boot_completed').nothrow().text()).trim() !== '1'
  ) {
    await Bun.sleep(2000);
  }
  for (const port of ports) await adb(serial, 'reverse', `tcp:${port}`, `tcp:${port}`);
  await adb(serial, 'shell', 'cmd', 'uimode', 'night', 'yes');
  // System animations on: without them, some of the app's own (the film poster's) never end.
  for (const scale of [
    'window_animation_scale',
    'transition_animation_scale',
    'animator_duration_scale',
  ]) {
    await adb(serial, 'shell', 'settings', 'put', 'global', scale, '1');
  }
  await adb(serial, 'shell', 'settings', 'put', 'global', 'sysui_demo_allowed', '1');
  const demo = (command: string, extras: string[] = []) =>
    adb(
      serial as string,
      'shell',
      'am',
      'broadcast',
      '-a',
      'com.android.systemui.demo',
      '-e',
      'command',
      command,
      ...extras,
    );
  await demo('enter');
  await demo('clock', ['-e', 'hhmm', '0941']);
  await demo('battery', ['-e', 'level', '100', '-e', 'plugged', 'false']);
  // `fully`: connected, without the "no internet" mark.
  await demo('network', [
    '-e',
    'wifi',
    'show',
    '-e',
    'level',
    '4',
    '-e',
    'fully',
    'true',
    '-e',
    'mobile',
    'hide',
  ]);
  // The demo mode leaves the system's own notifications (Safety Center, Settings...) on show.
  const notifications = (await adb(serial, 'shell', 'cmd', 'notification', 'list').text())
    .split('\n')
    .filter(Boolean);
  // Quoted: the keys hold `|`, which the device's shell would read as pipes.
  for (const key of notifications) {
    await adb(
      serial,
      'shell',
      `cmd notification snooze --for ${24 * 3600 * 1000} '${key}'`,
    ).nothrow();
  }
  await demo('notifications', ['-e', 'visible', 'false']);
  await demo('status', [
    '-e',
    'volume',
    'hide',
    '-e',
    'bluetooth',
    'hide',
    '-e',
    'location',
    'hide',
    '-e',
    'alarm',
    'hide',
    '-e',
    'sync',
    'hide',
    '-e',
    'tty',
    'hide',
    '-e',
    'eri',
    'hide',
    '-e',
    'mute',
    'hide',
    '-e',
    'speakerphone',
    'hide',
    '-e',
    'managed_profile',
    'hide',
  ]);
  return serial;
}

let androidBuild: Promise<string> | undefined;
const buildAndroid = () => (androidBuild ??= buildAndroidOnce());

async function buildAndroidOnce(): Promise<string> {
  const apk = path.join(MOBILE, 'android/app/build/outputs/apk/release/app-release.apk');
  if (fs.existsSync(apk) && !values.build) return apk;
  log('Building the Android app in Release (long the first time)...');
  await $`npx expo prebuild --platform android`.cwd(MOBILE).env(buildEnv).quiet();
  // The emulator's architecture only, and more memory than prebuild's 2 GB, which Gradle runs out of.
  await $`./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a ${'-Dorg.gradle.jvmargs=-Xmx6g -XX:MaxMetaspaceSize=1g'}`
    .cwd(path.join(MOBILE, 'android'))
    .env(buildEnv)
    .quiet();
  return apk;
}

async function captureAndroid(dir: string, ports: number[], locale: string): Promise<Capture[]> {
  if (!needs(locale, 'phone')) return [];
  const [apk, serial] = await Promise.all([buildAndroid(), androidEmulator(ports)]);
  await adb(serial, 'uninstall', APP_ID).nothrow();
  await adb(serial, 'install', apk);
  // Before the account's, the app starts in the device's language, and keeps what it fetched then.
  await adb(serial, 'shell', 'cmd', 'locale', 'set-device-locale', locale);
  log(`Capturing on the Android phone in ${locale}...`);
  await runMaestro([serial], dir);
  return [
    {
      locale,
      platform: 'android',
      device: 'phone',
      frame: ANDROID_FRAME,
      dir: path.join(dir, serial),
    },
  ];
}

// ---------------------------------------------------------------------------------------------
// The capture in a drawn device frame on a transparent canvas, `width` wide, and where its screen
// sits in it.
async function mockup(input: string, spec: Frame, width = spec.width) {
  const { width: inputWidth = 0, height: inputHeight = 0 } = await sharp(input).metadata();
  const bezel = Math.round((spec.bezel * width) / spec.width);
  const screenWidth = width - 2 * bezel;
  const screenHeight = Math.round((screenWidth / inputWidth) * inputHeight);
  const canvas = { width, height: screenHeight + 2 * bezel };
  const radius = Math.round(screenWidth * spec.radius);
  const stroke = Math.max(2, Math.round((4 * width) / spec.width));
  const svg = (body: string, w = canvas.width, h = canvas.height) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

  const screen = await sharp(input)
    .resize(screenWidth, screenHeight)
    .composite([
      {
        input: svg(
          `<rect width="${screenWidth}" height="${screenHeight}" rx="${radius}"/>`,
          screenWidth,
          screenHeight,
        ),
        blend: 'dest-in',
      },
    ])
    .png()
    .toBuffer();
  const cx = canvas.width / 2;
  const camera =
    spec.camera === 'island'
      ? `<rect x="${cx - screenWidth * 0.143}" y="${bezel + screenWidth * 0.026}" width="${screenWidth * 0.286}" height="${screenWidth * 0.084}" rx="${screenWidth * 0.042}"/>`
      : spec.camera === 'hole'
        ? `<circle cx="${cx}" cy="${bezel + screenWidth * 0.04}" r="${screenWidth * 0.022}"/>`
        : '';

  const data = await sharp({
    create: { ...canvas, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      {
        input: svg(
          `<rect x="${stroke / 2}" y="${stroke / 2}" width="${canvas.width - stroke}" height="${canvas.height - stroke}" rx="${radius + bezel}" fill="#0b0b0c" stroke="#4a4a4f" stroke-width="${stroke}"/>`,
        ),
        left: 0,
        top: 0,
      },
      { input: screen, left: bezel, top: bezel },
      { input: svg(camera), left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
  return { data, ...canvas, screenTop: bezel, screenHeight };
}

// The onboarding image: the mockup as WebP.
async function frame(input: string, output: string, spec: Frame) {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  await sharp((await mockup(input, spec)).data)
    .webp({ quality: 78, alphaQuality: 90, effort: 6, smartSubsample: true })
    .toFile(output);
}

// ---------------------------------------------------------------------------------------------
// Store screenshots: the slide's onboarding text above the framed capture, cut above its tab bar,
// on the app's background, at the sizes each store asks.
interface StoreTarget {
  device: string;
  width: number;
  height: number;
  // Where the tab bar starts, as a share of the capture's height; the iPad and the iPhone Duo
  // (tabs at the top, on the side) show seven eighths of themselves instead.
  tabsFrom?: number;
  path: (locale: string, n: number) => string;
}

const STORE_TARGETS: StoreTarget[] = [
  ...(['APP_IPHONE_67', 'APP_IPHONE_65'] as const).map((type) => ({
    device: 'iphone',
    ...(type === 'APP_IPHONE_67' ? { width: 1320, height: 2868 } : { width: 1284, height: 2778 }),
    tabsFrom: 0.91,
    path: (locale: string, n: number) =>
      `store/apple/screenshot/${locale}/${type}/screenshot_${n}.jpg`,
  })),
  {
    device: 'ipad',
    width: 2064,
    height: 2752,
    path: (locale, n) =>
      `store/apple/screenshot/${locale}/APP_IPAD_PRO_3GEN_129/screenshot_${n}.jpg`,
  },
  // Its outer display only: the simulator doesn't unfold. App Store Connect's API reference doesn't
  // list this display type yet, so store.config.ts leaves it out until it does.
  {
    device: 'iphone-duo',
    width: 1398,
    height: 2034,
    path: (locale, n) => `store/apple/screenshot/${locale}/APP_IPHONE_DUO/screenshot_${n}.jpg`,
  },
  {
    device: 'phone',
    width: 1080,
    height: 1920,
    tabsFrom: 0.885,
    path: (locale, n) => `store/google/${locale}/images/phoneScreenshots/${n}_${locale}.jpg`,
  },
];

const hslToHex = (hsl: string) => {
  const [h, s, l] = (hsl.match(/[\d.]+/g) ?? []).map(Number);
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};
const BACKGROUND = hslToHex(Colors.dark.background);
const FOREGROUND = hslToHex(Colors.dark.foreground);

// Wraps on an average glyph width into as few lines as fit, cut where the longest line is
// shortest, so no word is left alone on the last one.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const best = (from: number, count: number): string[] => {
    if (count === 1) return [words.slice(from).join(' ')];
    let choice: { lines: string[]; longest: number } | undefined;
    for (let to = from + 1; to <= words.length - count + 1; to++) {
      const lines = [words.slice(from, to).join(' '), ...best(to, count - 1)];
      const longest = Math.max(...lines.map((line) => line.length));
      if (!choice || longest < choice.longest) choice = { lines, longest };
    }
    return choice?.lines ?? [];
  };
  for (let count = 1; count < words.length; count++) {
    const lines = best(0, count);
    if (Math.max(...lines.map((line) => line.length)) <= maxChars) return lines;
  }
  return words;
}

function captionLayout(target: StoreTarget, caption: string) {
  const fontSize = Math.round(Math.min(target.width * 0.068, target.height * 0.042));
  const margin = Math.round(target.width * 0.08);
  return {
    fontSize,
    lineHeight: Math.round(fontSize * 1.16),
    lines: wrap(caption, Math.floor((target.width - 2 * margin) / (fontSize * 0.5))),
  };
}

let captionBinary: Promise<string> | undefined;
const captionRenderer = () =>
  (captionBinary ??= (async () => {
    const binary = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'showcase-')), 'caption');
    await $`swiftc -O ${path.join(MOBILE, 'scripts/showcase-caption.swift')} -o ${binary}`.quiet();
    return binary;
  })());

async function renderCaption(width: number, layout: ReturnType<typeof captionLayout>) {
  const binary = await captionRenderer();
  const out = `${binary}-${process.hrtime.bigint()}.png`;
  await $`${binary} ${out} ${width} ${layout.fontSize} ${layout.lineHeight} ${FOREGROUND} ${layout.lines}`.quiet();
  const png = fs.readFileSync(out);
  fs.rmSync(out);
  return png;
}

// `reservedLines`: the most any caption of the set takes, so that the devices of a store's
// screenshots all sit at the same place and size.
async function storeScreenshot(
  capture: string,
  spec: Frame,
  caption: string,
  target: StoreTarget,
  reservedLines: number,
  output: string,
) {
  const { width, height } = target;
  const layout = captionLayout(target, caption);
  const textBottom =
    Math.round(height * 0.06) +
    layout.fontSize +
    (reservedLines - 1) * layout.lineHeight +
    Math.round(height * 0.04);
  // A phone shrinks if its screen down to the tab bar doesn't fit under the caption.
  const cut = (device: { screenTop: number; screenHeight: number }) =>
    target.tabsFrom
      ? Math.round(device.screenTop + device.screenHeight * target.tabsFrom)
      : undefined;
  let device = await mockup(capture, spec, Math.round(width * (target.tabsFrom ? 0.9 : 0.86)));
  const fullCut = cut(device);
  if (fullCut && fullCut > height - textBottom)
    device = await mockup(
      capture,
      spec,
      Math.floor((device.width * (height - textBottom)) / fullCut),
    );
  const shown = cut(device) ?? Math.round((device.height * 7) / 8);
  const deviceTop = Math.max(textBottom, height - shown);
  const visible = Math.min(device.height, height - deviceTop);
  const deviceImage = await sharp(device.data)
    .extract({ left: 0, top: 0, width: device.width, height: visible })
    .toBuffer();

  // The caption sits halfway between the top edge and the device.
  const captionPng = await renderCaption(width, layout);
  const { height: captionHeight = 0 } = await sharp(captionPng).metadata();
  const textTop = Math.max(0, Math.round((deviceTop - captionHeight) / 2));

  fs.mkdirSync(path.dirname(output), { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: BACKGROUND } })
    .composite([
      { input: captionPng, left: 0, top: textTop },
      { input: deviceImage, left: Math.round((width - device.width) / 2), top: deviceTop },
    ])
    // The stores take JPEG or PNG only. Full-resolution colour keeps the captions sharp.
    .jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(output);
}

// The onboarding texts of the API (apps/api/src/assets/i18n/<locale>/onboarding.json).
const onboardingTexts = (locale: string): Record<string, string> =>
  JSON.parse(
    fs.readFileSync(path.join(ROOT, 'apps/api/src/assets/i18n', locale, 'onboarding.json'), 'utf8'),
  );

async function composeStore(captures: Capture[]) {
  for (const locale of STORE_LOCALES) {
    const texts = onboardingTexts(locale);
    const captions = SLIDES.map((slide) => texts[slide.replaceAll('-', '_')]);
    for (const target of STORE_TARGETS) {
      const capture = captures.find((c) => c.locale === locale && c.device === target.device);
      if (!capture) continue;
      const dir = path.dirname(path.join(MOBILE, target.path(locale, 1)));
      fs.rmSync(dir, { recursive: true, force: true });
      const reservedLines = Math.max(
        ...captions.map((caption) => captionLayout(target, caption).lines.length),
      );
      for (const [i, slide] of SLIDES.entries()) {
        await storeScreenshot(
          path.join(capture.dir, `${slide}.png`),
          capture.frame,
          captions[i],
          target,
          reservedLines,
          path.join(MOBILE, target.path(locale, i + 1)),
        );
      }
      log(`Laid out ${path.relative(ROOT, dir)}`);
    }
  }
}

// The next sign-in code of an email, from the verification table (emailOTP stores it in plain
// text, as `<code>:<attempts>`): waits a few seconds for one newer than the last it served, as the
// flow asks right after requesting it.
async function serveOtp() {
  const db = new Client({ connectionString: process.env['DATABASE_URL'] });
  await db.connect();
  const served = new Map<string, string>();
  const server = Bun.serve({
    port: OTP_PORT,
    hostname: 'localhost',
    idleTimeout: 30,
    fetch: async (request) => {
      const email = new URL(request.url).searchParams.get('email') ?? '';
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline) {
        const { rows } = await db.query<{ id: string; value: string }>(
          'SELECT id, value FROM auth.verification WHERE identifier = $1 ORDER BY created_at DESC LIMIT 1',
          [`sign-in-otp-${email}`],
        );
        if (rows[0] && rows[0].id !== served.get(email)) {
          served.set(email, rows[0].id);
          return new Response(rows[0].value.split(':')[0]);
        }
        await Bun.sleep(250);
      }
      return new Response('no new code', { status: 404 });
    },
  });
  return async () => {
    await server.stop(true);
    await db.end();
  };
}

// ---------------------------------------------------------------------------------------------
// The signed-in app speaks its account's language, not the device's.
async function setAccountLanguage(locale: string) {
  const db = new Client({ connectionString: process.env['DATABASE_URL'] });
  await db.connect();
  try {
    await db.query('UPDATE auth."user" SET language = $1 WHERE email = $2', [
      locale,
      'alex@example.com',
    ]);
  } finally {
    await db.end();
  }
}

async function main() {
  const started = Date.now();
  fs.mkdirSync(OUTPUT, { recursive: true });
  const { api, ports } = await startApi();
  const stopOtp = await serveOtp();
  const captures: Capture[] = [];
  try {
    for (const locale of locales) {
      await setAccountLanguage(locale);
      const dir = path.join(OUTPUT, locale);
      // Every platform runs to its end, so that one failing leaves no capture running behind.
      const results = await Promise.allSettled([
        platforms.includes('ios') ? captureIos(path.join(dir, 'ios'), locale) : [],
        platforms.includes('android')
          ? captureAndroid(path.join(dir, 'android'), ports, locale)
          : [],
      ]);
      const failures = results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : []));
      if (failures.length > 0)
        throw failures.length === 1
          ? failures[0]
          : new Error(failures.map((f) => (f instanceof Error ? f.message : String(f))).join('\n'));
      captures.push(...results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
    }
    for (const capture of captures) {
      for (const slide of SLIDES) {
        if (!fs.existsSync(path.join(capture.dir, `${slide}.png`)))
          throw new Error(`No ${slide} capture on ${capture.platform} ${capture.device}.`);
      }
    }

    if (version) {
      const target = path.join(ROOT, 'libs/assets/static/onboarding', version, ONBOARDING_LOCALE);
      for (const capture of captures.filter((c) => c.locale === ONBOARDING_LOCALE)) {
        for (const slide of SLIDES) {
          await frame(
            path.join(capture.dir, `${slide}.png`),
            path.join(target, capture.platform, capture.device, `${slide}-dark.webp`),
            capture.frame,
          );
        }
        log(`Framed ${capture.platform}/${capture.device}`);
      }
    }
    if (values.store) await composeStore(captures);
    log(`Done in ${Math.round((Date.now() - started) / 1000)} s`);
  } finally {
    await setAccountLanguage(ONBOARDING_LOCALE).catch(() => undefined);
    await stopOtp();
    stopProcessGroup(api);
  }
}

main().catch((error) => {
  // A failed shell step: its command's own output says why, the stack doesn't.
  if (error instanceof $.ShellError) {
    const tail = (buffer: Buffer) => buffer.toString().trim().split('\n').slice(-30).join('\n');
    console.error(`${tail(error.stdout)}\n${tail(error.stderr)}`);
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exit(1);
});
