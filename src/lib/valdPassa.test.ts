import { describe, expect, it } from 'vitest';
import { VALD_UTSTRÄCKNING, valdFlytt } from './valdPassa';

const YTA = { vänster: 8, topp: 120, höger: 382, botten: 650 };

describe('hela den valda brickan syns (VADKUL#446, webbens selectedPinNudge #409)', () => {
    it('ingen flytt när den redan ryms', () => {
        expect(valdFlytt({ x: 195, y: 400 }, YTA)).toEqual({ dx: 0, dy: 0 });
    });
    it('nära överkanten flyttas den ner så att toppen syns', () => {
        const { dx, dy } = valdFlytt({ x: 195, y: 200 }, YTA);
        expect(dx).toBe(0);
        expect(dy).toBeCloseTo(120 - (200 - VALD_UTSTRÄCKNING.upp));
    });
    it('nära sidan flyttas den in', () => {
        expect(valdFlytt({ x: 20, y: 400 }, YTA).dx).toBeGreaterThan(0);
        expect(valdFlytt({ x: 380, y: 400 }, YTA).dx).toBeLessThan(0);
    });
    it('små flyttar under 4 pt görs inte', () => {
        const y = 120 + VALD_UTSTRÄCKNING.upp - 2;
        expect(valdFlytt({ x: 195, y }, YTA).dy).toBe(0);
    });
});
