/**
 * Spelar in guidens repliker (josefanderberg/VADKUL#384) med ElevenLabs, som
 * herotagz scripts/guiderost.py gör för Professor Blipp.
 *
 * Läser stegen och textAvtryck DIREKT ur src/lib/guide.ts (Node 22.18+ läser
 * TypeScript utan byggsteg), så filnamnen räknas med samma kod som appen.
 * Sparar assets/guide/rost-<avtryck>.mp3 och skriver om
 * src/lib/guideRost.generated.ts med de inspelningar som finns för dagens
 * texter. En text som redan har en fil hoppas över, så skriptet går att köra
 * om när en text ändrats.
 *
 * Kör från vadkul-app/ (MacBookens node: PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"):
 *   node scripts/guiderost.mjs --lista                 # texterna och filnamnen, inget nät
 *   node scripts/guiderost.mjs --rost <röst-id> --prov # spela in första repliken, för att lyssna
 *   node scripts/guiderost.mjs --rost <röst-id>        # spela in allt som saknas
 *   node scripts/guiderost.mjs --stada                 # ta bort filer vars text inte finns kvar
 *
 * Nyckeln läses ur ELEVENLABS_API_KEY, annars ur ~/.config/vadkul/elevenlabs.env
 * och sist herotagz ~/.herotagz/elevenlabs.env (rad ELEVENLABS_API_KEY=...).
 * Den ska aldrig in i git. Röst-id:t står på röstens sida hos ElevenLabs.
 *
 * Lägg aldrig till ett npm-script för det: `scripts` i package.json ingår i
 * OTA-avtrycket.
 */
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const här = dirname(fileURLToPath(import.meta.url));
const appRot = resolve(här, '..');
const UT = join(appRot, 'assets', 'guide');
const GENERERAD = join(appRot, 'src', 'lib', 'guideRost.generated.ts');
const MODELL = 'eleven_multilingual_v2';

let guide;
try {
    guide = await import(join(appRot, 'src', 'lib', 'guide.ts'));
} catch (fel) {
    console.error(`Kunde inte läsa src/lib/guide.ts (${fel.message}).`);
    console.error('Kräver Node 22.18 eller nyare: PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH" node scripts/guiderost.mjs');
    process.exit(1);
}
const { GUIDE_STEG, textAvtryck } = guide;

const args = process.argv.slice(2);
const flagga = namn => args.includes(namn);
const värde = namn => {
    const i = args.indexOf(namn);
    return i >= 0 ? args[i + 1] : undefined;
};

const filnamn = text => `rost-${textAvtryck(text)}.mp3`;

function nyckel() {
    if (process.env.ELEVENLABS_API_KEY?.trim()) return process.env.ELEVENLABS_API_KEY.trim();
    for (const fil of [join(homedir(), '.config', 'vadkul', 'elevenlabs.env'), join(homedir(), '.herotagz', 'elevenlabs.env')]) {
        if (!existsSync(fil)) continue;
        for (const rad of readFileSync(fil, 'utf8').split('\n')) {
            const m = rad.match(/^\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*"?([^"\s]+)"?/);
            if (m) return m[1];
        }
    }
    console.error('Ingen ElevenLabs-nyckel: sätt ELEVENLABS_API_KEY eller lägg den i ~/.config/vadkul/elevenlabs.env');
    process.exit(1);
}

async function spelaIn(text, röst, key) {
    const svar = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(röst)}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({
            text,
            model_id: MODELL,
            voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
        }),
    });
    if (!svar.ok) throw new Error(`HTTP ${svar.status}: ${(await svar.text()).slice(0, 300)}`);
    return Buffer.from(await svar.arrayBuffer());
}

/** Skriver om den genererade filen med inspelningarna som finns för dagens texter. */
function skrivGenererad() {
    const rader = GUIDE_STEG
        .filter(s => existsSync(join(UT, filnamn(s.text))))
        .map(s => `    '${textAvtryck(s.text)}': require('../../assets/guide/${filnamn(s.text)}'), // ${s.id}`);
    writeFileSync(GENERERAD, [
        '// GENERERAD av scripts/guiderost.mjs - redigera inte för hand.',
        '',
        '/** Guidens inspelade repliker, nyckel = textAvtryck(text) i lib/guide. */',
        'export const RÖST_FILER: Readonly<Record<string, number>> = {',
        ...rader,
        '};',
        '',
    ].join('\n'));
    console.log(`${rader.length} av ${GUIDE_STEG.length} repliker inspelade -> src/lib/guideRost.generated.ts`);
}

if (flagga('--lista')) {
    for (const s of GUIDE_STEG) {
        const finns = existsSync(join(UT, filnamn(s.text))) ? 'finns ' : 'saknas';
        console.log(`${finns}  ${filnamn(s.text)}  ${s.id}: ${s.text}`);
    }
    process.exit(0);
}

if (flagga('--stada')) {
    const aktuella = new Set(GUIDE_STEG.map(s => filnamn(s.text)));
    const gamla = existsSync(UT) ? readdirSync(UT).filter(f => /^rost-[0-9a-f]{8}\.mp3$/.test(f) && !aktuella.has(f)) : [];
    for (const f of gamla) {
        unlinkSync(join(UT, f));
        console.log(`borttagen: ${f}`);
    }
    if (gamla.length === 0) console.log('Inga gamla inspelningar.');
    skrivGenererad();
    process.exit(0);
}

const röst = värde('--rost');
if (!röst) {
    console.error('Ange rösten: node scripts/guiderost.mjs --rost <röst-id> (eller --lista)');
    process.exit(1);
}
const key = nyckel();
mkdirSync(UT, { recursive: true });
const saknas = GUIDE_STEG.filter(s => !existsSync(join(UT, filnamn(s.text))));
const attSpela = flagga('--prov') ? saknas.slice(0, 1) : saknas;
if (attSpela.length === 0) console.log('Allt är redan inspelat.');
for (const s of attSpela) {
    process.stdout.write(`${s.id} ... `);
    try {
        const ljud = await spelaIn(s.text, röst, key);
        writeFileSync(join(UT, filnamn(s.text)), ljud);
        console.log(`${filnamn(s.text)} (${Math.round(ljud.length / 1024)} kB)`);
    } catch (fel) {
        console.log(`MISSLYCKADES: ${fel.message}`);
        process.exitCode = 1;
    }
}
skrivGenererad();
