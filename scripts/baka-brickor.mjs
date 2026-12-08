/**
 * Bakar kartans brick-PNG:er med WEBBENS EGEN ritkod (makeBrickaImageData i
 * huvudrepots apps/web/src/components/v2/v2MapBricka.ts) i en headless Chrome,
 * så appens brickor är pixelidentiska med webbens. MapLibre RN kan inte rita
 * färg-emoji som text, därför förbakas allt (se src/lib/brickor.ts).
 *
 * Varianter per kategori: vanlig, pop (tjockare vit kant), vald (vit ram),
 * sparad (vit kropp), sparad+vald, guld (Ticketmaster, utan ⭐), guld+vald,
 * stjarna (guld MED ⭐-badge: boostade och stjärnmärkta event, webbens
 * starred - Josef 4/11: "på appen ser jag inte guldstjärna på
 * eventmarkören"), stjarna+vald.
 *
 * "+N"-badgen bakas som EGNA bilder (antal-1 … antal-99, antal-99plus, och
 * antal-1-bred … antal-9-bred för den valda brickans nedräkning): vit
 * pill + siffra i EN bild, med webbens mått (COUNT_BADGE_D, 900 13px). Webben
 * bakar in siffran i brick-bilden; här skulle det bli kategori × variant ×
 * antal (tusentals PNG:er). Med cirkel och siffra i samma bild kan en
 * grannbadges siffra aldrig hamna ovanpå en annan badges cirkel - det var
 * felet med det gamla cirkel- + textlagret, där alla siffror ritades sist.
 *
 * EVENTETS EGEN EMOJI (Josef 1/11: markören visade ⚽ men kortet 🤿): webbens
 * markör ritar eventets fria emoji, inte kategorins. Alla kombinationer
 * emoji × kategori × variant går inte att förbaka, så appen sätter ihop dem
 * själv (lib/emojiBricka): en KROPP utan emoji (kropp-<kategori>[-variant],
 * samma ritkod med tom emoji) plus EMOJIN för sig (emoji/<id>.png, beskuren,
 * med sin position i brickans ruta). Webben ritar emojin sist och utan skugga,
 * så kropp + emoji ovanpå blir samma bild som webbens. Emoji-lagret ritas med
 * webbens egen ritkod med fill/stroke avstängda, så positionen (inklusive
 * VS16-korrigeringen) är exakt webbens.
 *
 * Emojierna som bakas: kategoriernas, alla som finns i appflödena just nu
 * (hämtas från vadkul.se) och alla som bakats förut (scripts/brick-
 * emojier.json - listan krymper aldrig). En emoji som saknas visar
 * kategorins bricka tills nästa bakning.
 *
 * DEN VALDA BRICKAN I DUBBEL UPPLÖSNING (josefanderberg/VADKUL#340, Josef
 * 3/12: "skitsvårt att se vilken man är på nu på apparna" -> "Baka 2x
 * först"): den valda ritas dubbelt så stor på kartan (webbens
 * SELECTED_MARKER_SCALE), och en 2,5x-PNG uppskalad till 2x blir mjuk. Därför
 * bakas vald-varianterna (bricka-*-vald, kropp-*-vald) i DPR 5 under SAMMA
 * namn - de ritas bara i kartans vald-lager, med vanliga BRICKA_ICON_SIZE, och
 * blir då dubbelt så stora - plus en 2x-uppsättning av emojierna som
 * sammansättningen tar för en vald kropp, och siffrorna antal-*-2x för den
 * valdas "+N". De vanliga brickorna är orörda.
 *
 * 2x-EMOJIERNA LIGGER I ARK (emoji2x-<n>.png, EMOJI_ARK_2X + EMOJI_LÄGE_2X):
 * EAS Update tar högst 1000 bilder per uppdatering (uppmätt 3/12: 357
 * enskilda 2x-emojier gav 1146 och publiceringen nekades). Ett ark bär
 * ARK_CELLER emojier i ett rutnät med fast cellstorlek; sammansättningen
 * (lib/useEmojiBrickor) läser arket och klipper ut cellen (emojiBricka.klipp).
 * De vanliga emojierna är kvar som enskilda filer - stadsheron ritar dem som
 * vanliga RN-bilder.
 *
 * EGNA IKONER I STÄLLET FÖR EMOJI (josefanderberg/VADKUL#371, Josef 8/12:
 * "skitbra ikoner. ha dem nu istället. byt på både app och web"): webbens
 * brickor ritar sedan #371 en vit ikon (utils/brickaIcons) där emojin stod,
 * och de förbakade brickorna här får den av sig själva (samma ritkod).
 * Sammansättningen behöver ikonen för sig, som emojin:
 *   - ikonark.png: varje ikon som webben ritar den på en färgad kropp (vit
 *     med skugga) och som MASK utan skugga, för de ljusa kropparna (sparad,
 *     guld, stjärna) - appen färgar masken med kroppens bläck (KROPP_BLÄCK,
 *     uppmätt ur webbens ritning per kropp).
 *   - ikonark-2x.png: masken i dubbel upplösning för de valda kropparna.
 *   - assets/ikoner/<namn>.png: ikonen ensam i vitt, för listor, kort och
 *     kategorirader (components/SymbolIkon färgar den med tintColor - appen har
 *     ingen SVG-modul, och en ny native-modul går inte ut som OTA).
 * Vilken emoji som får vilken ikon (EMOJI_IKON, KATEGORI_IKON) skrivs av ur
 * webbens tabeller till src/lib/ikonNycklar.generated.ts. Kropparna och
 * emoji-lagren bakas i webbens emoji-stil (en emoji utan ikon ritas som förut).
 *
 * Kör från vadkul-app/ när webbens ritkod eller kategorifärgerna ändrats, och
 * då och då så nya emojier från flödet kommer med:
 *   node scripts/baka-brickor.mjs
 * Kräver huvudrepots node_modules (esbuild + puppeteer) - appen ligger i
 * huvudrepots mapp och läser dem därifrån.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const här = dirname(fileURLToPath(import.meta.url));
const appRot = resolve(här, '..');
const huvudRot = resolve(appRot, '..');
const req = createRequire(join(huvudRot, 'package.json'));
const esbuild = req('esbuild');
const puppeteer = req('puppeteer');
// Chromes toDataURL-PNG:er är dåligt komprimerade (uppmätt 3/12: 2x-emojierna
// krymper till en tredjedel). Kodas om FÖRLUSTFRITT med sharp när den finns i
// huvudrepots node_modules - samma pixlar, mindre app och OTA. Utan sharp
// skrivs Chromes bytes som de är.
let sharp = null;
try {
    sharp = req('sharp');
} catch {
    console.warn('sharp saknas i huvudrepots node_modules - PNG:erna skrivs okomprimerade');
}
const png = async (dataUrl) => {
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!sharp) return buf;
    // palette: false uttryckligen (och ingen `effort`, som slår på paletten):
    // appens egen PNG-läsare (lib/emojiBricka.avkodaPng) tar bara 8-bitars RGBA.
    return sharp(buf).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer();
};

const bundle = await esbuild.build({
    stdin: {
        contents: `
            import { makeBrickaImageData, setBrickaSymbolStyle, USER_EVENT_HEX, COUNT_BADGE_D, BRICKA_DPR } from './components/v2/v2MapBricka';
            import { EVENT_CATEGORIES } from './utils/categories';
            import * as ikoner from './utils/brickaIcons';
            window.__baka = { makeBrickaImageData, setBrickaSymbolStyle, EVENT_CATEGORIES, USER_EVENT_HEX, COUNT_BADGE_D, BRICKA_DPR, ikoner };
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

// Den valda (selected) bakas i dubbel upplösning (#340) - VALD_SKALA i
// lib/brickor måste vara samma tal.
const VALD_SKALA = 2;
// Emojier per 2x-ark (6 x 6). Fler per ark = färre filer men mer minne när
// appen läser ett ark (en 36-cell är ~3 MB avkodad).
const ARK_CELLER = 36;
const VARIANTER = {
    '': { selected: false, saved: false, gold: false, pop: false },
    pop: { selected: false, saved: false, gold: false, pop: true },
    vald: { selected: true, saved: false, gold: false, pop: false },
    sparad: { selected: false, saved: true, gold: false, pop: false },
    'sparad-vald': { selected: true, saved: true, gold: false, pop: false },
    guld: { selected: false, saved: false, gold: true, pop: false },
    'guld-vald': { selected: true, saved: false, gold: true, pop: false },
    // Boostade/stjärnmärkta: webbens starred = guldkropp + ⭐ vid axeln.
    stjarna: { selected: false, saved: false, gold: false, pop: false, starred: true },
    'stjarna-vald': { selected: true, saved: false, gold: false, pop: false, starred: true },
    // Egna VADKUL-event: smaragdgrön kropp oavsett kategori (webbens brickaBodyHex).
    gron: { selected: false, saved: false, gold: false, pop: false, grön: true },
    'gron-vald': { selected: true, saved: false, gold: false, pop: false, grön: true },
};

// Emojins id = kodpunkterna utan VS16 (U+FE0F), hex med bindestreck - SAMMA
// regel som appens lib/emojiBricka.emojiId (testet där jämför dem).
const emojiId = (e) => Array.from(e).map(c => c.codePointAt(0)).filter(cp => cp !== 0xfe0f).map(cp => cp.toString(16)).join('-');
const listfil = join(här, 'brick-emojier.json');
const emojier = new Map(); // id → emojin som ritas (helst med VS16)
const läggTill = (e) => {
    if (typeof e !== 'string' || !e.trim()) return;
    const id = emojiId(e);
    const förra = emojier.get(id);
    if (!förra || (e.includes('️') && !förra.includes('️'))) emojier.set(id, e);
};
if (existsSync(listfil)) for (const e of JSON.parse(readFileSync(listfil, 'utf8'))) läggTill(e);
// Kategoriernas egna (lib/kategorier) - ett event i "other" kan ha ⚽.
for (const m of readFileSync(join(appRot, 'src/lib/kategorier.ts'), 'utf8').matchAll(/emoji: '([^']+)'/g)) läggTill(m[1]);
const regioner = [...new Set([...readFileSync(join(appRot, 'kontrakt/cities.ts'), 'utf8').matchAll(/region: '([a-z-]+)'/g)].map(m => m[1]))];
const flöden = await Promise.all(regioner.map(async (r) => {
    const svar = await fetch(`https://vadkul.se/api/events/app-${r}`);
    if (!svar.ok) throw new Error(`app-${r}: HTTP ${svar.status}`);
    return (await svar.json()).events ?? [];
}));
for (const lista of flöden) for (const ev of lista) läggTill(ev.emoji);

// Puppeteers egen Chrome när den finns i cachen, annars den installerade
// Google Chrome (samma Apple Color Emoji-typsnitt - det är macOS som ritar
// glyferna). Ingen nedladdning i skriptet.
const browser = await puppeteer.launch({ headless: true }).catch(() => puppeteer.launch({ headless: true, channel: 'chrome' }));
try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const bilder = await page.evaluate((varianter, valdSkala) => {
        const { makeBrickaImageData, setBrickaSymbolStyle, EVENT_CATEGORIES, USER_EVENT_HEX, BRICKA_DPR } = window.__baka;
        // De färdiga brickorna bär kategorins IKON (VADKUL#371), som webbens.
        setBrickaSymbolStyle('linje');
        const ut = {};
        for (const [cat, def] of Object.entries(EVENT_CATEGORIES)) {
            for (const [namn, v] of Object.entries(varianter)) {
                // makeBrickaImageData(emoji, bodyColor, selected, saved, wish, starred, count, gold, pop, fav, dpr)
                // Den valda i dubbel upplösning (#340).
                const dpr = v.selected ? BRICKA_DPR * valdSkala : BRICKA_DPR;
                const res = makeBrickaImageData(def.emoji, v.grön ? USER_EVENT_HEX : def.markerHex, v.selected, v.saved, false, !!v.starred, 0, v.gold, v.pop, false, dpr);
                const c = document.createElement('canvas');
                c.width = res.data.width;
                c.height = res.data.height;
                c.getContext('2d').putImageData(res.data, 0, 0);
                ut[namn ? `bricka-${cat}-${namn}` : `bricka-${cat}`] = c.toDataURL('image/png');
            }
        }
        // Badgen: samma pill som makeBrickaImageData ritar i brickhörnet -
        // vit, min-bredd D, växer med sifferantalet, skugga, mörk siffra.
        // DPR 2,5 som brickorna, så samma BRICKA_ICON_SIZE gäller.
        const { COUNT_BADGE_D } = window.__baka;
        const pad = 3; // luft för skuggan
        const D = COUNT_BADGE_D;
        const FONT = '900 13px system-ui,-apple-system,"Segoe UI",sans-serif';
        const mät = document.createElement('canvas').getContext('2d');
        mät.font = FONT;
        const bredd = label => Math.max(D, mät.measureText(label).width + 8);
        // antal-1 (VADKUL#190): den valda brickans +N räknar ner till 1 som
        // på webben. antal-1-bred … antal-9-bred: samma siffror i en pill med
        // den bredaste tvåsiffriga bredden. Den valda badgen ligger ovanpå
        // platsens badge (som visar totalen) och måste täcka den när totalen
        // är tvåsiffrig (lib/kartlager.kvarIkon).
        let tvåsiffrig = 0;
        for (let n = 10; n <= 99; n++) tvåsiffrig = Math.max(tvåsiffrig, bredd(String(n)));
        const piller = [];
        for (let n = 1; n <= 100; n++) piller.push([n > 99 ? 'antal-99plus' : `antal-${n}`, n > 99 ? '99+' : String(n), null]);
        for (let n = 1; n <= 9; n++) piller.push([`antal-${n}-bred`, String(n), tvåsiffrig]);
        // Varje pill i två upplösningar: den vanliga (DPR 2,5) för platsernas
        // "+N" och "-2x" (DPR 5) för den valda brickans (#340) - båda ritas med
        // BRICKA_ICON_SIZE, så 2x-pillen blir dubbelt så stor som den valda.
        for (const [grundNyckel, label, fastBredd] of piller) for (const [suffix, DPR] of [['', BRICKA_DPR], ['-2x', BRICKA_DPR * valdSkala]]) {
            const nyckel = `${grundNyckel}${suffix}`;
            const pillW = fastBredd ?? bredd(label);
            const c = document.createElement('canvas');
            c.width = Math.ceil((pillW + pad * 2) * DPR);
            c.height = Math.ceil((D + pad * 2) * DPR);
            const ctx = c.getContext('2d');
            ctx.scale(DPR, DPR);
            const cx = c.width / DPR / 2;
            const cy = c.height / DPR / 2;
            ctx.beginPath();
            ctx.roundRect(cx - pillW / 2, cy - D / 2, pillW, D, [D / 2]);
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = 3;
            ctx.shadowOffsetY = 1;
            ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.font = FONT;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#0f172a';
            ctx.fillText(label, cx, cy);
            ut[nyckel] = c.toDataURL('image/png');
        }
        return ut;
    }, VARIANTER, VALD_SKALA);

    const mapp = join(appRot, 'assets/brickor');
    mkdirSync(mapp, { recursive: true });
    for (const [namn, url] of Object.entries(bilder)) {
        writeFileSync(join(mapp, `${namn}.png`), await png(url));
    }
    // Metro kräver statiska require() - registret genereras här i stället för
    // att skrivas för hand (77 rader som annars glider isär från PNG:erna).
    const namn = Object.keys(bilder).sort();
    const rader = namn.map(n => `    '${n}': require('../../assets/brickor/${n}.png'),`);
    writeFileSync(join(appRot, 'src/lib/brickBilder.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        "import type { ImageRequireSource } from 'react-native';",
        '',
        'export const BRICKA_IMAGES: Record<string, ImageRequireSource> = {',
        ...rader,
        '};',
        '',
    ].join('\n'));
    // Nyckellistan separat (utan require) så vitest kan kolla att varje
    // variant brickaIkon kan ge faktiskt finns bakad.
    writeFileSync(join(appRot, 'src/lib/brickNycklar.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        `export const BRICKA_NYCKLAR: readonly string[] = ${JSON.stringify(namn, null, 4).replace(/"/g, "'")};`,
        '',
    ].join('\n'));
    console.log(`${namn.length} brickor bakade till assets/brickor/ + src/lib/brickBilder.generated.ts`);

    // ── Delarna till eventets egen emoji (lib/emojiBricka) ─────────────────
    const delar = await page.evaluate((varianter, par, valdSkala, arkCeller) => {
        const { makeBrickaImageData, setBrickaSymbolStyle, EVENT_CATEGORIES, USER_EVENT_HEX, BRICKA_DPR } = window.__baka;
        // Kropparna ska vara TOMMA och emoji-lagren ska bära emojin: båda
        // bakas i emoji-stilen (i ikonstilen hade kroppen fått kategorins
        // ikon inritad och en emoji med egen ikon blivit ett tomt lager).
        setBrickaSymbolStyle('emoji');
        const tillUrl = (data) => {
            const c = document.createElement('canvas');
            c.width = data.width;
            c.height = data.height;
            c.getContext('2d').putImageData(data, 0, 0);
            return c.toDataURL('image/png');
        };
        // Kropparna: samma anrop som brickorna ovan, med tom emoji - den
        // valda i dubbel upplösning (#340).
        const kroppar = {};
        for (const [cat, def] of Object.entries(EVENT_CATEGORIES)) {
            for (const [namn, v] of Object.entries(varianter)) {
                const dpr = v.selected ? BRICKA_DPR * valdSkala : BRICKA_DPR;
                const res = makeBrickaImageData('', v.grön ? USER_EVENT_HEX : def.markerHex, v.selected, v.saved, false, !!v.starred, 0, v.gold, v.pop, false, dpr);
                kroppar[namn ? `kropp-${cat}-${namn}` : `kropp-${cat}`] = tillUrl(res.data);
            }
        }
        // Emoji-lagret: webbens ritkod med kroppen avstängd, så bara emojins
        // fillText ritar - på exakt webbens plats. Beskärs till glyfen. Två
        // uppsättningar: den vanliga och 2x för de valda kropparna (#340).
        const proto = CanvasRenderingContext2D.prototype;
        const { fill, stroke } = proto;
        proto.fill = function () {};
        proto.stroke = function () {};
        const emojier = {};
        const emojier2x = {};
        let ruta = null;
        let ruta2x = null;
        try {
            for (const [id, emoji] of par) for (const [ut, dpr, sättRuta] of [[emojier, BRICKA_DPR, r => { ruta = r; }], [emojier2x, BRICKA_DPR * valdSkala, r => { ruta2x = r; }]]) {
                const { data } = makeBrickaImageData(emoji, '#000000', false, false, false, false, 0, false, false, false, dpr);
                sättRuta([data.width, data.height]);
                const a = data.data;
                let x0 = data.width, y0 = data.height, x1 = -1, y1 = -1;
                for (let y = 0; y < data.height; y++) {
                    for (let x = 0; x < data.width; x++) {
                        if (a[(y * data.width + x) * 4 + 3] === 0) continue;
                        if (x < x0) x0 = x;
                        if (x > x1) x1 = x;
                        if (y < y0) y0 = y;
                        if (y > y1) y1 = y;
                    }
                }
                if (x1 < 0) continue; // glyfen saknas - kategorins bricka får gälla
                const c = document.createElement('canvas');
                c.width = x1 - x0 + 1;
                c.height = y1 - y0 + 1;
                c.getContext('2d').putImageData(data, -x0, -y0);
                ut[id] = { emoji, x: x0, y: y0, url: c.toDataURL('image/png'), canvas: c };
            }
        } finally {
            proto.fill = fill;
            proto.stroke = stroke;
        }
        // 2x-emojierna i ark: fast cellstorlek (största glyfen), arkCeller
        // per ark i ett kvadratiskt rutnät, i id-ordning.
        const ids2x = Object.keys(emojier2x).sort();
        const cellB = Math.max(...ids2x.map(id => emojier2x[id].canvas.width));
        const cellH = Math.max(...ids2x.map(id => emojier2x[id].canvas.height));
        const perRad = Math.ceil(Math.sqrt(arkCeller));
        const rader = Math.ceil(arkCeller / perRad);
        const ark = [];
        ids2x.forEach((id, i) => {
            const n = Math.floor(i / arkCeller);
            const plats = i % arkCeller;
            if (!ark[n]) {
                const c = document.createElement('canvas');
                c.width = cellB * perRad;
                c.height = cellH * rader;
                ark[n] = c;
            }
            const e = emojier2x[id];
            const ax = (plats % perRad) * cellB;
            const ay = Math.floor(plats / perRad) * cellH;
            ark[n].getContext('2d').drawImage(e.canvas, ax, ay);
            emojier2x[id] = { emoji: e.emoji, x: e.x, y: e.y, ark: n, ax, ay, w: e.canvas.width, h: e.canvas.height };
        });
        for (const id of Object.keys(emojier)) delete emojier[id].canvas;
        return { kroppar, emojier, emojier2x, ruta, ruta2x, ark2x: ark.map(c => c.toDataURL('image/png')) };
    }, VARIANTER, [...emojier.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)), VALD_SKALA, ARK_CELLER);

    const emojiMapp = join(mapp, 'emoji');
    mkdirSync(emojiMapp, { recursive: true });
    const hash = createHash('sha1');
    const kroppNamn = Object.keys(delar.kroppar).sort();
    for (const n of kroppNamn) {
        const bytes = await png(delar.kroppar[n]);
        writeFileSync(join(mapp, `${n}.png`), bytes);
        hash.update(n).update(bytes);
    }
    // Bara emojier som finns i BÅDA upplösningarna (glyfen saknas i ingen).
    const emojiIds = Object.keys(delar.emojier).filter(id => delar.emojier2x[id]).sort();
    for (const id of emojiIds) {
        const { x, y, url } = delar.emojier[id];
        const bytes = await png(url);
        writeFileSync(join(emojiMapp, `${id}.png`), bytes);
        hash.update(`${id}:${x},${y}`).update(bytes);
    }
    // 2x-arken: skriv de som behövs, ta bort gamla (färre emojier ger färre ark).
    const arkNamn = delar.ark2x.map((_, n) => `emoji2x-${n}`);
    for (const [n, url] of delar.ark2x.entries()) {
        const bytes = await png(url);
        writeFileSync(join(mapp, `${arkNamn[n]}.png`), bytes);
        hash.update(arkNamn[n]).update(bytes);
    }
    for (const f of readdirSync(mapp)) {
        if (/^emoji2x-\d+\.png$/.test(f) && !arkNamn.includes(f.replace(/\.png$/, ''))) unlinkSync(join(mapp, f));
    }
    for (const id of emojiIds) {
        const e = delar.emojier2x[id];
        hash.update(`2x:${id}:${e.x},${e.y},${e.ark},${e.ax},${e.ay},${e.w},${e.h}`);
    }

    // ── Ikonerna (VADKUL#371): lagren till sammansättningen + de lösa till UI:t ──
    const ikonDelar = await page.evaluate((varianter, valdSkala) => {
        const { makeBrickaImageData, setBrickaSymbolStyle, EVENT_CATEGORIES, USER_EVENT_HEX, BRICKA_DPR, ikoner } = window.__baka;
        setBrickaSymbolStyle('linje');
        // Tabellerna skrivs av FÖRE provnycklarna nedan läggs in.
        const emojiIkon = { ...ikoner.EMOJI_ICON };
        const kategoriIkon = { ...ikoner.CATEGORY_ICON };
        const namn = Object.keys(ikoner.BRICKA_ICON_PATHS).sort();
        // En provnyckel per ikon, så webbens ritkod kan bes rita just den.
        const PROV = 'ikon:';
        for (const n of namn) ikoner.EMOJI_ICON[PROV + n] = n;
        // Bara ikonen ritas: kroppens fill/stroke och all text (⭐) stängs av.
        // Ikonen är den enda som ritas med stroke(Path2D).
        const proto = CanvasRenderingContext2D.prototype;
        const { fill, stroke, fillText } = proto;
        proto.fill = function () {};
        proto.fillText = function () {};
        proto.stroke = function (p) { if (p instanceof Path2D) stroke.call(this, p); };
        const beskär = (data) => {
            const a = data.data;
            let x0 = data.width, y0 = data.height, x1 = -1, y1 = -1;
            for (let y = 0; y < data.height; y++) {
                for (let x = 0; x < data.width; x++) {
                    if (a[(y * data.width + x) * 4 + 3] === 0) continue;
                    if (x < x0) x0 = x;
                    if (x > x1) x1 = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
            }
            if (x1 < 0) throw new Error('ikonen ritades inte');
            const c = document.createElement('canvas');
            c.width = x1 - x0 + 1;
            c.height = y1 - y0 + 1;
            c.getContext('2d').putImageData(data, -x0, -y0);
            return { x: x0, y: y0, canvas: c };
        };
        const lager = {};
        const bläck = {};
        // Brickans reservikon per kategori, som webbens brickaIconName: en
        // emoji utan egen ikon får kategorins via kroppens färg - utom när
        // färgen är de egna eventens gröna (Marknad delar den), då ritas emojin.
        const reserv = Object.fromEntries(Object.entries(EVENT_CATEGORIES).map(([cat, def]) => [
            cat,
            def.markerHex.toLowerCase() === USER_EVENT_HEX.toLowerCase() ? null : ikoner.brickaIconFor('', def.markerHex),
        ]));
        let ruta = null;
        try {
            // Ikonens RUTA i brickans ruta (24 x 24-rutnätets hörn), för
            // ytor som lägger den lösa ikonen ovanpå en kropp (stadsheron):
            // två prickar i rutnätets hörn ritas med webbens kod och mäts.
            ikoner.BRICKA_ICON_PATHS[PROV] = `M0 0h0.01M${ikoner.BRICKA_ICON_GRID} ${ikoner.BRICKA_ICON_GRID}h0.01`;
            ikoner.EMOJI_ICON[PROV] = PROV;
            const prov = beskär(makeBrickaImageData(PROV, '#000000', false, false, false, false, 0, true, false, false, BRICKA_DPR).data);
            delete ikoner.BRICKA_ICON_PATHS[PROV];
            delete ikoner.EMOJI_ICON[PROV];
            // Prickarnas ytterkant ligger en halv linjebredd utanför hörnen.
            const k = prov.canvas.width / (ikoner.BRICKA_ICON_GRID + ikoner.BRICKA_ICON_STROKE);
            const kant = (ikoner.BRICKA_ICON_STROKE / 2) * k;
            ruta = { x: Math.round((prov.x + kant) * 100) / 100, y: Math.round((prov.y + kant) * 100) / 100, sida: Math.round(ikoner.BRICKA_ICON_GRID * k * 100) / 100 };
            for (const n of namn) {
                // makeBrickaImageData(emoji, bodyColor, selected, saved, wish, starred, count, gold, pop, fav, dpr)
                // Svart kropp = ingen kategori: vit ikon med skugga. Guld = mörk
                // ikon utan skugga - masken (färgen byts i appen).
                lager[n] = {
                    vit: beskär(makeBrickaImageData(PROV + n, '#000000', false, false, false, false, 0, false, false, false, BRICKA_DPR).data),
                    mask: beskär(makeBrickaImageData(PROV + n, '#000000', false, false, false, false, 0, true, false, false, BRICKA_DPR).data),
                    mask2x: beskär(makeBrickaImageData(PROV + n, '#000000', false, false, false, false, 0, true, false, false, BRICKA_DPR * valdSkala).data),
                };
            }
            // Kroppens bläck: ikonens färg så som webben ritar den på just den
            // kroppen (den täckande pixeln). Vitt = den vita ikonen med skugga.
            for (const [cat, def] of Object.entries(EVENT_CATEGORIES)) {
                for (const [vnamn, v] of Object.entries(varianter)) {
                    const { data } = makeBrickaImageData(PROV + namn[0], v.grön ? USER_EVENT_HEX : def.markerHex, v.selected, v.saved, false, !!v.starred, 0, v.gold, v.pop, false, BRICKA_DPR);
                    let bäst = -1;
                    let rgb = [255, 255, 255];
                    for (let i = 0; i < data.data.length; i += 4) {
                        if (data.data[i + 3] > bäst) {
                            bäst = data.data[i + 3];
                            rgb = [data.data[i], data.data[i + 1], data.data[i + 2]];
                        }
                    }
                    if (bäst < 255) throw new Error(`ingen täckande ikonpixel för ${cat} ${vnamn}`);
                    bläck[vnamn ? `kropp-${cat}-${vnamn}` : `kropp-${cat}`] = rgb.every(k => k === 255) ? null : rgb;
                }
            }
        } finally {
            proto.fill = fill;
            proto.stroke = stroke;
            proto.fillText = fillText;
            for (const n of namn) delete ikoner.EMOJI_ICON[PROV + n];
        }
        // Ett ark per upplösning, fast cellstorlek, i namnordning.
        const tillArk = (celler) => {
            const cellB = Math.max(...celler.map(c => c.del.canvas.width));
            const cellH = Math.max(...celler.map(c => c.del.canvas.height));
            const perRad = Math.ceil(Math.sqrt(celler.length));
            const c = document.createElement('canvas');
            c.width = cellB * perRad;
            c.height = cellH * Math.ceil(celler.length / perRad);
            const lägen = {};
            celler.forEach(({ nyckel, del }, i) => {
                const ax = (i % perRad) * cellB;
                const ay = Math.floor(i / perRad) * cellH;
                c.getContext('2d').drawImage(del.canvas, ax, ay);
                lägen[nyckel] = { x: del.x, y: del.y, ax, ay, w: del.canvas.width, h: del.canvas.height };
            });
            return { url: c.toDataURL('image/png'), lägen };
        };
        const ark = tillArk(namn.flatMap(n => [{ nyckel: `${n}|vit`, del: lager[n].vit }, { nyckel: `${n}|mask`, del: lager[n].mask }]));
        const ark2x = tillArk(namn.map(n => ({ nyckel: n, del: lager[n].mask2x })));
        const lägen = Object.fromEntries(namn.map(n => [n, { vit: ark.lägen[`${n}|vit`], mask: ark.lägen[`${n}|mask`], mask2x: ark2x.lägen[n] }]));
        // De lösa ikonerna till UI:t: vit linje i 24 x 24-rutnätet, 4x.
        const UI = 4;
        const lösa = {};
        for (const n of namn) {
            const c = document.createElement('canvas');
            c.width = ikoner.BRICKA_ICON_GRID * UI;
            c.height = ikoner.BRICKA_ICON_GRID * UI;
            const ctx = c.getContext('2d');
            ctx.scale(UI, UI);
            ctx.lineWidth = ikoner.BRICKA_ICON_STROKE;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#ffffff';
            ctx.stroke(new Path2D(ikoner.BRICKA_ICON_PATHS[n]));
            lösa[n] = c.toDataURL('image/png');
        }
        return { namn, emojiIkon, kategoriIkon, reserv, lägen, bläck, ruta, ark: ark.url, ark2x: ark2x.url, lösa };
    }, VARIANTER, VALD_SKALA);
    const ikonMapp = join(appRot, 'assets/ikoner');
    mkdirSync(ikonMapp, { recursive: true });
    for (const [filnamn, url] of [['ikonark', ikonDelar.ark], ['ikonark-2x', ikonDelar.ark2x]]) {
        const bytes = await png(url);
        writeFileSync(join(mapp, `${filnamn}.png`), bytes);
        hash.update(filnamn).update(bytes);
    }
    hash.update(JSON.stringify([ikonDelar.lägen, ikonDelar.bläck, ikonDelar.emojiIkon, ikonDelar.kategoriIkon, ikonDelar.ruta, ikonDelar.reserv]));
    for (const n of ikonDelar.namn) writeFileSync(join(ikonMapp, `${n}.png`), await png(ikonDelar.lösa[n]));
    for (const f of readdirSync(ikonMapp)) {
        if (f.endsWith('.png') && !ikonDelar.namn.includes(f.replace(/\.png$/, ''))) unlinkSync(join(ikonMapp, f));
    }
    writeFileSync(join(appRot, 'src/lib/ikonBilder.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        "import type { ImageRequireSource } from 'react-native';",
        '',
        '/** Ikonerna ensamma i vitt (96 x 96 px) - components/SymbolIkon färgar dem. */',
        'export const IKON_KÄLLOR: Record<string, ImageRequireSource> = {',
        ...ikonDelar.namn.map(n => `    '${n}': require('../../assets/ikoner/${n}.png'),`),
        '};',
        '',
        '/** Brickornas ikonlager: vit med skugga + mask per ikon (cellerna i IKON_LÄGE). */',
        "export const IKON_ARK: ImageRequireSource = require('../../assets/brickor/ikonark.png');",
        '/** Masken i dubbel upplösning, för de valda kropparna. */',
        "export const IKON_ARK_2X: ImageRequireSource = require('../../assets/brickor/ikonark-2x.png');",
        '',
    ].join('\n'));
    writeFileSync(join(appRot, 'src/lib/ikonNycklar.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        '// Tabellerna är avskrivna ur webbens apps/web/src/utils/brickaIcons.ts.',
        `export const IKON_NAMN: readonly string[] = ${JSON.stringify(ikonDelar.namn, null, 4).replace(/"/g, "'")};`,
        '/** Emoji (utan variantväljare och hudton) → ikon. Webbens EMOJI_ICON. */',
        `export const EMOJI_IKON: Record<string, string> = ${JSON.stringify(ikonDelar.emojiIkon, null, 4)};`,
        '/** Kategorins reservikon. Webbens CATEGORY_ICON. */',
        `export const KATEGORI_IKON: Record<string, string> = ${JSON.stringify(ikonDelar.kategoriIkon, null, 4)};`,
        '/** BRICKANS reservikon per kategori (webbens brickaIconName): null = ingen,',
        ' *  emojin ritas (Marknad delar färg med de egna eventens gröna). */',
        `export const BRICK_RESERVIKON: Record<string, string | null> = ${JSON.stringify(ikonDelar.reserv, null, 4)};`,
        '/** Ikonens lager: övre vänstra hörnet (x, y) i brickans ruta och cellen',
        ' *  (ax, ay, w x h) i arket. vit + mask ligger i IKON_ARK (BRICK_RUTA),',
        ' *  mask2x i IKON_ARK_2X (BRICK_RUTA_2X). */',
        'type Cell = { x: number; y: number; ax: number; ay: number; w: number; h: number };',
        `export const IKON_LÄGE: Record<string, { vit: Cell; mask: Cell; mask2x: Cell }> = ${JSON.stringify(ikonDelar.lägen, null, 4)};`,
        '/** Ikonens 24 x 24-rutnät i brickans ruta (px vid DPR 2,5): hörnet och sidan -',
        ' *  där en lös ikon (IKON_KÄLLOR) ska ligga ovanpå en kropp (stadsheron). */',
        `export const IKON_RUTA = ${JSON.stringify(ikonDelar.ruta)} as const;`,
        '/** Ikonens färg per kropp, så som webben ritar den: [r, g, b] för de ljusa',
        ' *  kropparna (masken färgas), null = den vita ikonen med skugga. */',
        `export const KROPP_BLÄCK: Record<string, readonly [number, number, number] | null> = ${JSON.stringify(ikonDelar.bläck, null, 4)};`,
        '',
    ].join('\n'));
    console.log(`${ikonDelar.namn.length} ikoner bakade (ark + assets/ikoner/)`);
    writeFileSync(listfil, JSON.stringify(emojiIds.map(id => delar.emojier[id].emoji), null, 1) + '\n');
    writeFileSync(join(appRot, 'src/lib/emojiBilder.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        "import type { ImageRequireSource } from 'react-native';",
        '',
        '/** Brickornas kroppar utan emoji (lib/emojiBricka sätter ihop dem). */',
        'export const KROPP_KÄLLOR: Record<string, ImageRequireSource> = {',
        ...kroppNamn.map(n => `    '${n}': require('../../assets/brickor/${n}.png'),`),
        '};',
        '',
        '/** Emojierna för sig, beskurna - läget står i emojiNycklar.generated. */',
        'export const EMOJI_KÄLLOR: Record<string, ImageRequireSource> = {',
        ...emojiIds.map(id => `    '${id}': require('../../assets/brickor/emoji/${id}.png'),`),
        '};',
        '',
        '/** Arken med emojierna i dubbel upplösning, för de valda kropparna (#340).',
        ' *  Cellen per emoji står i EMOJI_LÄGE_2X (emojiNycklar.generated). */',
        'export const EMOJI_ARK_2X: readonly ImageRequireSource[] = [',
        ...arkNamn.map(n => `    require('../../assets/brickor/${n}.png'),`),
        '];',
        '',
    ].join('\n'));
    // Utan require, så vitest kan läsa lägena och kropparnas namn.
    const lägen = Object.fromEntries(emojiIds.map(id => [id, { e: delar.emojier[id].emoji, x: delar.emojier[id].x, y: delar.emojier[id].y }]));
    const lägen2x = Object.fromEntries(emojiIds.map(id => {
        const { x, y, ark, ax, ay, w, h } = delar.emojier2x[id];
        return [id, { x, y, ark, ax, ay, w, h }];
    }));
    writeFileSync(join(appRot, 'src/lib/emojiNycklar.generated.ts'), [
        '// GENERERAD av scripts/baka-brickor.mjs - redigera inte för hand.',
        '/** Brickans ruta i px (DPR 2,5) - kroppar och brickor har samma. */',
        `export const BRICK_RUTA = { bredd: ${delar.ruta[0]}, höjd: ${delar.ruta[1]} } as const;`,
        '/** Den valda brickans ruta i px (DPR 5, #340) - vald-kropparna och 2x-emojierna. */',
        `export const BRICK_RUTA_2X = { bredd: ${delar.ruta2x[0]}, höjd: ${delar.ruta2x[1]} } as const;`,
        '/** Ändras när någon kropp eller emoji bakats om - appens diskcache byter mapp. */',
        `export const BAKNING = '${hash.digest('hex').slice(0, 10)}';`,
        `export const KROPP_NYCKLAR: readonly string[] = ${JSON.stringify(kroppNamn, null, 4).replace(/"/g, "'")};`,
        '/** Emojins id → tecknet och övre vänstra hörnet i brickans ruta. */',
        `export const EMOJI_LÄGE: Record<string, { e: string; x: number; y: number }> = ${JSON.stringify(lägen, null, 4)};`,
        '/** 2x-emojin: övre vänstra hörnet (x, y) i den valda brickans 2x-ruta, och',
        ' *  dess cell i arket EMOJI_ARK_2X[ark]: (ax, ay) med måtten w x h. */',
        `export const EMOJI_LÄGE_2X: Record<string, { x: number; y: number; ark: number; ax: number; ay: number; w: number; h: number }> = ${JSON.stringify(lägen2x, null, 4)};`,
        '',
    ].join('\n'));
    console.log(`${kroppNamn.length} kroppar + ${emojiIds.length} emojier bakade (av ${emojier.size} kända)`);
} finally {
    await browser.close();
}
