import { describe, expect, it } from 'vitest';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { byggBrickor } from './kartlager';
import { delaUnderlag, samla } from './inzoomPlatser';
import { sammaLista } from './useStillaUnderlag';

const ev = (id: string, h: number, extra: Partial<AppFeedEvent> = {}): AppFeedEvent => ({
    id,
    title: id,
    time: new Date(2026, 8, 29, h).toISOString(),
    hasSpecificTime: true,
    lat: 59.33,
    lng: 18.06,
    category: 'music',
    ...extra,
});

const NU = new Date(2026, 8, 29, 15).getTime();

/** Brickorna per id - ordningen mellan platserna spelar ingen roll. */
const perId = (fc: GeoJSON.FeatureCollection) => new Map(fc.features.map(f => [String(f.properties?.id), f]));

/** Som kartskärmen: varje del byggs för sig och samlas per läge. */
function lägen(under: readonly AppFeedEvent[], över: readonly AppFeedEvent[] | null) {
    const d = delaUnderlag(under, över);
    const gemensamma = byggBrickor(d.orörda, { nowMs: NU });
    const underDel = byggBrickor(d.underBerörda, { nowMs: NU });
    const överDel = d.överBerörda ? byggBrickor(d.överBerörda, { nowMs: NU }) : null;
    return {
        d,
        gemensamma,
        underDel,
        överDel,
        under: samla(gemensamma, underDel),
        över: överDel ? samla(gemensamma, överDel) : null,
    };
}

// Ett flöde: vanliga event, en kyrka på egen adress, och en kyrka som delar
// adress med en konsert (blandad plats).
const konsert = ev('konsert', 19, { lat: 59.40 });
const teater = ev('teater', 18, { lat: 59.41, category: 'theater' });
const förbi = ev('förbi', 9, { lat: 59.42 });
const kyrkaEgen = ev('kyrka-egen', 17, { lat: 59.50, category: 'other' });
const kyrkaBlandad = ev('kyrka-blandad', 16, { lat: 59.40, category: 'other' });
const flöde = [konsert, teater, förbi, kyrkaEgen, kyrkaBlandad];
const under = [konsert, teater, förbi];
const över = flöde; // som kartansUrval: samma objekt, i flödets ordning

describe('delaUnderlag (VADKUL#454: zoom 13 bygger inte om landet)', () => {
    it('båda lägena har samma brickor som om de byggts var för sig', () => {
        const l = lägen(under, över);
        expect(perId(l.under)).toEqual(perId(byggBrickor(under, { nowMs: NU })));
        expect(perId(l.över!)).toEqual(perId(byggBrickor(över, { nowMs: NU })));
    });
    it('bara de platser källorna ändrar ligger i delarna', () => {
        const l = lägen(under, över);
        expect([...perId(l.gemensamma).keys()].sort()).toEqual(['förbi', 'teater']);
        // Den blandade platsen: konserten ensam under gränsen, båda över den.
        expect(l.underDel.features.map(f => [f.properties.id, f.properties.antal])).toEqual([['konsert', 1]]);
        expect(l.överDel!.features.map(f => [f.properties.id, f.properties.antal]).sort()).toEqual([['kyrka-blandad', 2], ['kyrka-egen', 1]]);
    });
    it('de gemensamma är samma objekt i båda lägena', () => {
        const l = lägen(under, över);
        const g = new Set(l.gemensamma.features);
        expect(l.under.features.filter(f => g.has(f))).toHaveLength(2);
        expect(l.över!.features.filter(f => g.has(f))).toHaveLength(2);
    });
    it('utan inzoom-läge: allt är orört och över saknas', () => {
        const d = delaUnderlag(under, null);
        expect(d.överBerörda).toBeNull();
        expect(d.orörda).toBe(under);
        expect(d.underBerörda).toHaveLength(0);
    });
    it('samma underlag på båda sidor (ingen kyrka i flödet, eller en vald källa): inga delar', () => {
        for (const ö of [under, [...under]]) {
            const d = delaUnderlag(under, ö);
            expect(d.orörda).toBe(under);
            expect(d.underBerörda).toHaveLength(0);
            expect(d.överBerörda).toHaveLength(0);
        }
        const l = lägen(under, [...under]);
        expect(l.över).toBe(l.under);
    });
    it('ett event som bara finns under gränsen räknas också (sökträffar)', () => {
        const l = lägen([konsert, teater], [teater]);
        expect(perId(l.under)).toEqual(perId(byggBrickor([konsert, teater], { nowMs: NU })));
        expect(perId(l.över!)).toEqual(perId(byggBrickor([teater], { nowMs: NU })));
    });
});

describe('sammaLista (VADKUL#454: minuten bygger inte om det som inte ändrats)', () => {
    it('samma objekt i samma ordning', () => {
        expect(sammaLista(under, [...under])).toBe(true);
        expect(sammaLista(null, null)).toBe(true);
        expect(sammaLista([], [])).toBe(true);
    });
    it('ett event till, ett annat objekt eller en annan ordning är en ny lista', () => {
        expect(sammaLista(under, [...under, kyrkaEgen])).toBe(false);
        expect(sammaLista(under, [{ ...konsert }, teater, förbi])).toBe(false);
        expect(sammaLista(under, [teater, konsert, förbi])).toBe(false);
        expect(sammaLista(under, null)).toBe(false);
        expect(sammaLista(null, [])).toBe(false);
    });
});
