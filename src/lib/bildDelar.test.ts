import { describe, expect, it } from 'vitest';
import { läggTillIDelar, type BildDel } from './bildDelar';

const bilder = (från: number, antal: number) =>
    Object.fromEntries(Array.from({ length: antal }, (_, i) => [`b${från + i}`, `file:///b${från + i}.png`]));

describe('kartans bildregister i delar (VADKUL#454)', () => {
    it('fyller den sista delen och börjar en ny när den är full', () => {
        const d = läggTillIDelar([], bilder(0, 5), 3);
        expect(d.map(x => Object.keys(x).length)).toEqual([3, 2]);
    });
    it('rör bara den sista delen - de fulla behåller sina objekt', () => {
        const förra = läggTillIDelar([], bilder(0, 5), 3);
        const nästa = läggTillIDelar(förra, bilder(5, 1), 3);
        expect(nästa[0]).toBe(förra[0]);
        expect(nästa[1]).not.toBe(förra[1]);
        expect(nästa.map(x => Object.keys(x).length)).toEqual([3, 3]);
    });
    it('samma delar tillbaka när inget är nytt, och dubbletter hoppas över', () => {
        const förra = läggTillIDelar([], bilder(0, 4), 3);
        expect(läggTillIDelar(förra, bilder(0, 2), 3)).toBe(förra);
        const nästa = läggTillIDelar(förra, { ...bilder(3, 1), ...bilder(4, 1) }, 3);
        const alla = Object.assign({}, ...nästa) as BildDel;
        expect(Object.keys(alla).sort()).toEqual(['b0', 'b1', 'b2', 'b3', 'b4']);
        expect(nästa.reduce((n, x) => n + Object.keys(x).length, 0)).toBe(5);
    });
    it('aldrig mer än max i en del', () => {
        const d = läggTillIDelar([], bilder(0, 200));
        expect(Math.max(...d.map(x => Object.keys(x).length))).toBeLessThanOrEqual(64);
        expect(d.reduce((n, x) => n + Object.keys(x).length, 0)).toBe(200);
    });
});
