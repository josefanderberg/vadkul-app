import { describe, expect, it } from 'vitest';
import { dagPillEtikett, dagPillPå, veckaPillEtikett } from './dagPill';

// Onsdag 9 december 2026.
const IDAG = new Date(2026, 11, 9, 15, 0);

describe('dagpillen (VADKUL#444, webbens dayPill)', () => {
    it('dagens etikett: Idag, Imorgon, veckodagen, sedan datumet', () => {
        expect(dagPillEtikett(0, IDAG)).toBe('Idag');
        expect(dagPillEtikett(1, IDAG)).toBe('Imorgon');
        expect(dagPillEtikett(3, IDAG)).toBe('Lördag');
        expect(dagPillEtikett(11, IDAG)).toBe('20 dec');
    });
    it('veckans etikett: Veckan från idag, annars spannet', () => {
        expect(veckaPillEtikett(0, 7, IDAG)).toBe('Veckan');
        expect(veckaPillEtikett(5, 7, IDAG)).toBe('14-20 dec');
        expect(veckaPillEtikett(20, 7, IDAG)).toBe('29 dec-4 jan');
    });
    it('på när arket står över halva skärmen', () => {
        expect(dagPillPå(500, 800)).toBe(true);
        expect(dagPillPå(400, 800)).toBe(false);
        expect(dagPillPå(500, 0)).toBe(false);
    });
});
