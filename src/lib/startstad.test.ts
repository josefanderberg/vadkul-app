import { describe, expect, it } from 'vitest';
import { CITIES, findCityPoint } from '@vadkul/kontrakt';
import { gpsStälle, stadensPlats } from './plats';
import { STARTSTAD_MAX_ÅLDER_MS, sparadStartstad, stadsbyteFlyger, tolkaStartstad, type KartStadsläge } from './startstad';

const NU = 1_800_000_000_000;

describe('tolkaStartstad', () => {
    it('ger staden för en färsk giltig post - kameran över staden utan ort', () => {
        const s = tolkaStartstad({ slug: 'umea', savedAt: NU - 1000 }, NU);
        expect(s?.city.name).toBe('Umeå');
        expect(s?.plats).toBe(stadensPlats(s!.city));
    });
    it('en sparad ort ger kameran över orten och flödet från staden (#275)', () => {
        const s = tolkaStartstad({ slug: 'leksand', ort: 'Mora', savedAt: NU }, NU);
        expect(s?.city.slug).toBe('leksand');
        expect(s?.plats).toBe(findCityPoint('Mora'));
    });
    it('en okänd ort ger stadens egen plats', () => {
        const s = tolkaStartstad({ slug: 'leksand', ort: 'Atlantis', savedAt: NU }, NU);
        expect(s?.plats).toBe(stadensPlats(s!.city));
    });
    it('för gammal, okänd slug eller skräp → null', () => {
        expect(tolkaStartstad({ slug: 'umea', savedAt: NU - STARTSTAD_MAX_ÅLDER_MS - 1 }, NU)).toBeNull();
        expect(tolkaStartstad({ slug: 'atlantis', savedAt: NU }, NU)).toBeNull();
        expect(tolkaStartstad('umea', NU)).toBeNull();
        expect(tolkaStartstad(null, NU)).toBeNull();
        expect(tolkaStartstad({ slug: 'umea' }, NU)).toBeNull();
    });
});

describe('sparadStartstad', () => {
    it('GPS-landningen i Mora sparar staden och orten - aldrig positionen', () => {
        const post = sparadStartstad(gpsStälle(61.004, 14.537), NU);
        expect(post).toEqual({ slug: 'leksand', ort: 'Mora', savedAt: NU });
        expect(tolkaStartstad(post, NU)?.plats.name).toBe('Mora');
    });
    it('en stad på sina egna koordinater sparas utan ort, som före #275', () => {
        const city = CITIES.find(c => c.slug === 'vaxjo')!;
        expect(sparadStartstad({ city, plats: stadensPlats(city) }, NU)).toEqual({ slug: 'vaxjo', savedAt: NU });
    });
});

describe('stadsbyteFlyger (kameran när kartans stad ändras)', () => {
    const läge = (plats: string, fromGps: boolean, manuell: boolean): KartStadsläge => ({ plats, fromGps, manuell });

    it('GPS-svaret i startstaden: inget hopp', () => {
        expect(stadsbyteFlyger(läge('vaxjo', false, false), läge('vaxjo', true, false))).toBe(false);
    });
    it('GPS-svaret i en annan stad (man har flyttat sig): ETT hopp', () => {
        expect(stadsbyteFlyger(läge('vaxjo', false, false), läge('umea', true, false))).toBe(true);
    });
    it('eget val flyger alltid, även till staden man står i', () => {
        expect(stadsbyteFlyger(läge('vaxjo', false, false), läge('umea', false, true))).toBe(true);
        expect(stadsbyteFlyger(läge('vaxjo', true, false), läge('vaxjo', false, true))).toBe(true);
    });
    it('"Återgå till min plats" från startstaden flyger även när GPS:en landar i samma stad', () => {
        // Startvalet Växjö visas, man trycker på knappen (gpsValt -> manuell) och GPS:en säger Växjö.
        expect(stadsbyteFlyger(läge('vaxjo', false, false), läge('vaxjo', true, true))).toBe(true);
    });
    it('tillbaka från ett eget val till GPS-staden flyger, även om platsen är densamma', () => {
        expect(stadsbyteFlyger(läge('vaxjo', false, true), läge('vaxjo', true, false))).toBe(true);
        expect(stadsbyteFlyger(läge('umea', false, true), läge('vaxjo', true, false))).toBe(true);
    });
});
