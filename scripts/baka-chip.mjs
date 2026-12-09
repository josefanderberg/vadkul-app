/**
 * Bakar CHIPEN i titlarnas tidsrad (josefanderberg/VADKUL#446, webbens #425)
 * med WEBBENS egen ritkod (makeChipImageData i huvudrepots
 * apps/web/src/components/v2/v2MapChipImage.ts, färgerna i v2MapLabel.ts) i
 * en headless Chrome, så appens chip är pixelidentiska med webbens.
 *
 * På webben ritas ett chip per text när kartan ber om det. Appen kan inte
 * rita bilder i farten utan en native-modul, så alla texter som kan behövas
 * bakas i förväg:
 *  - tiden kvar när eventet pågår eller börjar snart (webbens labelTimeLeft
 *    soon): "pågår", "nu", "om 5 min" ... "om 55 min", "om 1 h", "om 1 h 5"
 *    ... "om 1 h 55", "om 2 h";
 *  - klockslaget för de populära och de bästa i bild på andra dagar än idag
 *    ("19:00"), i femminuterssteg - ett annat klockslag visas som text;
 *  - Gratis (grön), och en genomskinlig 1x1 för rader utan chip.
 * Bilderna ritas i webbens CHIP_PIXEL_RATIO (2). Tidschipen och klockslagen
 * packas i två ARK (EAS Update tar högst 1000 bilder per uppdatering) som
 * appen klipper ut i lib/useChipBilder och registrerar i skala 2. Skriptet skriver också src/lib/chipBilder.generated.ts
 * (bilderna) och src/lib/chipTexter.generated.ts (texterna, utan require).
 *
 * Kör från appens mapp: node scripts/baka-chip.mjs (inget npm-script -
 * `scripts` i package.json ingår i OTA-avtrycket). Kräver huvudrepots
 * node_modules (esbuild + puppeteer, sharp om den finns).
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const här = dirname(fileURLToPath(import.meta.url));
const appRot = resolve(här, '..');
const huvudRot = resolve(appRot, '..');
const req = createRequire(join(huvudRot, 'package.json'));
const esbuild = req('esbuild');
const puppeteer = req('puppeteer');
let sharp = null;
try { sharp = req('sharp'); } catch { console.warn('sharp saknas - PNG:erna skrivs okomprimerade'); }
const png = async (dataUrl) => {
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!sharp) return buf;
    return sharp(buf).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer();
};

// Texterna (samma regler som lib/brickRad.tidKvar och webbens labelTimeLeft).
const tidTexter = ['pågår', 'nu'];
for (let m = 5; m < 60; m += 5) tidTexter.push(`om ${m} min`);
for (let m = 60; m <= 120; m += 5) {
    const rest = m % 60;
    tidTexter.push(rest ? `om ${Math.floor(m / 60)} h ${rest}` : `om ${Math.floor(m / 60)} h`);
}
const klockTexter = [];
for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m += 5) klockTexter.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

const bundle = await esbuild.build({
    stdin: {
        contents: `
            import { makeChipImageData, CHIP_PIXEL_RATIO } from './components/v2/v2MapChipImage';
            import { CHIP_TIME_BG, CHIP_TIME_INK, CHIP_FREE_BG, CHIP_FREE_INK } from './components/v2/v2MapLabel';
            window.__chip = { makeChipImageData, CHIP_PIXEL_RATIO, CHIP_TIME_BG, CHIP_TIME_INK, CHIP_FREE_BG, CHIP_FREE_INK };
        `,
        resolveDir: join(huvudRot, 'apps/web/src'),
        loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    loader: { '.png': 'empty', '.svg': 'empty', '.jpg': 'empty' },
    nodePaths: [join(huvudRot, 'node_modules')],
});

/** Filnamnet för en text: bara a-z, 0-9 och bindestreck. */
const filnamn = (text) => 'chip-' + text.toLowerCase()
    .replace(/å/g, 'a').replace(/ä/g, 'a').replace(/ö/g, 'o')
    .replace(/:/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const browser = await puppeteer.launch({ headless: true }).catch(() => puppeteer.launch({ headless: true, channel: 'chrome' }));
try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const ut = await page.evaluate((tider, klockor, arkBredd) => {
        const { makeChipImageData, CHIP_PIXEL_RATIO, CHIP_TIME_BG, CHIP_TIME_INK, CHIP_FREE_BG, CHIP_FREE_INK } = window.__chip;
        const tillUrl = (data) => {
            const c = document.createElement('canvas');
            c.width = data.width;
            c.height = data.height;
            c.getContext('2d').putImageData(data, 0, 0);
            return c.toDataURL('image/png');
        };
        // Packar chipen rad för rad i ett ark (1 px luft), cellerna i px.
        const packa = (texter) => {
            const bilder = texter.map(t => ({ t, d: makeChipImageData(t, CHIP_TIME_BG, CHIP_TIME_INK) }));
            const celler = {};
            let x = 0;
            let y = 0;
            let radH = 0;
            let bredd = 0;
            for (const b of bilder) {
                if (x + b.d.width > arkBredd) { x = 0; y += radH + 1; radH = 0; }
                celler[b.t] = [x, y, b.d.width, b.d.height];
                x += b.d.width + 1;
                radH = Math.max(radH, b.d.height);
                bredd = Math.max(bredd, x);
            }
            const c = document.createElement('canvas');
            c.width = bredd;
            c.height = y + radH;
            const ctx = c.getContext('2d');
            for (const b of bilder) {
                const [cx, cy] = celler[b.t];
                ctx.putImageData(b.d, cx, cy);
            }
            return { url: c.toDataURL('image/png'), celler };
        };
        const tom = document.createElement('canvas');
        tom.width = CHIP_PIXEL_RATIO;
        tom.height = CHIP_PIXEL_RATIO;
        return {
            tid: packa(tider),
            klocka: packa(klockor),
            gratis: tillUrl(makeChipImageData('Gratis', CHIP_FREE_BG, CHIP_FREE_INK)),
            tom: tom.toDataURL('image/png'),
            skala: CHIP_PIXEL_RATIO,
        };
    }, tidTexter, klockTexter, 1024);

    const mapp = join(appRot, 'assets/chip');
    mkdirSync(mapp, { recursive: true });
    for (const f of existsSync(mapp) ? readdirSync(mapp) : []) unlinkSync(join(mapp, f));
    // EAS Update tar högst 1000 bilder per uppdatering (#446: 316 lösa chip
    // gav 1199 och nekades), så tidschipen och klockslagen ligger i TVÅ ARK
    // som appen klipper ut (lib/useChipBilder). Gratis och den genomskinliga
    // bildplatsen är egna filer, så de finns innan arken klippts.
    const arkTid = await png(ut.tid.url);
    const arkKlocka = await png(ut.klocka.url);
    writeFileSync(join(mapp, 'chipark-tid.png'), arkTid);
    writeFileSync(join(mapp, 'chipark-klocka.png'), arkKlocka);
    writeFileSync(join(mapp, `chip-gratis@${ut.skala}x.png`), await png(ut.gratis));
    writeFileSync(join(mapp, `chip-ingen@${ut.skala}x.png`), await png(ut.tom));
    const bakning = createHash('sha1').update(arkTid).update(arkKlocka).digest('hex').slice(0, 10);
    const celler = [];
    for (const [ark, del] of [['tid', ut.tid], ['klocka', ut.klocka]]) {
        for (const [text, [x, y, w, h]] of Object.entries(del.celler)) {
            celler.push(`    ${JSON.stringify('chip:t:' + text)}: ['${ark}', ${x}, ${y}, ${w}, ${h}],`);
        }
    }
    writeFileSync(join(appRot, 'src/lib/chipBilder.generated.ts'), [
        '// GENERERAD av scripts/baka-chip.mjs - redigera inte för hand.',
        "import type { ImageRequireSource } from 'react-native';",
        '',
        '/** Arkens bakning - cachemappen för de utklippta chipen heter efter den. */',
        `export const CHIP_BAKNING = '${bakning}';`,
        '/** Chipen är ritade i webbens CHIP_PIXEL_RATIO. */',
        `export const CHIP_SKALA = ${ut.skala};`,
        '',
        '/** Arken med tidschipen och klockslagen (lib/useChipBilder klipper ut dem). */',
        "export const CHIP_ARK: Record<'tid' | 'klocka', ImageRequireSource> = {",
        "    tid: require('../../assets/chip/chipark-tid.png'),",
        "    klocka: require('../../assets/chip/chipark-klocka.png'),",
        '};',
        '',
        '/** Chipen som alltid finns: Gratis och den genomskinliga bildplatsen. */',
        'export const CHIP_FASTA: Record<string, ImageRequireSource> = {',
        "    'chip:gratis': require('../../assets/chip/chip-gratis.png'),",
        "    'chip:none': require('../../assets/chip/chip-ingen.png'),",
        '};',
        '',
        '/** Varje tidschips cell: arket, x, y, bredd, höjd (px). */',
        "export const CHIP_CELLER: Record<string, readonly ['tid' | 'klocka', number, number, number, number]> = {",
        ...celler,
        '};',
        '',
    ].join('\n'));
    // Texterna utan require - logiken (lib/brickRad) och testerna läser dem.
    writeFileSync(join(appRot, 'src/lib/chipTexter.generated.ts'), [
        '// GENERERAD av scripts/baka-chip.mjs - redigera inte för hand.',
        '/** Chiptexterna som har en bakad bild (chipBilder.generated). */',
        'export const CHIP_TEXTER: ReadonlySet<string> = new Set([',
        ...[...Object.keys(ut.tid.celler), ...Object.keys(ut.klocka.celler)].map(t => `    ${JSON.stringify(t)},`),
        ']);',
        '',
    ].join('\n'));
    console.log(`${celler.length} chip i två ark + Gratis och bildplatsen: assets/chip/ (4 filer), chipBilder.generated.ts, chipTexter.generated.ts`);
} finally {
    await browser.close();
}
