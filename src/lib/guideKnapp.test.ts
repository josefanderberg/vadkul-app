import { describe, expect, it } from 'vitest';
import { DAG_BOTTEN, DAG_PLATTA_BREDD, DAG_PLATTA_HÖJD } from './dagValjareMatt';
import { ATTRIBUTION, dagväljarensYtor, GUIDE_KNAPP, guideKnappLäge, type Plattform } from './guideKnapp';

/** Knappens ruta från nederkanten, som i guideKnapp. */
function knappYta(bredd: number, l: { right: number; bottom: number }) {
    return { x0: bredd - l.right - GUIDE_KNAPP, x1: bredd - l.right, y0: l.bottom, y1: l.bottom + GUIDE_KNAPP };
}

function krockarMedDagväljaren(bredd: number, l: { right: number; bottom: number }): boolean {
    const k = knappYta(bredd, l);
    return dagväljarensYtor(bredd).some(y => k.x0 < y.x1 && y.x0 < k.x1 && k.y0 < y.y1 && y.y0 < k.y1);
}

describe('guideknappens läge', () => {
    it('står rakt ovanför ⓘ på Josefs iPhone Air (420 pt)', () => {
        const l = guideKnappLäge({ bredd: 420, bottenInsats: 34, plattform: 'ios' });
        expect(l.läge).toBe('ovanför');
        const i = ATTRIBUTION.ios;
        expect(l.bottom).toBeGreaterThanOrEqual(34 + i.marginal + i.storlek);
        expect(krockarMedDagväljaren(420, l)).toBe(false);
    });

    it('går till vänster om ⓘ när glipan bredvid plattan är för smal', () => {
        for (const bredd of [375, 390, 393, 402]) {
            const l = guideKnappLäge({ bredd, bottenInsats: 34, plattform: 'ios' });
            expect(l.läge).toBe('bredvid');
            expect(krockarMedDagväljaren(bredd, l)).toBe(false);
            // Under plattan, ovanför hemindikatorn.
            expect(l.bottom).toBeGreaterThanOrEqual(34);
            expect(l.bottom + GUIDE_KNAPP).toBeLessThanOrEqual(DAG_BOTTEN);
        }
    });

    it('står ovanför ⓘ på en telefon utan hemindikator när det ryms under plattan', () => {
        const l = guideKnappLäge({ bredd: 414, bottenInsats: 0, plattform: 'ios' });
        expect(krockarMedDagväljaren(414, l)).toBe(false);
    });

    it('krockar aldrig med plattan eller + på vanliga telefoner', () => {
        const fall: [number, number, Plattform][] = [
            [375, 0, 'ios'], [375, 34, 'ios'], [393, 34, 'ios'], [402, 34, 'ios'], [420, 34, 'ios'], [440, 34, 'ios'],
            [360, 24, 'android'], [384, 24, 'android'], [412, 24, 'android'], [412, 48, 'android'],
        ];
        for (const [bredd, insats, plattform] of fall) {
            const l = guideKnappLäge({ bredd, bottenInsats: insats, plattform });
            expect(krockarMedDagväljaren(bredd, l), `${bredd} pt, insats ${insats}, ${plattform}`).toBe(false);
        }
    });

    it('står innanför skärmens högerkant', () => {
        const l = guideKnappLäge({ bredd: 412, bottenInsats: 24, plattform: 'android' });
        expect(l.right).toBeGreaterThanOrEqual(6);
    });

    it('faller tillbaka på läget ovanför ⓘ när inget läge är fritt', () => {
        // Smal Android med knappnavigering: ⓘ står redan i höjd med plattan.
        const l = guideKnappLäge({ bredd: 320, bottenInsats: 48, plattform: 'android' });
        expect(l.läge).toBe('ovanför');
    });
});

describe('dagväljarens ytor', () => {
    it('plattan är centrerad och + står på dess högra ände ovanför', () => {
        const [platta, skapa] = dagväljarensYtor(400);
        expect(platta.x1 - platta.x0).toBe(DAG_PLATTA_BREDD);
        expect((platta.x0 + platta.x1) / 2).toBe(200);
        expect(platta.y1 - platta.y0).toBe(DAG_PLATTA_HÖJD);
        expect(skapa.x1).toBeLessThan(platta.x1);
        expect(skapa.y0).toBeGreaterThan(platta.y1);
    });
});
