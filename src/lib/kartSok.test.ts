import { describe, expect, it } from 'vitest';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { TOMT_FILTER, type KartFilter } from './kartFilter';
import { kartansSökträffar } from './kartSok';

const GBG = { lat: 57.7089, lng: 11.9746 };
const VXO = { lat: 56.8777, lng: 14.8091 };

const ev = (id: string, title: string, extra: Partial<AppFeedEvent> = {}): AppFeedEvent => ({
    id: `https://www.tickster.com/${id}`,
    title,
    time: '2026-12-13T07:00:00.000Z',
    hasSpecificTime: true,
    lat: GBG.lat,
    lng: GBG.lng,
    category: 'music',
    ...extra,
});

const LUCIA_DOMKYRKAN = ev('lucia-1', 'Luciakonsert i Domkyrkan');
const LUCIA_TÅG = ev('lucia-2', 'Luciatåg på Liseberg', { category: 'family' });
const LUCIA_VÄXJÖ = ev('lucia-3', 'Lucia i Växjö domkyrka', { lat: VXO.lat, lng: VXO.lng });
const JULMARKNAD = ev('jul-1', 'Julmarknad på Haga', { category: 'market' });
const KONST = ev('konst-1', 'Vernissage', { category: 'art' });
const KYRKAN = {
    ...ev('x', 'Luciamässa'),
    id: 'https://www.svenskakyrkan.se/goteborg/kalender?event=ab98',
};

const ALLA = [LUCIA_DOMKYRKAN, LUCIA_TÅG, LUCIA_VÄXJÖ, JULMARKNAD, KONST, KYRKAN];
const f = (over: Partial<KartFilter> = {}): KartFilter => ({ ...TOMT_FILTER, ...over });

describe('kartansSökträffar', () => {
    it('ingen sökning utan term - kartan går som vanligt', () => {
        expect(kartansSökträffar(ALLA, '', f())).toBeNull();
        expect(kartansSökträffar(ALLA, '   ', f())).toBeNull();
    });

    it('"lucia" ger bara luciaeventen, alla dagar och hela flödet', () => {
        const träffar = kartansSökträffar(ALLA, 'Lucia', f());
        expect(träffar).toEqual([LUCIA_DOMKYRKAN, LUCIA_TÅG, LUCIA_VÄXJÖ]);
    });

    it('opt-in-källorna följer kartfiltret - kyrkan bara när den är ikryssad', () => {
        expect(kartansSökträffar(ALLA, 'lucia', f())).not.toContain(KYRKAN);
        expect(kartansSökträffar(ALLA, 'lucia', f({ optIn: new Set(['svenskakyrkan']) }))).toContain(KYRKAN);
    });

    it('kartans kategorier gäller sökningen, som på webben', () => {
        expect(kartansSökträffar(ALLA, 'lucia', f({ kategorier: new Set(['family']) }))).toEqual([LUCIA_TÅG]);
    });

    it('ortnamnet i texten begränsar till ortcirkeln', () => {
        expect(kartansSökträffar(ALLA, 'lucia växjö', f())).toEqual([LUCIA_VÄXJÖ]);
    });

    it('bara kategoriord ersätter chipsen och 🔥 med de kategorierna', () => {
        const träffar = kartansSökträffar(ALLA, 'konst', f({ kategorier: new Set(['music']), populärt: true }));
        expect(träffar).toEqual([KONST]);
    });
});
