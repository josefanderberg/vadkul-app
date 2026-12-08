import { describe, expect, it } from 'vitest';
import { dimRutor, GUIDE_MÅL, GUIDE_STEG, guideStegFör, hålRunt, rutanNere, textAvtryck, type GuideMålId } from './guide';

describe('guidens steg', () => {
    it('börjar med kartan utan knapp och slutar på ?-knappen', () => {
        expect(GUIDE_STEG[0].mål).toBeNull();
        expect(GUIDE_STEG.at(-1)?.mål).toBe('guideKnapp');
    });

    it('har unika id:n och unika texter (texten är röstfilens namn)', () => {
        expect(new Set(GUIDE_STEG.map(s => s.id)).size).toBe(GUIDE_STEG.length);
        expect(new Set(GUIDE_STEG.map(s => textAvtryck(s.text))).size).toBe(GUIDE_STEG.length);
    });

    it('har inga tankstreck i texterna', () => {
        for (const s of GUIDE_STEG) expect(s.text).not.toMatch(/[–—]/);
    });

    it('GUIDE_MÅL är stegens knappar', () => {
        expect(GUIDE_MÅL).toEqual(GUIDE_STEG.flatMap(s => (s.mål ? [s.mål] : [])));
    });

    it('hoppar över steg vars knapp inte syns', () => {
        const synliga = new Set<GuideMålId>(['plattan', 'guideKnapp']);
        expect(guideStegFör(synliga).map(s => s.id)).toEqual(['karta', 'plattan', 'guideKnapp']);
    });

    it('visar steget utan knapp även när inget syns', () => {
        expect(guideStegFör(new Set()).map(s => s.id)).toEqual(['karta']);
    });
});

describe('textAvtryck', () => {
    it('är FNV-1a 32 bitar (inspelningsskriptet räknar likadant)', () => {
        expect(textAvtryck('')).toBe('811c9dc5');
        expect(textAvtryck('a')).toBe('e40c292c');
        expect(textAvtryck('foobar')).toBe('bf9cf968');
    });

    it('är alltid 8 hextecken och ändras med texten', () => {
        expect(textAvtryck('Hej')).toMatch(/^[0-9a-f]{8}$/);
        expect(textAvtryck('Hej')).not.toBe(textAvtryck('Hej!'));
    });

    it('räknar åäö som tecken, inte bytes', () => {
        expect(textAvtryck('ö')).not.toBe(textAvtryck('o'));
    });
});

describe('hålet och nertoningen', () => {
    it('lägger luft runt knappen', () => {
        expect(hålRunt({ x: 100, y: 50, w: 46, h: 46 }, 400, 800)).toEqual({ x: 94, y: 44, w: 58, h: 58 });
    });

    it('klipper hålet mot skärmen', () => {
        expect(hålRunt({ x: 2, y: 790, w: 20, h: 20 }, 400, 800)).toEqual({ x: 0, y: 784, w: 28, h: 16 });
    });

    it('fyra rutor täcker allt utom hålet', () => {
        const bredd = 400;
        const höjd = 800;
        const hål = { x: 100, y: 200, w: 50, h: 40 };
        const rutor = dimRutor(hål, bredd, höjd);
        expect(rutor).toHaveLength(4);
        const yta = rutor.reduce((sum, r) => sum + r.w * r.h, 0);
        expect(yta).toBe(bredd * höjd - hål.w * hål.h);
        for (const r of rutor) {
            const överlapp = r.x < hål.x + hål.w && hål.x < r.x + r.w && r.y < hål.y + hål.h && hål.y < r.y + r.h;
            expect(överlapp).toBe(false);
        }
    });

    it('tar bort tomma rutor när hålet ligger mot kanten', () => {
        expect(dimRutor({ x: 0, y: 0, w: 50, h: 50 }, 400, 800)).toHaveLength(2);
    });
});

describe('rutanNere', () => {
    it('står nere för knappar uppe och för steget utan knapp', () => {
        expect(rutanNere({ x: 10, y: 60, w: 46, h: 46 }, 800)).toBe(true);
        expect(rutanNere(null, 800)).toBe(true);
    });

    it('står uppe för knappar nere, så den aldrig täcker knappen', () => {
        expect(rutanNere({ x: 30, y: 600, w: 330, h: 64 }, 800)).toBe(false);
    });
});
