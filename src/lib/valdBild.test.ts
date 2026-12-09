import { describe, expect, it } from 'vitest';
import { KROPP_PAD, KROPP_S } from './etikettLagen';
import { VALD_SKALA } from './brickor';
import {
    VALD_ANTAL, VALD_ANTAL_H, VALD_BILD_LÅDA, VALD_BILD_MITT_UPP, VALD_BILD_S, VALD_BILD_VÄXT, VALD_MÄRKE, VALD_MÄRKE_D,
    VALD_SPETS_LYFT, iLådan, valdAntalText, valdBildKällor,
} from './valdBild';

describe('den valda brickan med bild (VADKUL#418)', () => {
    it('droppen är webbens PHOTO_GROW gånger den valda brickan', () => {
        expect(VALD_BILD_VÄXT).toBe(1.4);
        expect(VALD_BILD_S).toBeCloseTo(KROPP_S * VALD_SKALA * 1.4);
        // Spetsen står på den valda GL-brickans spets.
        expect(VALD_SPETS_LYFT).toBe(KROPP_PAD * VALD_SKALA);
    });

    it('vyn rymmer droppen: spetsen mitt i nederkanten, kroppens topp innanför', () => {
        expect(iLådan({ x: 0, upp: 0 })).toEqual({ left: VALD_BILD_LÅDA / 2, top: VALD_BILD_LÅDA });
        const topp = VALD_BILD_MITT_UPP + VALD_BILD_S / 2;
        expect(topp).toBeLessThanOrEqual(VALD_BILD_LÅDA);
    });

    it('märket och siffran ligger innanför vyn och vid kroppens kant', () => {
        for (const [p, r] of [[VALD_MÄRKE, VALD_MÄRKE_D / 2], [VALD_ANTAL, VALD_ANTAL_H / 2]] as const) {
            const { left, top } = iLådan(p);
            expect(left - r).toBeGreaterThanOrEqual(0);
            expect(left + r).toBeLessThanOrEqual(VALD_BILD_LÅDA);
            expect(top - r).toBeGreaterThanOrEqual(0);
            expect(top + r).toBeLessThanOrEqual(VALD_BILD_LÅDA);
        }
        expect(VALD_MÄRKE.x).toBeLessThan(0);
        expect(VALD_ANTAL.x).toBeGreaterThan(0);
        expect(VALD_ANTAL.upp).toBeGreaterThan(VALD_BILD_MITT_UPP);
    });

    it('bilden och miniatyren som platshållare, inget utan användbar adress', () => {
        expect(valdBildKällor(undefined)).toBeNull();
        expect(valdBildKällor('data:image/png;base64,xx')).toBeNull();
        expect(valdBildKällor('https://example.se/bild.jpg')).toEqual({ bild: 'https://example.se/bild.jpg', platshållare: null });
        const bucket = 'https://firebasestorage.googleapis.com/v0/b/x/o/scraped-events%2Fshared%2F0123456789abcdef0123456789abcdef01234567.jpg?alt=media';
        const k = valdBildKällor(bucket);
        expect(k?.bild).toBe(bucket);
    });

    it('siffran som webbens badge', () => {
        expect(valdAntalText(0)).toBe('');
        expect(valdAntalText(3)).toBe('3');
        expect(valdAntalText(120)).toBe('99+');
    });
});
