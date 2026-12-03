import { describe, expect, it } from 'vitest';
import {
    DUBBELTRYCK_MS,
    DUBBELTRYCK_PX,
    DUBBELTRYCK_PÅGÅR_MS,
    dubbeltryckKlart,
    dubbeltryckPågår,
    INGET_DUBBELTRYCK,
    tryckStart,
} from './dubbeltryck';

// josefanderberg/VADKUL#338, Josef 3/12: dubbeltrycket ska zooma in hela
// vägen ner som på webben, också när kartan börjat luta sig.
const tryck = (t: number, x = 100, y = 200, antal = 1) => ({ t, x, y, antal });

describe('tryckStart', () => {
    it('två snabba tryck på samma ställe är ett dubbeltryck', () => {
        const efterEtt = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        expect(efterEtt.upptäckt).toBe(0);
        const efterTvå = tryckStart(efterEtt, tryck(1250, 110, 205));
        expect(efterTvå.upptäckt).toBe(1250);
        expect(efterTvå.senaste).toBeNull();
    });
    it('ett tryck för sent eller för långt bort börjar en ny följd', () => {
        const efterEtt = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        const sent = tryckStart(efterEtt, tryck(1000 + DUBBELTRYCK_MS + 1));
        expect(sent.upptäckt).toBe(0);
        expect(sent.senaste?.t).toBe(1000 + DUBBELTRYCK_MS + 1);
        const långt = tryckStart(efterEtt, tryck(1100, 100 + DUBBELTRYCK_PX + 1));
        expect(långt.upptäckt).toBe(0);
        expect(långt.senaste?.t).toBe(1100);
    });
    it('precis på gränserna räknas', () => {
        const efterEtt = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        expect(tryckStart(efterEtt, tryck(1000 + DUBBELTRYCK_MS, 100 + DUBBELTRYCK_PX)).upptäckt).toBe(1000 + DUBBELTRYCK_MS);
    });
    it('två fingrar är ett nyp, inget tryck, och glömmer det förra trycket', () => {
        const efterEtt = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        const nyp = tryckStart(efterEtt, tryck(1050, 100, 200, 2));
        expect(nyp.senaste).toBeNull();
        expect(nyp.upptäckt).toBe(0);
        // Nästa enfingertryck strax efter är bara ett första tryck.
        expect(tryckStart(nyp, tryck(1100)).upptäckt).toBe(0);
    });
    it('ett tredje tryck börjar om, som i kartmotorn', () => {
        const dubbel = tryckStart(tryckStart(INGET_DUBBELTRYCK, tryck(1000)), tryck(1200));
        const tredje = tryckStart(dubbel, tryck(1400));
        expect(tredje.upptäckt).toBe(1200);
        expect(tredje.senaste?.t).toBe(1400);
        expect(tryckStart(tredje, tryck(1600)).upptäckt).toBe(1600);
    });
    it('ett nyp mitt i ett pågående dubbeltryck släcker det inte', () => {
        const dubbel = tryckStart(tryckStart(INGET_DUBBELTRYCK, tryck(1000)), tryck(1200));
        expect(tryckStart(dubbel, tryck(1300, 100, 200, 2)).upptäckt).toBe(1200);
    });
    it('trasig tid räknas inte', () => {
        const efterEtt = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        expect(tryckStart(efterEtt, tryck(NaN)).senaste).toBeNull();
    });
});

describe('dubbeltryckPågår och dubbeltryckKlart', () => {
    const dubbel = tryckStart(tryckStart(INGET_DUBBELTRYCK, tryck(1000)), tryck(1200));
    it('pågår under animationen och släpper av sig själv efteråt', () => {
        expect(dubbeltryckPågår(dubbel, 1201)).toBe(true);
        expect(dubbeltryckPågår(dubbel, 1200 + 300)).toBe(true);
        expect(dubbeltryckPågår(dubbel, 1200 + DUBBELTRYCK_PÅGÅR_MS)).toBe(false);
    });
    it('inget dubbeltryck pågår från början', () => {
        expect(dubbeltryckPågår(INGET_DUBBELTRYCK, 5000)).toBe(false);
        expect(dubbeltryckPågår(tryckStart(INGET_DUBBELTRYCK, tryck(1000)), 1001)).toBe(false);
    });
    it('kartan stannat: över, men ett påbörjat nytt tryck står kvar', () => {
        const klart = dubbeltryckKlart(dubbel);
        expect(dubbeltryckPågår(klart, 1201)).toBe(false);
        const medTryck = dubbeltryckKlart(tryckStart(dubbel, tryck(1400)));
        expect(medTryck.senaste?.t).toBe(1400);
        expect(medTryck.upptäckt).toBe(0);
        expect(dubbeltryckKlart(INGET_DUBBELTRYCK)).toBe(INGET_DUBBELTRYCK);
    });
});
