import { describe, expect, it } from 'vitest';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { EVENT_CATEGORY_KEYS } from '@vadkul/kontrakt';
import { KATEGORIER } from './kategorier';
import {
    CATEGORY_SEARCH_WORDS,
    findCity,
    highlightSegments,
    läsRutaParam,
    längreBortStart,
    närmastPerDag,
    områdetPerDag,
    parseCategoryQuery,
    rutaTillParam,
    searchCities,
    sokEvent,
    sökOrigo,
    splitCityFromQuery,
} from './sok';

const ev = (id: string, title: string, locationName?: string, time = '2026-09-28T19:00:00.000Z'): AppFeedEvent => ({
    id,
    title,
    time,
    hasSpecificTime: true,
    lat: 0,
    lng: 0,
    locationName,
    category: 'music',
});

const EVENTS = [
    ev('a', 'Jazzkväll på slottet', 'Kulturhuset'),
    ev('b', 'Kväll med jazz', 'Slottsparken'),
    ev('c', 'Loppis', 'Jazzklubben'),
    ev('d', 'Konsert', 'Stora scenen'),
];

describe('sokEvent', () => {
    it('rankar titelprefix före titelträff före platsträff', () => {
        expect(sokEvent(EVENTS, 'jazz').map(e => e.id)).toEqual(['a', 'b', 'c']);
    });
    it('bryr sig inte om skiftläge och yttre blanksteg', () => {
        expect(sokEvent(EVENTS, '  JAZZ ').map(e => e.id)).toEqual(['a', 'b', 'c']);
    });
    it('tom fråga ger tom lista', () => {
        expect(sokEvent(EVENTS, '')).toEqual([]);
        expect(sokEvent(EVENTS, '   ')).toEqual([]);
    });
    it('sorterar lika viktiga träffar på tid', () => {
        const tidig = ev('e', 'Jazzfrukost', undefined, '2026-09-27T08:00:00.000Z');
        expect(sokEvent([...EVENTS, tidig], 'jazz').map(e => e.id)).toEqual(['e', 'a', 'b', 'c']);
    });
    it('respekterar maxantalet', () => {
        expect(sokEvent(EVENTS, 'jazz', 2)).toHaveLength(2);
    });
});

describe('webbens nivåer', () => {
    const e = (id: string, title: string, extra: Partial<AppFeedEvent> = {}): AppFeedEvent => ({
        ...ev(id, title), ...extra,
    });
    it('ord i titeln före mitt i ett ord', () => {
        const lista = [e('mitt', 'Afrojazz'), e('ord', 'Kväll med jazz')];
        expect(sokEvent(lista, 'jazz').map(x => x.id)).toEqual(['ord', 'mitt']);
    });
    it('flera ord måste alla träffa något fält', () => {
        const lista = [e('a', 'Quiz', { locationName: 'Puben' }), e('b', 'Quiz', { locationName: 'Biblioteket' })];
        expect(sokEvent(lista, 'quiz pub').map(x => x.id)).toEqual(['a']);
    });
    it('kategoriord träffar kategorin, men festival drar inte in Fest', () => {
        const lista = [e('s', 'Match', { category: 'sport' }), e('f', 'Klubbkväll', { category: 'party' })];
        expect(sokEvent(lista, 'sport').map(x => x.id)).toEqual(['s']);
        expect(sokEvent(lista, 'festival')).toEqual([]);
    });
    it('länken (flödets id) räknas när inget annat träffar', () => {
        const lista = [e('https://www.tickster.com/x', 'Konsert'), e('b', 'Loppis')];
        expect(sokEvent(lista, 'tickster').map(x => x.id)).toEqual(['https://www.tickster.com/x']);
    });
    it('men rena länkträffar följer inte med när annat träffar (UUID-bruset)', () => {
        const lista = [e('https://kalender.se/?event=jazz12', 'Morgonbön'), e('t', 'Jazzkväll')];
        expect(sokEvent(lista, 'jazz').map(x => x.id)).toEqual(['t']);
    });
    it('NÄROMRÅDET först, och långt bort följer bara med utan område (VADKUL#447)', () => {
        const växjö = { lat: 56.88, lng: 14.81 };
        const långt = e('sthlm', 'Jazz i Stockholm', { lat: 59.33, lng: 18.06, time: '2026-09-27T10:00:00.000Z' });
        const hemma = e('vxo', 'Kväll med jazz', { lat: 56.87, lng: 14.80 });
        expect(sokEvent([långt, hemma], 'jazz', 50, växjö).map(x => x.id)).toEqual(['vxo']);
        expect(sokEvent([långt, hemma], 'jazz').map(x => x.id)).toEqual(['sthlm', 'vxo']);
    });
});

