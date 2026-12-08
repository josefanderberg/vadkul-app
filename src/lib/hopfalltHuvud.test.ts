import { describe, expect, it } from 'vitest';
import { FÄLL_MARGINAL, HOPFÄLLD_TITEL_H, fällDistans, huvudHopfällt, utfälldY } from './hopfalltHuvud';

// Bild, beskrivning, svarsrad, chatt och arrangörsrad ovanför - listan
// börjar 1200 pt ner, toppraden är 70 pt och huvudet krymper 110 pt.
const LISTA = 1200;
const TOPP = 70;
const DISTANS = 110;
const fäll = (scrollY: number, nu: boolean, listY: number | null = LISTA) =>
    huvudHopfällt({ scrollY, listY, överkant: TOPP, distans: DISTANS, nu });

describe('fällDistans', () => {
    it('det som göms minus den ihopfällda titelraden', () => {
        expect(fällDistans({ härkomst: 30, detalj: 120 })).toBe(30 + 120 - HOPFÄLLD_TITEL_H);
    });

    it('utan härkomstrad räknas bara titel + tid/plats + VÄRD/PRIS', () => {
        expect(fällDistans({ härkomst: 0, detalj: 120 })).toBe(120 - HOPFÄLLD_TITEL_H);
    });

    it('aldrig negativ', () => {
        expect(fällDistans({ härkomst: 0, detalj: 10 })).toBe(0);
    });

    it('exakt - bråkdelar avrundas inte bort (innehållet ska stå helt still)', () => {
        expect(fällDistans({ härkomst: 28.333, detalj: 120.667 })).toBeCloseTo(28.333 + 120.667 - HOPFÄLLD_TITEL_H, 6);
    });
});

describe('utfälldY', () => {
    it('drar av distansen som låg överst i innehållet', () => {
        expect(utfälldY(1310, 110)).toBe(1200);
        expect(utfälldY(1200, 0)).toBe(1200);
    });
});

describe('huvudHopfällt', () => {
    it('utfällt ovanför listan', () => {
        expect(fäll(0, false)).toBe(false);
        expect(fäll(LISTA - TOPP - 1, false)).toBe(false);
    });

    it('fälls ihop när listans topp når toppradens underkant', () => {
        expect(fäll(LISTA - TOPP, false)).toBe(true);
        expect(fäll(LISTA + 800, false)).toBe(true);
    });

    it('fladdrar inte vid gränsen: ihopfällt står det kvar inom marginalen', () => {
        expect(fäll(LISTA - TOPP - 1, true)).toBe(true);
        expect(fäll(LISTA - TOPP - FÄLL_MARGINAL, true)).toBe(true);
        expect(fäll(LISTA - TOPP - FÄLL_MARGINAL - 1, true)).toBe(false);
    });

    it('scrollar man upp förbi marginalen fälls det ut', () => {
        expect(fäll(300, true)).toBe(false);
        expect(fäll(0, true)).toBe(false);
    });

    it('ingen lista, inget att fälla', () => {
        expect(fäll(5000, false, null)).toBe(false);
        expect(huvudHopfällt({ scrollY: 5000, listY: LISTA, överkant: TOPP, distans: 0, nu: false })).toBe(false);
    });

    it('aldrig när listan ligger så högt att distansen skulle synas', () => {
        // gräns - marginal = 200 - 70 - 24 = 106 < 110
        expect(fäll(500, false, 200)).toBe(false);
        expect(fäll(500, true, 200)).toBe(false);
        // 204 - 70 - 24 = 110: precis nog
        expect(fäll(500, false, 204)).toBe(true);
    });

    it('ihopfällt ligger scrolläget alltid nedanför distansen', () => {
        for (let listY = 0; listY < 600; listY += 7) {
            for (let y = 0; y < 800; y += 5) {
                if (huvudHopfällt({ scrollY: y, listY, överkant: TOPP, distans: DISTANS, nu: true })) {
                    expect(y).toBeGreaterThanOrEqual(DISTANS);
                }
            }
        }
    });
});
