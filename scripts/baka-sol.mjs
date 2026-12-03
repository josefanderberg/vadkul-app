/**
 * Bakar solglöden över kartan (josefanderberg/VADKUL#308, Josef 1/12: "om det
 * blir riktigt solit så kan vi väl göra en sån skön solkänsla på kartan") med
 * WEBBENS EGEN CSS: `.map-sun` i huvudrepots apps/web/src/app/globals.css
 * (det varma ljuset från skyn uppe i mitten och den svaga gyllene tonen över
 * hela kartan). React Native har inga CSS-gradienter och ett gradientpaket
 * vore en native-modul (nytt bygge i stället för OTA), så samma gradient
 * ritas i en headless Chrome och sparas som en bild med genomskinlighet.
 * components/KartVader lägger den över kartan, sträckt till skärmen, och
 * tonar den med vädrets solstyrka (kontraktets sunGlowForSymbol).
 *
 * Kör från vadkul-app/ när `.map-sun` ändrats på webben:
 *   node scripts/baka-sol.mjs
 * Kräver huvudrepots node_modules (puppeteer), som baka-moln. Lägg aldrig till
 * ett npm-script för det: `scripts` i package.json ingår i OTA-avtrycket.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const här = dirname(fileURLToPath(import.meta.url));
const appRot = resolve(här, '..');
const huvudRot = resolve(appRot, '..');
const req = createRequire(join(huvudRot, 'package.json'));
const puppeteer = req('puppeteer');

/** En telefonskärm i pt. Bilden sträcks till skärmen, så måtten styr bara upplösningen. */
const BREDD = 390;
const HÖJD = 844;

const css = readFileSync(join(huvudRot, 'apps/web/src/app/globals.css'), 'utf8');
const block = css.match(/\.map-sun\s*\{([^}]*)\}/);
if (!block) throw new Error('Hittar inte .map-sun i webbens globals.css');
const regler = block[1].replace(/transition:[^;]*;/, '');

// Puppeteers egen Chrome saknas ofta i cachen - då duger datorns Chrome.
const SYSTEM_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ headless: true }).catch(() =>
    puppeteer.launch({ headless: true, executablePath: SYSTEM_CHROME }),
);
try {
    const page = await browser.newPage();
    await page.setViewport({ width: BREDD, height: HÖJD, deviceScaleFactor: 1 });
    await page.setContent(
        `<!doctype html><meta charset="utf-8">
        <style>html,body{margin:0;background:transparent}.map-sun{position:fixed;inset:0;${regler}}</style>
        <body><div class="map-sun"></div></body>`,
    );
    const png = await page.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: BREDD, height: HÖJD } });
    mkdirSync(join(appRot, 'assets/vader'), { recursive: true });
    const ut = join(appRot, 'assets/vader/sol.png');
    writeFileSync(ut, png);
    console.log(`skrev ${ut} (${BREDD}x${HÖJD}, ${(png.length / 1024).toFixed(0)} kB)`);
} finally {
    await browser.close();
}
