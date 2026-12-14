import { describe, expect, it } from 'vitest';
import { CITIES, CITY_POINTS, findCityPoint } from '@vadkul/kontrakt';
import { ortensStad, stadensPlats, stadSomOrt } from './plats';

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

describe('stadensPlats', () => {
    it('stadens egna koordinater och namn', () => {
        const v = stad('vaxjo');
        expect(stadensPlats(v)).toEqual({ name: v.name, lat: v.lat, lng: v.lng });
    });
    it('samma objekt varje gång (står i React-beroenden)', () => {
        expect(stadensPlats(stad('umea'))).toBe(stadensPlats(stad('umea')));
    });
});

describe('ortensStad (staden som bär ortens flöde)', () => {
    it('en ort som är en stad bär sitt eget flöde', () => {
        expect(ortensStad(ort('Göteborg')).slug).toBe('goteborg');
        expect(ortensStad(ort('Vimmerby')).slug).toBe('vimmerby');
    });
    it('Mora läser Dalarna via Leksand (#275)', () => {
        const c = ortensStad(ort('Mora'));
        expect(c.slug).toBe('leksand');
        expect(c.region).toBe('dalarna');
    });
    it('varje ort får en stad med län', () => {
        for (const o of CITY_POINTS) expect(ortensStad(o).region, o.name).toBeTruthy();
    });
});

describe('stadSomOrt', () => {
    it('varje stad i kontraktet finns som ort med samma namn', () => {
        for (const c of CITIES) expect(stadSomOrt(c).name, c.slug).toBe(c.name);
    });
    it('ger listans eget objekt när orten finns där', () => {
        expect(stadSomOrt(stad('goteborg'))).toBe(ort('Göteborg'));
    });
});