describe('ort i söktexten', () => {
    const gbg = { ...ev('gbg', 'Jazz på Nefertiti'), lat: 57.70, lng: 11.97 };
    const sthlm = { ...ev('sthlm', 'Jazz på Fasching'), lat: 59.33, lng: 18.06 };
    it('"jazz i göteborg" begränsar till orten', () => {
        expect(splitCityFromQuery('jazz i göteborg')).toMatchObject({ city: { name: 'Göteborg' }, text: 'jazz' });
        expect(sokEvent([gbg, sthlm], 'jazz i göteborg').map(x => x.id)).toEqual(['gbg']);
    });
    it('ortnamn utan prickar hittas, men aldrig på gissning', () => {
        expect(findCity('malmo')?.slug).toBe('malmo');
        expect(findCity('kar')).toBeNull();
    });
    it('orten tolkas med kontraktets 291 orter, inte bara städerna (21/10)', () => {
        expect(splitCityFromQuery('konst alvesta')).toMatchObject({ city: { name: 'Alvesta' }, text: 'konst' });
        expect(findCity('alvesta')).toBeNull();
    });
    it('ren ortsökning tolkas inte', () => {
        expect(splitCityFromQuery('göteborg').city).toBeNull();
    });
    it('stadsraden rankar exakt före prefix', () => {
        expect(searchCities('lund').map(c => c.slug)[0]).toBe('lund');
        expect(searchCities('k')).toEqual([]);
    });
});

describe('highlightSegments', () => {
    it('markerar alla förekomster i originalets skiftläge', () => {
        expect(highlightSegments('Jazz och jazz', 'jazz')).toEqual([
            { text: 'Jazz', hit: true },
            { text: ' och ', hit: false },
            { text: 'jazz', hit: true },
        ]);
    });
});

describe('kategoriord i söket (kontraktet, testerna där)', () => {
    it('kontraktets sökord är orden i appens kategorietiketter (utom Övrigt)', () => {
        const frånEtiketter = Object.fromEntries(EVENT_CATEGORY_KEYS.filter(k => k !== 'other').map(k => [
            k, KATEGORIER[k].label.toLowerCase().split(/[^a-zåäöéü]+/).filter(ord => ord.length >= 3),
        ]));
        expect(CATEGORY_SEARCH_WORDS).toEqual(frånEtiketter);
    });
    it('"konst växjö": orten lossnar först, sedan blir resten kategorin', () => {
        const { city, text } = splitCityFromQuery('konst växjö');
        expect(city?.name).toBe('Växjö');
        expect([...parseCategoryQuery(text)]).toEqual(['art']);
    });
    it('quiz är ingen kategori längre (21/10) - söks på titeln', () => {
        expect(parseCategoryQuery('quiz').size).toBe(0);
    });
});

