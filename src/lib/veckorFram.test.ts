import { describe, expect, it } from 'vitest';
import { veckorFramEtikett } from './veckorFram';

describe('veckorFramEtikett (webbens weeksAheadLabel)', () => {
    it('visar inget idag och de sex närmaste dagarna', () => {
        for (let d = 0; d <= 6; d++) expect(veckorFramEtikett(d)).toBeNull();
    });

    it('säger 1v+ från dag 7 till dag 13', () => {
        expect(veckorFramEtikett(7)).toBe('1v+');
        expect(veckorFramEtikett(13)).toBe('1v+');
    });

    it('räknar hela veckor längre fram', () => {
        expect(veckorFramEtikett(14)).toBe('2v+');
        expect(veckorFramEtikett(20)).toBe('2v+');
        expect(veckorFramEtikett(21)).toBe('3v+');
        expect(veckorFramEtikett(60)).toBe('8v+');
    });

    it('tål bakåt och skräpvärden', () => {
        expect(veckorFramEtikett(-1)).toBeNull();
        expect(veckorFramEtikett(Number.NaN)).toBeNull();
    });
});
