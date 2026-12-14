#!/usr/bin/env node
// Builds one of the two phone apps and puts it into the Android and iOS
// projects (src/lib/appTarget.ts, capacitor.config.ts):
//
//   npm run app:citizen    ConEG, for the public       (gq.coneg.app)
//   npm run app:staff      ConEG Staff, for staff      (gq.coneg.staff)
//
// Add `-- android` or `-- ios` to sync only one platform.
//
// Both apps share one Android and one iOS project, which hold the web app of
// whichever was built last. Each native build checks it holds its own app
// (the <meta name="coneg-app"> tag), so build and package one app at a time.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const APPS = {
  citizen: {
    name: 'ConEG',
    android: 'the "citizen" build variant (citizenRelease)',
    ios: 'the "App" scheme (Debug and Release configurations)',
  },
  staff: {
    name: 'ConEG Staff',
    android: 'the "staff" build variant (staffRelease)',
    ios: 'the "App Staff" scheme (Debug-Staff and Release-Staff configurations)',
  },
};
const PLATFORMS = ['android', 'ios'];

const [target, platform] = process.argv.slice(2);
if (!APPS[target] || (platform && !PLATFORMS.includes(platform))) {
  console.error('Usage: node scripts/build-app.mjs <citizen|staff> [android|ios]');
  process.exit(1);
}

const env = { ...process.env, VITE_APP_TARGET: target, CONEG_APP: target };
const run = (cmd, args) => {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const result = spawnSync(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

run('npx', ['vite', 'build']);

const index = readFileSync('dist/index.html', 'utf8');
if (!index.includes(`<meta name="coneg-app" content="${target}">`)) {
  console.error(`dist/index.html is not marked as the ${target} app; see appTargetMeta in vite.config.ts.`);
  process.exit(1);
}

for (const p of platform ? [platform] : PLATFORMS) {
  if (!existsSync(p)) continue;
  run('npx', ['cap', 'sync', p]);
}

const app = APPS[target];
console.log(`\n${app.name} is in the native projects. To run or publish it:`);
console.log(`  Android Studio (npx cap open android): ${app.android}`);
console.log(`  Xcode (npx cap open ios): ${app.ios}`);
