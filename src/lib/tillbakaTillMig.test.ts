import { describe, it, expect } from 'vitest';
import { visaTillbaka, tillbakaZoom, type TillbakaLäge } from './tillbakaTillMig';
import type { Ruta } from './vy';

// Rutorna är [väst, syd, öst, nord], som MapLibre RN:s bounds.
const VAXJO: Ruta = [14.71, 56.83, 14.91, 56.93];
const GBG: Ruta = [11.87, 57.66, 12.07, 57.76];
const HEMMA = { lat: 56.879, lng: 14.806 };

const bas: TillbakaLäge = { pos: HEMMA, ruta: VAXJO, zoom: 11, bortUnderZoom: 8, hoppar: false };

describe('visaTillbaka', () => {
    it('syns inte utan känd position', () => {
        expect(visaTillbaka({ ...bas, pos: null, ruta: GBG })).toBe(false);
    });

    it('syns inte när positionen är i bild', () => {
        expect(visaTillbaka(bas)).toBe(false);
    });

    it('syns när man vandrat till en annan stad', () => {
        expect(visaTillbaka({ ...bas, ruta: GBG })).toBe(true);
    });

    it('syns utzoomat till Sverige-nivå, även med positionen i rutan', () => {
        expect(visaTillbaka({ ...bas, ruta: [10, 55, 24, 69], zoom: 5 })).toBe(true);
    });

    it('syns inte mitt i ett stadshopp', () => {
        expect(visaTillbaka({ ...bas, ruta: GBG, hoppar: true })).toBe(false);
    });

    it('räknar positionen bakom ett öppet kort som utanför bild', () => {
        const lågt = { lat: 56.84, lng: 14.806 };
        expect(visaTillbaka({ ...bas, pos: lågt })).toBe(false);
        expect(visaTillbaka({ ...bas, pos: lågt, täckt: 0.3 })).toBe(true);
    });

    it('syns inte innan kartan rapporterat sin ruta', () => {
        expect(visaTillbaka({ ...bas, ruta: null, zoom: null })).toBe(false);
    });
});

describe('tillbakaZoom', () => {
    it('landar på stadsvyn när man står utzoomad', () => {
        expect(tillbakaZoom(6, 11)).toBe(11);
        expect(tillbakaZoom(null, 11)).toBe(11);
    });

    it('behåller zoomen när man är närmare än stadsvyn', () => {
        expect(tillbakaZoom(14.5, 11)).toBe(14.5);
    });
});
