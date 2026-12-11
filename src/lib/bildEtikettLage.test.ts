import { describe, expect, it } from 'vitest';
import { droppRuta, etikettRuta, lägesOrdning, sammaLägen, väljEtikettLägen } from './bildEtikettLage';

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
        const ra = etikettRuta(l.get('a')!, { x: 120, y: 300 });
        const rb = etikettRuta(l.get('b')!, { x: 120, y: 420 });
        expect(ra.x0 < rb.x1 && rb.x0 < ra.x1 && ra.y0 < rb.y1 && rb.y0 < ra.y1).toBe(false);
        const da = droppRuta({ x: 120, y: 300 });
        expect(rb.x0 < da.x1 && da.x0 < rb.x1 && rb.y0 < da.y1 && da.y0 < rb.y1).toBe(false);
    });
    it('på högra sidan går vänster före höger', () => {
        expect(lägesOrdning(350, 390)).toEqual(['under', 'vanster', 'hoger', 'over']);
        expect(lägesOrdning(60, 390)).toEqual(['under', 'hoger', 'vanster', 'over']);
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
