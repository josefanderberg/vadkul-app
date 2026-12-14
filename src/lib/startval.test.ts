import { describe, expect, it } from 'vitest';
import { CITIES, CITY_POINTS, findCityPoint } from '@vadkul/kontrakt';
import { gpsStälle, stadensPlats } from './plats';
import {
    lagratStartval,
    snabbvalsOrter,
    STARTORTER_ANTAL,
    sökStartort,
    tolkaStartval,
    utgångsStad,
    type StadsUnderlag,
} from './startval';

const stad = (slug: string) => {
    const c = CITIES.find(x => x.slug === slug);
    if (!c) throw new Error(`okänd testslug: ${slug}`);
    return c;
};
const ort = (namn: string) => {
    const o = findCityPoint(namn);
    if (!o) throw new Error(`okänd testort: ${namn}`);
    return o;
};

describe('tolkaStartval', () => {
    it('ger orten för ett lagrat ortnamn - även orter utan stadssida (#275)', () => {
        expect(tolkaStartval('Mora')).toBe(ort('Mora'));
        expect(tolkaStartval('Göteborg')).toBe(ort('Göteborg'));
    });
    it('läser fortfarande val som lagrats som slug före #275', () => {
        expect(tolkaStartval('goteborg')?.name).toBe('Göteborg');
        expect(tolkaStartval('vaxjo')?.name).toBe('Växjö');
    });
    it('null, okänd ort eller skräp → inget val', () => {
        expect(tolkaStartval(null)).toBeNull();
        expect(tolkaStartval('atlantis')).toBeNull();
        expect(tolkaStartval(42)).toBeNull();
        expect(tolkaStartval({ slug: 'umea' })).toBeNull();
        expect(tolkaStartval(undefined)).toBeNull();
    });
});

describe('alla 291 orter går att välja (#275)', () => {
    it('antalet i platshållaren är hela ortlistan, inte stadssidorna', () => {
        expect(STARTORTER_ANTAL).toBe(CITY_POINTS.length);
        expect(STARTORTER_ANTAL).toBeGreaterThan(CITIES.length);
    });
    it('varje ort hittas när man söker på dess namn', () => {
        for (const o of CITY_POINTS) expect(sökStartort(o.name), o.name).toContain(o);
    });
    it('varje ort överlever lagringen och läses tillbaka som samma ort', () => {
        for (const o of CITY_POINTS) expect(tolkaStartval(lagratStartval(o)), o.name).toBe(o);
    });
    it('orterna från ticketen ger sig själva som första träff', () => {
        for (const namn of ['Mora', 'Hudiksvall', 'Ludvika', 'Vimmerby']) {
            expect(sökStartort(namn)[0]?.name).toBe(namn);
        }
    });
    it('söket tål saknade prickar', () => {
        expect(sökStartort('vaxjo')[0]?.name).toBe('Växjö');
    });
    it('"där jag är" lagras som null', () => {
        expect(lagratStartval(null)).toBeNull();
    });
});

describe('snabbvalsOrter', () => {
    it('största städerna först', () => {
        expect(snabbvalsOrter(3).map(c => c.name)).toEqual(['Stockholm', 'Göteborg', 'Malmö']);
    });
    it('respekterar antalet och har inga dubbletter', () => {
        const åtta = snabbvalsOrter(8);
        expect(åtta).toHaveLength(8);
        expect(new Set(åtta.map(c => c.name)).size).toBe(8);
    });
});

describe('utgångsStad', () => {
    const sthlm = stad('stockholm');
    const gbg = stad('goteborg');
    const umea = stad('umea');
    const lund = stad('lund');
    const mora = ort('Mora');
    const gbgOrt = ort('Göteborg');
    const bas: StadsUnderlag = { manuell: null, gps: null, gpsVald: false, startval: null, sparad: null, standard: sthlm };
    const vid = (city: typeof sthlm, fromGps: boolean) => ({ city, plats: stadensPlats(city), fromGps });
    const iUmeå = { city: umea, plats: ort('Umeå') };
    const iLund = { city: lund, plats: stadensPlats(lund) };

    it('startorten vinner över GPS:en och fallbacken', () => {
        expect(utgångsStad({ ...bas, startval: gbgOrt, gps: iUmeå })).toEqual({ city: gbg, plats: gbgOrt, fromGps: false });
        expect(utgångsStad({ ...bas, startval: gbgOrt })).toEqual({ city: gbg, plats: gbgOrt, fromGps: false });
    });
    it('en startort utan stadssida: kameran över orten, flödet från närmaste stad', () => {
        const u = utgångsStad({ ...bas, startval: mora, gps: iUmeå });
        expect(u.plats).toBe(mora);
        expect(u.city.slug).toBe('leksand');
        expect(u.fromGps).toBe(false);
    });
    it('manuellt besöksval vinner över allt', () => {
        expect(utgångsStad({ ...bas, manuell: lund, startval: mora, gps: iUmeå, gpsVald: true })).toEqual(vid(lund, false));
    });
    it('"återgå till min plats" går före startorten när fixen finns', () => {
        expect(utgångsStad({ ...bas, startval: mora, gps: iUmeå, gpsVald: true })).toEqual({ ...iUmeå, fromGps: true });
    });
    it('"återgå till min plats" utan fix lämnar startorten kvar', () => {
        expect(utgångsStad({ ...bas, startval: mora, gpsVald: true }).plats).toBe(mora);
    });
    it('utan val: GPS > sparad landning > standard', () => {
        expect(utgångsStad({ ...bas, gps: iUmeå, sparad: iLund })).toEqual({ ...iUmeå, fromGps: true });
        expect(utgångsStad({ ...bas, sparad: iLund })).toEqual(vid(lund, false));
        expect(utgångsStad(bas)).toEqual(vid(sthlm, false));
    });
    it('GPS:en i Mora: kameran över Mora, flödet från Leksand (#275)', () => {
        const u = utgångsStad({ ...bas, gps: gpsStälle(61.004, 14.537) });
        expect(u.plats.name).toBe('Mora');
        expect(u.city.slug).toBe('leksand');
        expect(u.fromGps).toBe(true);
    });
    it('en sparad landning i en ort öppnar över orten', () => {
        const sparad = { city: stad('leksand'), plats: mora };
        expect(utgångsStad({ ...bas, sparad })).toEqual({ ...sparad, fromGps: false });
    });
});