describe('närmastPerDag', () => {
    // Lokal tid som dagar.test: idag = 20 okt, kl 12.
    const nu = new Date(2026, 9, 20, 12, 0);
    const kl = (dag: number, h: number) => new Date(2026, 9, dag, h, 0).toISOString();
    const växjö = { lat: 56.8777, lng: 14.8094 };
    const nära = { ...ev('nara', 'Nära', undefined, kl(20, 21)), lat: 56.88, lng: 14.81 };
    const långt = { ...ev('langt', 'Långt bort', undefined, kl(20, 13)), lat: 59.33, lng: 18.06 };
    const mitt = { ...ev('mitt', 'Lagom', undefined, kl(20, 18)), lat: 57.78, lng: 14.16 };
    const imorgon = { ...ev('imorgon', 'Imorgon', undefined, kl(21, 10)), lat: 56.88, lng: 14.81 };

    it('närmast först inom dagen, dagarna i ordning', () => {
        const s = närmastPerDag([långt, imorgon, mitt, nära], växjö, 0, nu);
        expect(s.map(x => x.titel)).toEqual(['Idag', 'Imorgon']);
        expect(s[0].data.map(e => e.id)).toEqual(['nara', 'mitt', 'langt']);
    });
    it('börjar på kartans dag', () => {
        const s = närmastPerDag([långt, imorgon, nära], växjö, 1, nu);
        expect(s.map(x => x.titel)).toEqual(['Imorgon']);
    });
    it('pågående event från igår hör till Idag', () => {
        const pågår = { ...ev('pagar', 'Utställning', undefined, kl(18, 10)), lat: 56.88, lng: 14.81 };
        const s = närmastPerDag([långt, pågår], växjö, 0, nu);
        expect(s[0].data.map(e => e.id)).toEqual(['pagar', 'langt']);
    });
    it('lika långt bort = tidsordning', () => {
        const tidig = { ...nära, id: 'tidig', time: kl(20, 14) };
        expect(närmastPerDag([nära, tidig], växjö, 0, nu)[0].data.map(e => e.id)).toEqual(['tidig', 'nara']);
    });
    it('inne i staden (inom ett par km) gäller klockslaget, inte metrarna', () => {
        // ~0,1 km kl 21 och ~1 km kl 14 - samma band, tidigast först.
        const enKm = { ...ev('enkm', 'En km bort', undefined, kl(20, 14)), lat: 56.886, lng: 14.81 };
        expect(närmastPerDag([nära, enKm], växjö, 0, nu)[0].data.map(e => e.id)).toEqual(['enkm', 'nara']);
    });
});

describe('längreBortStart (avdelaren Längre bort, VADKUL#435)', () => {
    const växjö = { lat: 56.879, lng: 14.806 };
    const domkyrkan = { ...ev('dom', 'Lucia i domkyrkan'), lat: 56.878, lng: 14.81 };
    const teleborg = { ...ev('tel', 'Luciatåg på Teleborg'), lat: 56.85, lng: 14.82 };
    const lund = { ...ev('lund', 'Lucia i Lund'), lat: 55.70, lng: 13.19 };
    const gbg = { ...ev('gbg', 'Lucia på Liseberg'), lat: 57.70, lng: 11.99 };

    it('står före första träffen utanför 25 km', () => {
        // Kartan visar Skåne och Småland - Lund hör till området (#447).
        const sydSverige = { west: 12.5, south: 55.3, east: 15.5, north: 57.2 };
        const träffar = sokEvent([lund, domkyrkan, teleborg], 'lucia', 50, växjö, sydSverige);
        expect(träffar.map(e => e.id).at(-1)).toBe('lund');
        expect(längreBortStart(träffar, 'lucia', växjö)).toBe(2);
    });
    it('står överst när inget ligger nära', () => {
        const träffar = sokEvent([lund, gbg], 'lucia', 50, växjö);
        expect(längreBortStart(träffar, 'lucia', växjö)).toBe(0);
    });
    it('ingen avdelare när allt ligger nära eller när mitten saknas', () => {
        const nära = sokEvent([domkyrkan, teleborg], 'lucia', 50, växjö);
        expect(längreBortStart(nära, 'lucia', växjö)).toBe(-1);
        expect(längreBortStart(sokEvent([lund, domkyrkan], 'lucia'), 'lucia', null)).toBe(-1);
    });
    it('räknar från sökets ort före ens position, som rankningen', () => {
        const träffar = sokEvent([gbg, domkyrkan], 'lucia i göteborg', 50, växjö);
        expect(träffar.map(e => e.id)).toEqual(['gbg']);
        expect(längreBortStart(träffar, 'lucia i göteborg', växjö)).toBe(-1);
    });
});

