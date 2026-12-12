import { afterEach, describe, expect, it } from 'vitest';
import {
    bildrutor, femTryck, läsFelsökning, på, prenumereraFelsökning, sättMätare, växlaBrytare, återställFelsökning,
} from './felsokning';

afterEach(() => återställFelsökning());

describe('felsökningens brytare (VADKUL#454)', () => {
    it('allt är på från start, och en brytare slår av och på', () => {
        expect(på(läsFelsökning(), 'moln')).toBe(true);
        // Tidsraden är färgad text som standard - chipbilderna laggade (VADKUL#454).
        expect(på(läsFelsökning(), 'chipbilder')).toBe(false);
        växlaBrytare('moln');
        expect(på(läsFelsökning(), 'moln')).toBe(false);
        expect(på(läsFelsökning(), 'vader')).toBe(true);
        växlaBrytare('moln');
        expect(på(läsFelsökning(), 'moln')).toBe(true);
    });
    it('lyssnarna får veta, och återställningen slår på allt', () => {
        let n = 0;
        const sluta = prenumereraFelsökning(() => { n++; });
        växlaBrytare('chip');
        sättMätare(true);
        sättMätare(true);
        expect(n).toBe(2);
        återställFelsökning();
        expect([...läsFelsökning().av]).toEqual(['chipbilder']);
        expect(läsFelsökning().mätare).toBe(false);
        sluta();
        växlaBrytare('chip');
        expect(n).toBe(3);
    });
});

describe('bildrutemätaren', () => {
    it('räknar rutorna den senaste sekunden och det längsta glappet', () => {
        const tider = Array.from({ length: 60 }, (_, i) => 1000 + i * 16);
        const r = bildrutor(tider, 2000);
        expect(r.perSekund).toBe(60);
        expect(r.längstaMs).toBe(56);
    });
    it('ett stopp syns som ett långt glapp', () => {
        const r = bildrutor([1000, 1016, 1032, 1500, 1516], 1520);
        expect(r.perSekund).toBe(5);
        expect(r.längstaMs).toBe(468);
    });
    it('inga rutor = 0 per sekund', () => {
        expect(bildrutor([], 5000)).toEqual({ perSekund: 0, längstaMs: 0 });
    });
});

describe('fem tryck', () => {
    it('öppnar på femte trycket inom tre sekunder', () => {
        let tider: number[] = [];
        for (const t of [0, 300, 600, 900]) {
            const r = femTryck(tider, t);
            expect(r.öppna).toBe(false);
            tider = r.tider;
        }
        expect(femTryck(tider, 1200).öppna).toBe(true);
    });
    it('för långsamma tryck räknas inte', () => {
        const r = femTryck([0, 1000, 2000, 3500], 4000);
        expect(r.öppna).toBe(false);
        expect(r.tider).toEqual([1000, 2000, 3500, 4000]);
    });
});
