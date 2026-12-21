// Captures the onboarding screenshots on the showcase stack and frames them into
//   libs/assets/static/onboarding/<version>/en-US/<platform>/<device>/<slide>-dark.webp
//
// Usage: bun showcase capture --version <x.y.z> [--platform ios|android] [--build]
//   --version   the release the screenshots belong to (Release Please's pull request names it)
//   --build     rebuilds the app; otherwise the last capture build is reused
//
// Needs `bun showcase up`, Maestro, Xcode and the Android SDK. Everything runs against
// localhost: the script serves the API itself, with its public URLs pointing there.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { parseArgs } from 'node:util';
import { $ } from 'bun';
import sharp from 'sharp';
import { Client } from 'pg';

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
const LOCALE = 'en-US';

interface Frame {
  width: number;
  bezel: number;
  radius: number;
  camera?: 'island' | 'hole';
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
    build: { type: 'boolean', default: false },
  },
});
const version = values.version ?? '';
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Usage: bun showcase capture --version <x.y.z> [--platform ios|android] [--build]');
  process.exit(1);
}
const platforms = values.platform ? [values.platform] : ['ios', 'android'];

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

async function iosSimulator(device: IosDevice): Promise<string> {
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
  if (!languages.includes(LOCALE)) {
    await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLanguages', '-array', LOCALE);
    await simctl('spawn', udid, 'defaults', 'write', '-g', 'AppleLocale', LOCALE.replace('-', '_'));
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

async function buildIos(): Promise<string> {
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

async function captureIos(dir: string) {
  const [app, udids] = await Promise.all([buildIos(), Promise.all(IOS_DEVICES.map(iosSimulator))]);
  for (const udid of udids) {
    await simctl('install', udid, app);
    // The session lives in the keychain, which survives a clean install.
    await simctl('keychain', udid, 'reset');
  }
  log(`Capturing on ${IOS_DEVICES.map((d) => d.device).join(', ')}...`);
  await runMaestro(udids, dir);
  return IOS_DEVICES.map((device, i) => ({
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

async function buildAndroid(): Promise<string> {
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

async function captureAndroid(dir: string, ports: number[]) {
  const [apk, serial] = await Promise.all([buildAndroid(), androidEmulator(ports)]);
  await adb(serial, 'uninstall', APP_ID).nothrow();
  await adb(serial, 'install', apk);
  log('Capturing on the Android phone...');
  await runMaestro([serial], dir);
  return [
    { platform: 'android', device: 'phone', frame: ANDROID_FRAME, dir: path.join(dir, serial) },
  ];
}

// ---------------------------------------------------------------------------------------------
// The mockup: the capture in a drawn device frame on a transparent canvas, as WebP.
async function frame(input: string, output: string, spec: Frame) {
  const { width = 0, height = 0 } = await sharp(input).metadata();
  const screenWidth = spec.width - 2 * spec.bezel;
  const screenHeight = Math.round((screenWidth / width) * height);
  const canvas = { width: spec.width, height: screenHeight + 2 * spec.bezel };
  const radius = Math.round(screenWidth * spec.radius);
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
  const top = spec.bezel;
  const camera =
    spec.camera === 'island'
      ? `<rect x="${cx - screenWidth * 0.143}" y="${top + screenWidth * 0.026}" width="${screenWidth * 0.286}" height="${screenWidth * 0.084}" rx="${screenWidth * 0.042}"/>`
      : spec.camera === 'hole'
        ? `<circle cx="${cx}" cy="${top + screenWidth * 0.04}" r="${screenWidth * 0.022}"/>`
        : '';

  fs.mkdirSync(path.dirname(output), { recursive: true });
  await sharp({ create: { ...canvas, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      {
        input: svg(
          `<rect x="2" y="2" width="${canvas.width - 4}" height="${canvas.height - 4}" rx="${radius + spec.bezel}" fill="#0b0b0c" stroke="#4a4a4f" stroke-width="4"/>`,
        ),
        left: 0,
        top: 0,
      },
      { input: screen, left: spec.bezel, top: spec.bezel },
      { input: svg(camera), left: 0, top: 0 },
    ])
    .webp({ quality: 78, alphaQuality: 90, effort: 6, smartSubsample: true })
    .toFile(output);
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
async function main() {
  const started = Date.now();
  fs.mkdirSync(OUTPUT, { recursive: true });
  const { api, ports } = await startApi();
  const stopOtp = await serveOtp();
  try {
    // Every platform runs to its end, so that one failing leaves no capture running behind.
    const results = await Promise.allSettled([
      platforms.includes('ios') ? captureIos(path.join(OUTPUT, 'ios')) : Promise.resolve([]),
      platforms.includes('android')
        ? captureAndroid(path.join(OUTPUT, 'android'), ports)
        : Promise.resolve([]),
    ]);
    const failures = results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : []));
    if (failures.length > 0)
      throw failures.length === 1
        ? failures[0]
        : new Error(failures.map((f) => (f instanceof Error ? f.message : String(f))).join('\n'));
    const captures = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

    const target = path.join(ROOT, 'libs/assets/static/onboarding', version, LOCALE);
    for (const capture of captures) {
      for (const slide of SLIDES) {
        const input = path.join(capture.dir, `${slide}.png`);
        if (!fs.existsSync(input))
          throw new Error(`No ${slide} capture on ${capture.platform} ${capture.device}.`);
        await frame(
          input,
          path.join(target, capture.platform, capture.device, `${slide}-dark.webp`),
          capture.frame,
        );
      }
      log(`Framed ${capture.platform}/${capture.device}`);
    }
    log(`Done in ${Math.round((Date.now() - started) / 1000)} s: ${path.relative(ROOT, target)}`);
  } finally {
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
