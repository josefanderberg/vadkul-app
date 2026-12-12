import { describe, expect, it } from 'vitest';
import { droppRuta, etikettMått, etikettRuta, etikettRutaMått, lägesOrdning, sammaLägen, väljEtikettLägen, type EtikettLäge } from './bildEtikettLage';

const YTA = { x0: 0, y0: 0, x1: 390, y1: 800 };

describe('bildbrickans etikett där den får plats (VADKUL#446, webbens #406)', () => {
    it('under när det är fritt', () => {
        const l = väljEtikettLägen([{ nyckel: 'a', p: { x: 195, y: 400 } }], [], YTA);
        expect(l.get('a')).toBe('under');
    });
    it('en bildbricka under knuffar etiketten åt sidan, inåt mot mitten först', () => {
        const l = väljEtikettLägen([
            { nyckel: 'a', p: { x: 120, y: 300 } },
            { nyckel: 'b', p: { x: 120, y: 420 } },
        ], [], YTA);
        expect(l.get('a')).toBe('hoger');
        // b:s etikett kolliderar inte med a:s droppe eller etikett.
        const ra = etikettRuta(l.get('a') as EtikettLäge, { x: 120, y: 300 });
        const rb = etikettRuta(l.get('b') as EtikettLäge, { x: 120, y: 420 });
        expect(ra.x0 < rb.x1 && rb.x0 < ra.x1 && ra.y0 < rb.y1 && rb.y0 < ra.y1).toBe(false);
        const da = droppRuta({ x: 120, y: 300 });
        expect(rb.x0 < da.x1 && da.x0 < rb.x1 && rb.y0 < da.y1 && da.y0 < rb.y1).toBe(false);
    });
    it('sidans ordning är webbens (VADKUL#454): vid kanterna inåt först, sedan under, över och utåt', () => {
        expect(lägesOrdning(195, 390)).toEqual(['under', 'hoger', 'vanster', 'over']);
        expect(lägesOrdning(350, 390)).toEqual(['vanster', 'under', 'over', 'hoger']);
        expect(lägesOrdning(40, 390)).toEqual(['hoger', 'under', 'over', 'vanster']);
    });
    it('det förra läget står kvar så länge det är fritt', () => {
        const förra = new Map([['a', 'over' as const]]);
        expect(väljEtikettLägen([{ nyckel: 'a', p: { x: 195, y: 400 } }], [], YTA, förra).get('a')).toBe('over');
    });
    it('vid nederkanten väljs ett läge som ryms på skärmen', () => {
        const l = väljEtikettLägen([{ nyckel: 'a', p: { x: 195, y: 790 } }], [], YTA);
        expect(l.get('a')).not.toBe('under');
    });
    it('hinder (en vanlig bricka) räknas', () => {
        const hinder = [etikettRuta('under', { x: 195, y: 400 })];
        expect(väljEtikettLägen([{ nyckel: 'a', p: { x: 195, y: 400 } }], hinder, YTA).get('a')).not.toBe('under');
    });
});

