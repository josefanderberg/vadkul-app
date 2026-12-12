import { describe, expect, it } from 'vitest';
import { expression, featureFilter, latest } from '@maplibre/maplibre-gl-style-spec';
import { KATEGORI_FILTER, medUtanTitel, RAD_GRÖN, RAD_GUL, TITEL_FILTER, TITEL_TEXT, TITEL_TEXT_SOM_TEXT, TITEL_TEXT_UTAN_RAD, VALD_TITEL_TEXT } from './titelUttryck';

/** Tolka text-field som MapLibre gör och plocka ut avsnitten. */
function avsnitt(uttryck: unknown, egenskaper: Record<string, unknown>) {
    const tolkad = expression.createExpression(uttryck, 'layers[0].layout.text-field', latest.layout_symbol['text-field'] as never);
    expect(tolkad.result, JSON.stringify((tolkad as { value?: unknown }).value)).toBe('success');
    const värde = (tolkad as { value: { evaluate: (g: unknown, f: unknown) => { sections: { text: string; image?: { name: string } | null; textColor?: unknown }[] } } })
        .value.evaluate({ zoom: 14 }, { properties: egenskaper, type: 'Point' });
    return värde.sections.map(s => ({ text: s.text, bild: s.image?.name ?? null, färg: s.textColor ?? null }));
}

describe('titlarnas tidsrad (VADKUL#446) tolkas av MapLibre', () => {
    it('titel, radbrytning, tidschip, gratischip och pris', () => {
        const s = avsnitt(TITEL_TEXT, { titel: 'Jazz', harRad: true, chip: 'chip:t:om 45 min', gratisChip: 'chip:none', rad: ' 160 kr', radGul: false });
        expect(s.map(x => x.text || x.bild)).toEqual(['Jazz', '\n', 'chip:t:om 45 min', 'chip:none', ' 160 kr']);
    });
    it('utan rad: bara titeln och de genomskinliga bildplatserna', () => {
        const s = avsnitt(TITEL_TEXT, { titel: 'Jazz' });
        expect(s.filter(x => x.text).map(x => x.text)).toEqual(['Jazz']);
        expect(s.filter(x => x.bild).map(x => x.bild)).toEqual(['chip:none', 'chip:none']);
    });
    it('ett klockslag utan chip är varmt gult', () => {
        const s = avsnitt(TITEL_TEXT, { titel: 'Jazz', harRad: true, rad: '19:07', radGul: true });
        const sista = s[s.length - 1];
        expect(sista.text).toBe('19:07');
        expect(JSON.stringify(sista.färg)).toContain(String(parseInt(RAD_GUL.slice(1, 3), 16) / 255).slice(0, 4));
    });
    it('den valdas inforad på egen rad', () => {
        const s = avsnitt(VALD_TITEL_TEXT, { titel: 'Jazz', info: '19:00 · Pustervik · 420 kr' });
        expect(s.map(x => x.text)).toEqual(['Jazz', '\n', '19:00 · Pustervik · 420 kr']);
        expect(avsnitt(VALD_TITEL_TEXT, { titel: 'Jazz' }).map(x => x.text).join('')).toBe('Jazz');
    });
});

describe('bara raka lägen för titlar med rad (VADKUL#446, webbens #415)', () => {
    const ok = (i: number, p: Record<string, unknown>) =>
        featureFilter(TITEL_FILTER[i] as never, `layers[${i}].filter`).filter({ zoom: 14 } as never, { properties: p, type: 'Point' } as never);
    it('utan rad: alla åtta lägen', () => {
        for (let i = 0; i < TITEL_FILTER.length; i++) expect(ok(i, { past: false, side: 0 })).toBe(true);
    });
    it('med rad: bara de fyra raka, och aldrig för passerade', () => {
        const tillåtna = TITEL_FILTER.map((_, i) => ok(i, { past: false, side: 0, harRad: true }));
        expect(tillåtna.filter(Boolean)).toHaveLength(4);
        expect(ok(0, { past: true, harRad: true })).toBe(false);
    });
});

describe('tidsraden som text, utan bilder (VADKUL#454)', () => {
    const färg = (hex: string) => String(parseInt(hex.slice(1, 3), 16) / 255).slice(0, 4);
    it('tid, Gratis och pris som färgad text - inga bilder i texten', () => {
        const s = avsnitt(TITEL_TEXT_SOM_TEXT, { titel: 'Jazz', harRad: true, chipText: 'om 45 min', gratisChip: 'chip:gratis', rad: '' });
        expect(s.every(x => x.bild === null)).toBe(true);
        expect(s.map(x => x.text).join('')).toBe('Jazz\nom 45 min Gratis');
        expect(JSON.stringify(s.find(x => x.text === 'om 45 min')!.färg)).toContain(färg(RAD_GUL));
        expect(JSON.stringify(s.find(x => x.text === ' Gratis')!.färg)).toContain(färg(RAD_GRÖN));
    });
    it('tid och pris, och Gratis ensam utan mellanslag före', () => {
        const pris = avsnitt(TITEL_TEXT_SOM_TEXT, { titel: 'Jazz', harRad: true, chipText: '19:00', gratisChip: 'chip:none', rad: '\u00a0160\u00a0kr' });
        expect(pris.map(x => x.text).join('')).toBe('Jazz\n19:00\u00a0160\u00a0kr');
        const gratis = avsnitt(TITEL_TEXT_SOM_TEXT, { titel: 'Jazz', harRad: true, chipText: '', gratisChip: 'chip:gratis', rad: '' });
        expect(gratis.map(x => x.text).join('')).toBe('Jazz\nGratis');
    });
    it('utan rad: bara titeln, och utan-raden är bara titeln', () => {
        expect(avsnitt(TITEL_TEXT_SOM_TEXT, { titel: 'Jazz' }).map(x => x.text).join('')).toBe('Jazz');
        expect(avsnitt(TITEL_TEXT_UTAN_RAD, { titel: 'Jazz', harRad: true, chipText: '19:00' }).map(x => x.text).join('')).toBe('Jazz');
    });
});

describe('fotobrickornas plats får ingen karttitel (VADKUL#454)', () => {
    const ok = (filter: unknown, p: Record<string, unknown>) =>
        featureFilter(filter as never, 'filter').filter({ zoom: 14 } as never, { properties: p, type: 'Point' } as never);
    it('inget titelläge och ingen kategori för en bricka med utanTitel', () => {
        for (const f of TITEL_FILTER) {
            expect(ok(f, { past: false, side: 0, utanTitel: true })).toBe(false);
            expect(ok(f, { past: false, side: 0 })).toBe(true);
        }
        expect(ok(KATEGORI_FILTER, { past: false, utanTitel: true })).toBe(false);
        expect(ok(KATEGORI_FILTER, { past: false })).toBe(true);
        expect(ok(KATEGORI_FILTER, { past: true })).toBe(false);
    });
    it('medUtanTitel märker bara fotobrickorna och behåller de andras objekt', () => {
        const fc = { type: 'FeatureCollection', features: [{ properties: { id: 'a' } }, { properties: { id: 'b' } }] };
        const ut = medUtanTitel(fc, new Set(['b']));
        expect(ut.features[0]).toBe(fc.features[0]);
        expect(ut.features[1].properties).toEqual({ id: 'b', utanTitel: true });
        expect(medUtanTitel(fc, new Set(['x']))).toBe(fc);
        expect(medUtanTitel(fc, new Set())).toBe(fc);
    });
});
