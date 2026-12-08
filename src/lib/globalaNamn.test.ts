/**
 * INGEN FIL FÅR SKUGGA DE GLOBALA NAMN SOM KOMPILATORN SKRIVER IN
 * (josefanderberg/VADKUL#378, 8/12 2026). Appen byggs med React Compiler,
 * som lägger `Symbol.for("react.memo_cache_sentinel")` i varje komponent den
 * memoiserar. #371 importerade ikonkomponenten som `Symbol`, så i de elva
 * filerna pekade `Symbol.for` på komponenten: "undefined is not a function"
 * och felgränsen "Något gick fel" så fort eventkortet ritades (iOS, OTA:n
 * 8/12 05:10). tsc och vitest såg inget - felet uppstår först i
 * kompilatorns utdata. Därför läser testet källkoden direkt.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');

/** Globaler som React Compiler skriver in i utdatan. Bara Symbol: egen
 *  användning av ett skuggat namn (t.ex. MapLibres Map) fångar tsc, men
 *  kompilatorns Symbol.for ser tsc aldrig. */
const GLOBALER = ['Symbol'];

function filer(dir: string): string[] {
    return readdirSync(dir).flatMap(namn => {
        const väg = join(dir, namn);
        if (statSync(väg).isDirectory()) return filer(väg);
        return /\.(ts|tsx)$/.test(namn) && !/\.test\.tsx?$/.test(namn) ? [väg] : [];
    });
}

/** Rader där filen binder ett globalt namn: import, deklaration eller alias. */
function skuggningar(kod: string): string[] {
    const träffar: string[] = [];
    const g = GLOBALER.join('|');
    const importer = /import\s+(type\s+)?\{([^}]*)\}\s+from/g;
    for (const m of kod.matchAll(importer)) {
        if (m[1]) continue; // import type { ... } binder inget vid körning
        for (const del of m[2].split(',')) {
            const bindning = del.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()?.trim();
            if (bindning && GLOBALER.includes(bindning) && !/^type\s/.test(del.trim())) träffar.push(m[0]);
        }
    }
    const standard = new RegExp(`import\\s+(${g})\\b\\s*(?:,|from)`, 'g');
    for (const m of kod.matchAll(standard)) träffar.push(m[0]);
    const dekl = new RegExp(`(?:^|[\\s;(])(?:export\\s+)?(?:default\\s+)?(?:function|class|const|let|var)\\s+(${g})\\b`, 'gm');
    for (const m of kod.matchAll(dekl)) träffar.push(m[0].trim());
    return träffar;
}

describe('globala namn skuggas aldrig', () => {
    it('hittar skuggningen som fällde eventkortet', () => {
        expect(skuggningar("import { Symbol } from '@/components/Symbol';")).toHaveLength(1);
        expect(skuggningar("import { Ikon as Symbol } from './x';")).toHaveLength(1);
        expect(skuggningar('export function Symbol({ emoji }) {}')).toHaveLength(1);
        expect(skuggningar('const Symbol = 1;')).toHaveLength(1);
        expect(skuggningar("import { SymbolIkon } from '@/components/SymbolIkon';")).toHaveLength(0);
        expect(skuggningar('const m = new Map(); Symbol.for("x");')).toHaveLength(0);
        expect(skuggningar("import type { Symbol } from './typer';")).toHaveLength(0);
    });

    it('ingen fil i src binder Symbol', () => {
        const fel = filer(SRC).flatMap(f =>
            skuggningar(readFileSync(f, 'utf8')).map(t => `${relative(SRC, f)}: ${t}`),
        );
        expect(fel).toEqual([]);
    });
});