describe('ryms inget läge göms etiketten, som på webben (VADKUL#454)', () => {
    const krock = (x: ReturnType<typeof etikettRuta>, y: ReturnType<typeof etikettRuta>) =>
        x.x0 < y.x1 && y.x0 < x.x1 && x.y0 < y.y1 && y.y0 < x.y1;
    it('alla lägen blockerade: dold, aldrig ovanpå brickorna', () => {
        const a = { nyckel: 'a', p: { x: 195, y: 400 } };
        const hinder = (['under', 'over', 'hoger', 'vanster'] as const).map(l => etikettRuta(l, a.p));
        expect(väljEtikettLägen([a], hinder, YTA, new Map([['a', 'over' as const]])).get('a')).toBe('dold');
    });
    it('två fotobrickor sida vid sida: aldrig två etiketter på varandra eller bakom en droppe', () => {
        const a = { nyckel: 'a', p: { x: 160, y: 500 } };
        const b = { nyckel: 'b', p: { x: 240, y: 500 } };
        const förra = new Map([['a', 'over' as const], ['b', 'over' as const]]);
        const l = väljEtikettLägen([a, b], [], YTA, förra);
        const rutor = ([a, b] as const).flatMap(pl => {
            const v = l.get(pl.nyckel)!;
            return v === 'dold' ? [] : [{ pl, r: etikettRuta(v as EtikettLäge, pl.p) }];
        });
        if (rutor.length === 2) expect(krock(rutor[0].r, rutor[1].r)).toBe(false);
        for (const { pl, r } of rutor) {
            const annan = pl === a ? b : a;
            expect(krock(r, droppRuta(annan.p))).toBe(false);
        }
        expect(l.get('a')).toBe('over');
    });
    it('en gömd etikett provar alla lägen igen nästa gång', () => {
        const a = { nyckel: 'a', p: { x: 195, y: 400 } };
        expect(väljEtikettLägen([a], [], YTA, new Map([['a', 'dold' as const]])).get('a')).toBe('under');
    });
});

describe('etikettens mått (VADKUL#454)', () => {
    const NU = new Date(2026, 11, 12, 12).getTime();
    const ev = (title: string, extra: Record<string, unknown> = {}) =>
        ({ id: title, title, time: new Date(2026, 11, 12, 18).toISOString(), hasSpecificTime: true, ...extra });
    it('en kort titel ger en smal ruta, en lång når etikettens bredd', () => {
        const kort = etikettMått([ev('Vocal Xmas')], NU, new Set());
        expect(kort.bredd).toBeLessThan(100);
        const lång = etikettMått([ev('The Christmas Spirit of Princesses')], NU, new Set());
        expect(lång.bredd).toBeGreaterThan(kort.bredd);
        expect(lång.bredd).toBeLessThanOrEqual(160);
    });
    it('raden med tid och arrangör gör rutan högre, och högen räknas på sin största', () => {
        const utan = etikettMått([ev('Vocal Xmas')], NU, new Set());
        const med = etikettMått([ev('Vocal Xmas', { pop: true, hostName: 'Nygatan 6' })], NU, new Set());
        expect(med.höjd).toBeGreaterThan(utan.höjd);
        const hög = etikettMått([ev('Jazz'), ev('Vocal Xmas', { pop: true, hostName: 'Nygatan 6' })], NU, new Set());
        expect(hög).toEqual(med);
    });
    it('den smala rutan sitter där vyn ritar texten', () => {
        const m = { bredd: 80, höjd: 20 };
        const p = { x: 200, y: 400 };
        const under = etikettRutaMått('under', p, m);
        expect((under.x0 + under.x1) / 2).toBe(200);
        expect(etikettRutaMått('hoger', p, m).x0).toBe(etikettRuta('hoger', p).x0);
        expect(etikettRutaMått('vanster', p, m).x1).toBe(etikettRuta('vanster', p).x1);
    });
});

describe('sammaLägen (VADKUL#454)', () => {
    it('samma lägen för samma brickor räknas som lika, så kartskärmen behåller sin Map', () => {
        const platser = [{ nyckel: 'a', p: { x: 195, y: 400 } }, { nyckel: 'b', p: { x: 100, y: 200 } }];
        const förra = väljEtikettLägen(platser, [], YTA);
        const nya = väljEtikettLägen(platser, [], YTA, förra);
        expect(nya).not.toBe(förra);
        expect(sammaLägen(förra, nya)).toBe(true);
    });
    it('ett annat läge, en ny eller en borttagen bricka är en ändring', () => {
        const a = new Map([['a', 'under' as const]]);
        expect(sammaLägen(a, new Map([['a', 'over' as const]]))).toBe(false);
        expect(sammaLägen(a, new Map([['a', 'under' as const], ['b', 'under' as const]]))).toBe(false);
        expect(sammaLägen(a, new Map())).toBe(false);
    });
});
