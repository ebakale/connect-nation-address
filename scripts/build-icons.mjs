#!/usr/bin/env node
// Draws the app icons and splash screens of the two phone apps
// (docs/phone-apps.md) from one mark, an address pin, and writes every size
// Android and iOS need:
//
//   ConEG        navy pin on white   android/app/src/main/res, iOS AppIcon, SplashPin
//   ConEG Staff  white pin on navy   android/app/src/staff/res, iOS AppIconStaff, SplashPinStaff
//
// The splash screens are the background colour with the pin in the middle:
// on Android the adaptive icon's foreground and ic_launcher_background
// (res/drawable/splash.xml, the launch theme in res/values/styles.xml), on
// iOS the SplashPin images in LaunchScreen.storyboard and LaunchScreenStaff.storyboard.
//
// Run `npm run icons` after changing the mark or colours below. It renders
// with the Chromium that Playwright installs (`npx playwright install chromium`).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

const NAVY = '#0A3776'; // --primary in src/index.css
const WHITE = '#FFFFFF';

const APPS = {
  citizen: { bg: WHITE, fg: NAVY, android: 'android/app/src/main/res', ios: 'AppIcon', splash: 'SplashPin' },
  staff: { bg: NAVY, fg: WHITE, android: 'android/app/src/staff/res', ios: 'AppIconStaff', splash: 'SplashPinStaff' },
};

// The pin on a 1024 square: a round head with a hole, narrowing to a point.
const PIN = 'M512 800 L345.7 551.1 A200 200 0 1 1 678.3 551.1 Z M512 350 A90 90 0 1 0 512 530 A90 90 0 1 0 512 350 Z';

/**
 * One icon as SVG. `shape` is the background: `full` (iOS, square edge to
 * edge), `square` and `circle` (older Android launchers), `none` (Android's
 * adaptive foreground, on its own colour layer). `scale` sizes the pin.
 */
const svg = ({ bg, fg }, shape, scale) => {
  const back = {
    full: `<rect width="1024" height="1024" fill="${bg}"/>`,
    square: `<rect x="40" y="40" width="944" height="944" rx="200" fill="${bg}"/>`,
    circle: `<circle cx="512" cy="512" r="472" fill="${bg}"/>`,
    none: '',
  }[shape];
  // An outline the colour of the background would show on white; the light
  // icons get a thin grey edge on the older Android shapes instead.
  const edge = bg === WHITE && (shape === 'square' || shape === 'circle')
    ? back.replace(`fill="${bg}"`, 'fill="none" stroke="#D5DCE6" stroke-width="8"') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${back}${edge}
<g transform="translate(512 512) scale(${scale}) translate(-512 -520)">
<path d="${PIN}" fill="${fg}" fill-rule="evenodd" stroke="${fg}" stroke-width="24" stroke-linejoin="round"/>
</g></svg>`;
};

// Android densities: launcher icons are 48dp, adaptive layers 108dp
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const render = async (markup, size, file, transparent) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${transparent ? 'transparent' : WHITE}">${markup.replace('width="1024" height="1024"', `width="${size}" height="${size}"`)}</body></html>`);
  mkdirSync(dirname(file), { recursive: true });
  await page.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
  console.log(file);
};

for (const [name, app] of Object.entries(APPS)) {
  // iOS: one 1024 square with no transparency; iOS rounds the corners
  const set = `ios/App/App/Assets.xcassets/${app.ios}.appiconset`;
  await render(svg(app, 'full', 1), 1024, `${set}/AppIcon-512@2x.png`, false);
  writeFileSync(`${set}/Contents.json`, `${JSON.stringify({
    images: [{ filename: 'AppIcon-512@2x.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
    info: { author: 'xcode', version: 1 },
  }, null, 2).replace(/": /g, '" : ')}\n`); // as Xcode writes it

  // iOS launch screen: the pin alone, 128pt square, on the storyboard's colour
  const pin = `ios/App/App/Assets.xcassets/${app.splash}.imageset`;
  for (const x of [1, 2, 3]) {
    await render(svg(app, 'none', 1), 128 * x, `${pin}/${app.splash}@${x}x.png`, true);
  }
  writeFileSync(`${pin}/Contents.json`, `${JSON.stringify({
    images: [1, 2, 3].map((x) => ({ filename: `${app.splash}@${x}x.png`, idiom: 'universal', scale: `${x}x` })),
    info: { author: 'xcode', version: 1 },
  }, null, 2).replace(/": /g, '" : ')}\n`);

  for (const [density, x] of Object.entries(DENSITIES)) {
    const dir = `${app.android}/mipmap-${density}`;
    await render(svg(app, 'square', 0.95), 48 * x, `${dir}/ic_launcher.png`, true);
    await render(svg(app, 'circle', 0.9), 48 * x, `${dir}/ic_launcher_round.png`, true);
    // Adaptive icons: the pin within the middle 66dp the launcher always shows
    await render(svg(app, 'none', 0.72), 108 * x, `${dir}/ic_launcher_foreground.png`, true);
  }
  const colour = `${app.android}/values/ic_launcher_background.xml`;
  mkdirSync(dirname(colour), { recursive: true });
  writeFileSync(colour, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${app.bg}</color>\n</resources>\n`);
  console.log(`${colour} (${name})`);
}
await browser.close();

// The App Store refuses icons with transparency; a screenshot of an opaque
// page has none, but check so a change to the above can't slip one through.
for (const app of Object.values(APPS)) {
  const png = readFileSync(`ios/App/App/Assets.xcassets/${app.ios}.appiconset/AppIcon-512@2x.png`);
  const colourType = png[25]; // IHDR: 2 = RGB, 6 = RGBA
  if (colourType === 6) console.warn(`warning: ${app.ios} has an alpha channel; the App Store will refuse it.`);
}