describe('sökskärmen håller sig till området (VADKUL#447)', () => {
    const nu = new Date(2026, 9, 20, 12, 0);
    const kl = (dag: number, h: number) => new Date(2026, 9, dag, h, 0).toISOString();
    const växjö = { lat: 56.8777, lng: 14.8094 };
    // Kartans ruta över Växjö med omnejd - Alvesta med, Jönköping inte.
    const rutaVäxjö = { west: 14.5, south: 56.75, east: 15.1, north: 57.0 };
    const hemma = { ...ev('hemma', 'Hemma', undefined, kl(20, 21)), lat: 56.88, lng: 14.81 };
    const alvesta = { ...ev('alvesta', 'Alvesta', undefined, kl(20, 18)), lat: 56.90, lng: 14.55 };
    const jkpg = { ...ev('jkpg', 'Jönköping', undefined, kl(20, 13)), lat: 57.78, lng: 14.16 };
    const jkpgImorgon = { ...jkpg, id: 'jkpg2', time: kl(21, 10) };

    it('standardlistan tar bara området, inte länets andra ände', () => {
        const s = områdetPerDag([jkpg, alvesta, hemma, jkpgImorgon], växjö, rutaVäxjö, 0, nu);
        expect(s.map(x => x.titel)).toEqual(['Idag']);
        expect(s[0].data.map(e => e.id)).toEqual(['hemma', 'alvesta']);
    });
    it('utan ruta räcker närområdet (25 km)', () => {
        const s = områdetPerDag([jkpg, alvesta, hemma], växjö, null, 0, nu);
        expect(s[0].data.map(e => e.id)).toEqual(['hemma', 'alvesta']);
    });
    it('tomt område från kartans dag = hela underlaget som förut', () => {
        const s = områdetPerDag([hemma, jkpgImorgon], växjö, rutaVäxjö, 1, nu);
        expect(s.map(x => x.titel)).toEqual(['Imorgon']);
        expect(s[0].data.map(e => e.id)).toEqual(['jkpg2']);
    });
    it('fria söket: bara området när det har träffar', () => {
        const a = { ...ev('a', 'Lucia i domkyrkan'), lat: 56.88, lng: 14.81 };
        const b = { ...ev('b', 'Lucia i Jönköping'), lat: 57.78, lng: 14.16 };
        expect(sokEvent([b, a], 'lucia', 50, växjö, rutaVäxjö).map(e => e.id)).toEqual(['a']);
        expect(sokEvent([b], 'lucia', 50, växjö, rutaVäxjö).map(e => e.id)).toEqual(['b']);
    });
    it('rutan överlever ?ruta=-paramen, trasiga param ger ingen ruta', () => {
        expect(läsRutaParam(rutaTillParam([14.5, 56.75, 15.1, 57.0]))).toEqual(rutaVäxjö);
        expect(läsRutaParam(undefined)).toBeNull();
        expect(läsRutaParam('1,2,3')).toBeNull();
        expect(läsRutaParam('a,b,c,d')).toBeNull();
        expect(läsRutaParam('15,56,14,57')).toBeNull();
    });
    it('"nära" = positionen i rutan, annars rutans mitt, utan ruta positionen eller staden', () => {
        const iRutan = { lat: 56.9, lng: 14.8 };
        const iGbg = { lat: 57.7, lng: 11.97 };
        expect(sökOrigo(iRutan, rutaVäxjö, iGbg)).toEqual(iRutan);
        expect(sökOrigo(iGbg, rutaVäxjö, iGbg)).toEqual({ lat: 56.875, lng: 14.8 });
        expect(sökOrigo(iGbg, null, växjö)).toEqual(iGbg);
        expect(sökOrigo(null, null, växjö)).toEqual(växjö);
    });
});
