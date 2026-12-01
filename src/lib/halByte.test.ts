import { describe, expect, it } from 'vitest';
import { hålDirekt, HÅL_PLATSER, HÅL_STEG_MS, planeraHålByte, stegaHål, TOMT_HÅL, type HålLäge } from './halByte';

// Molnhålet byts en och en (josefanderberg/VADKUL#315, webbens #309).
const kör = (läge: HålLäge, mål: string[]) => planeraHålByte(läge, mål).reduce(stegaHål, läge);

describe('planeraHålByte', () => {
    it('släcker förra hålet baklänges och tänder det nya närmast först, en av varje per steg', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a1', 'a2', 'a3']);
        expect(planeraHålByte(förra, ['n1', 'n2', 'n3'])).toEqual([
            { bort: 'a3', in: 'n1' },
            { bort: 'a2', in: 'n2' },
            { bort: 'a1', in: 'n3' },
        ]);
    });

    it('rör inte det som finns i båda hålen', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a', 'delad']);
        expect(planeraHålByte(förra, ['delad', 'x'])).toEqual([{ bort: 'a', in: 'x' }]);
    });

    it('fortsätter tills båda sidorna är klara', () => {
        expect(planeraHålByte(TOMT_HÅL, ['x', 'y'])).toEqual([
            { bort: null, in: 'x' },
            { bort: null, in: 'y' },
        ]);
        expect(planeraHålByte(hålDirekt(TOMT_HÅL, ['a', 'b']), [])).toEqual([
            { bort: 'b', in: null },
            { bort: 'a', in: null },
        ]);
    });

    it('tio brickor byts på under en halv sekund', () => {
        const förra = hålDirekt(TOMT_HÅL, Array.from({ length: 10 }, (_, i) => `g${i}`));
        const steg = planeraHålByte(förra, Array.from({ length: 10 }, (_, i) => `n${i}`));
        expect(steg).toHaveLength(10);
        expect((steg.length - 1) * HÅL_STEG_MS).toBeLessThan(500);
    });
});

describe('platserna', () => {
    it('har en småkälla per bricka hålet kan tända', () => {
        expect(TOMT_HÅL.platser).toHaveLength(HÅL_PLATSER);
        expect(HÅL_PLATSER).toBe(10);
    });

    it('den nya brickan tar platsen som just tömdes, de andra står still', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a', 'b', 'c']);
        const efter = stegaHål(förra, { bort: 'b', in: 'x' });
        expect(efter.platser.slice(0, 3)).toEqual(['a', 'x', 'c']);
        expect(efter.ordning).toEqual(['a', 'c', 'x']);
    });

    it('ett helt byte landar på exakt det nya hålet', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a', 'b', 'c', 'kvar']);
        const efter = kör(förra, ['kvar', 'x', 'y']);
        expect([...efter.ordning].sort()).toEqual(['kvar', 'x', 'y']);
        expect(efter.platser.filter(Boolean).sort()).toEqual(['kvar', 'x', 'y']);
        // Den som stod kvar flyttade aldrig - dess källa skickas inte om.
        expect(efter.platser.indexOf('kvar')).toBe(förra.platser.indexOf('kvar'));
    });

    it('ett avbrutet byte kan planeras om från där det stannade', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a', 'b']);
        const halvvägs = stegaHål(förra, planeraHålByte(förra, ['x', 'y'])[0]);
        const efter = kör(halvvägs, ['p', 'q']);
        expect([...efter.ordning].sort()).toEqual(['p', 'q']);
        expect(efter.platser.filter(Boolean).sort()).toEqual(['p', 'q']);
    });

    it('direktbytet behåller de som står kvar på sin plats', () => {
        const förra = hålDirekt(TOMT_HÅL, ['a', 'b', 'c']);
        const efter = hålDirekt(förra, ['c', 'd']);
        expect(efter.platser.indexOf('c')).toBe(2);
        expect(efter.platser.filter(Boolean).sort()).toEqual(['c', 'd']);
        expect(hålDirekt(efter, []).platser.every(k => k === null)).toBe(true);
    });

    it('tar aldrig fler än platserna räcker till', () => {
        const många = Array.from({ length: 14 }, (_, i) => `e${i}`);
        expect(hålDirekt(TOMT_HÅL, många).ordning).toHaveLength(HÅL_PLATSER);
    });
});
