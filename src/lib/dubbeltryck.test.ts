import { describe, expect, it } from 'vitest';
import {
    DUBBELTRYCK_MS,
    DUBBELTRYCK_PX,
    DUBBELTRYCK_PÅGÅR_MS,
    DUBBELTRYCK_SLÄPP_MS,
    dubbeltryckHopp,
    dubbeltryckKlart,
    dubbeltryckPågår,
    dubbeltryckSläppt,
    INGET_DUBBELTRYCK,
    tryckSlut,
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
        const klart = dubbeltryckKlart(tryckSlut(dubbel, tryck(1300)));
        expect(dubbeltryckPågår(klart, 1201)).toBe(false);
        expect(dubbeltryckSläppt(klart)).toBe(false);
        expect(klart.punkt).toBeNull();
        const medTryck = dubbeltryckKlart(tryckStart(dubbel, tryck(1400)));
        expect(medTryck.senaste?.t).toBe(1400);
        expect(medTryck.upptäckt).toBe(0);
        expect(dubbeltryckKlart(INGET_DUBBELTRYCK)).toBe(INGET_DUBBELTRYCK);
    });
});

// Andra varvet, Josef 3/12 efter första OTA:n: "den zoomar först sen tar den
// och lutar ... kan den inte luta samtidigt". Det släppta dubbeltrycket blir
// ett eget hopp med zoom och lutning tillsammans.
describe('tryckSlut och dubbeltryckSläppt', () => {
    const dubbel = tryckStart(tryckStart(INGET_DUBBELTRYCK, tryck(1000)), tryck(1200, 100, 200));
    it('andra trycket släppt snabbt på samma ställe = ett släppt dubbeltryck', () => {
        expect(dubbeltryckSläppt(dubbel)).toBe(false);
        const släppt = tryckSlut(dubbel, tryck(1280, 104, 198));
        expect(dubbeltryckSläppt(släppt)).toBe(true);
        expect(släppt.släppt).toBe(1280);
        expect(släppt.upptäckt).toBe(1200);
    });
    it('hålls fingret kvar (dubbeltryck-och-dra) eller dras det iväg är det inget släpp', () => {
        expect(dubbeltryckSläppt(tryckSlut(dubbel, tryck(1200 + DUBBELTRYCK_SLÄPP_MS + 1)))).toBe(false);
        expect(dubbeltryckSläppt(tryckSlut(dubbel, tryck(1250, 100 + DUBBELTRYCK_PX + 1, 200)))).toBe(false);
        expect(dubbeltryckSläppt(tryckSlut(dubbel, tryck(1200 + DUBBELTRYCK_SLÄPP_MS, 100 + DUBBELTRYCK_PX, 200)))).toBe(true);
    });
    it('släpp utan dubbeltryck ändrar inget, och bara första släppet räknas', () => {
        expect(tryckSlut(INGET_DUBBELTRYCK, tryck(1000))).toBe(INGET_DUBBELTRYCK);
        const ettTryck = tryckStart(INGET_DUBBELTRYCK, tryck(1000));
        expect(tryckSlut(ettTryck, tryck(1050))).toBe(ettTryck);
        const släppt = tryckSlut(dubbel, tryck(1280));
        expect(tryckSlut(släppt, tryck(1290))).toBe(släppt);
        expect(tryckSlut(dubbel, tryck(NaN))).toBe(dubbel);
    });
    it('ett nytt dubbeltryck börjar osläppt', () => {
        const släppt = tryckSlut(dubbel, tryck(1280));
        const nästa = tryckStart(tryckStart(släppt, tryck(2000)), tryck(2200));
        expect(nästa.upptäckt).toBe(2200);
        expect(dubbeltryckSläppt(nästa)).toBe(false);
    });
});

describe('dubbeltryckHopp', () => {
    it('ett zoomsteg in, och ett tryck mitt i vyn lämnar mitten kvar', () => {
        expect(dubbeltryckHopp(12.3, [14.8, 56.9], [14.8, 56.9])).toEqual({ zoom: 13.3, center: [14.8, 56.9] });
    });
    it('mitten flyttas halvvägs mot trycket i Mercator, så punkten under fingret står kvar', () => {
        const { center } = dubbeltryckHopp(12, [14, 0], [16, 60]);
        expect(center[0]).toBe(15);
        // Mercator-mittpunkten mellan 0 och 60 grader ligger norr om 30 grader.
        expect(center[1]).toBeGreaterThan(30);
        expect(center[1]).toBeCloseTo(35.26, 1);
        // Rakt österut på samma breddgrad: vanlig mittpunkt.
        expect(dubbeltryckHopp(12, [14, 56], [16, 56]).center).toEqual([15, 56]);
    });
    it('trasiga eller polnära koordinater behåller mitten', () => {
        expect(dubbeltryckHopp(12, [14, 56], [NaN, 56]).center).toEqual([14, 56]);
        expect(dubbeltryckHopp(12, [14, 56], [14, 89]).center).toEqual([14, 56]);
        expect(dubbeltryckHopp(12, [14, 56], [NaN, 56]).zoom).toBe(13);
    });
});
