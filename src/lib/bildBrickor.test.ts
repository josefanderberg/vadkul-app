import { describe, expect, it } from 'vitest';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { KROPP_S } from './etikettLagen';
import { VALD_SKALA } from './brickor';
import {
    BILDBRICKA_MIN_ZOOM, BILDBRICKOR_MAX, DAG_URVAL_MAX, bildEvent, bilderVidZoom, dagRang, dagensBästa,
    högPerBricka, ärSnart, ärÖppen, väljBildPlatser,
} from './bildBrickor';
import { BILDBRICKA_MÅTT, BILDBRICKA_S, VALD_BILD_S, droppMått, iLådanFör } from './valdBild';

const NU = Date.parse('2026-12-09T15:00:00.000Z');
const MIN = 60_000;
const BILD = 'https://example.se/omslag.jpg';

const ev = (id: string, over: Partial<AppFeedEvent> = {}): AppFeedEvent => ({
    id,
    title: id,
    time: new Date(NU + 30 * MIN).toISOString(),
    hasSpecificTime: true,
    lat: 56.879,
    lng: 14.806,
    category: 'music',
    img: BILD,
    ...over,
});

describe('bilderVidZoom (webbens photosAtZoom, #411)', () => {
    it('bara från stadszoom 13', () => {
        expect(BILDBRICKA_MIN_ZOOM).toBe(13);
        expect(bilderVidZoom(12.9)).toBe(false);
        expect(bilderVidZoom(13)).toBe(true);
        expect(bilderVidZoom(null)).toBe(false);
    });
});

describe('ärSnart (webbens labelTimeLeft soon)', () => {
    it('börjar inom 2 h eller pågår en timme efter start', () => {
        expect(ärSnart(ev('a', { time: new Date(NU + 119 * MIN).toISOString() }), NU)).toBe(true);
        expect(ärSnart(ev('a', { time: new Date(NU + 121 * MIN).toISOString() }), NU)).toBe(false);
        expect(ärSnart(ev('a', { time: new Date(NU - 59 * MIN).toISOString() }), NU)).toBe(true);
        expect(ärSnart(ev('a', { time: new Date(NU - 61 * MIN).toISOString() }), NU)).toBe(false);
    });
    it('aldrig utan klockslag', () => {
        expect(ärSnart(ev('a', { hasSpecificTime: false }), NU)).toBe(false);
    });
});

describe('ärÖppen (webbens isOpenBrick)', () => {
    const senare = ev('senare', { time: new Date(NU + 5 * 60 * MIN).toISOString() });
    it('idag: bara snart-regeln, även för populära', () => {
        expect(ärÖppen({ ...senare, pop: true }, NU, false)).toBe(false);
        expect(ärÖppen(ev('snart'), NU, false)).toBe(true);
    });
    it('andra dagar: populära och de valda id:na', () => {
        expect(ärÖppen({ ...senare, pop: true }, NU, new Set())).toBe(true);
        expect(ärÖppen(senare, NU, new Set(['senare']))).toBe(true);
        expect(ärÖppen(senare, NU, new Set(['annat']))).toBe(false);
    });
});

describe('dagensBästa (webbens pickDayOpenIds, #393)', () => {
    const ruta = [14.7, 56.8, 14.9, 56.95] as const;
    it('rangpoängen först, populära utan poäng på ribban 40, högst fem', () => {
        const events = [
            ev('låg', { rs: 21 }),
            ev('hög', { rs: 60 }),
            ev('pop', { pop: true }),
            ev('orankad'),
            ...['a', 'b', 'c', 'd'].map(id => ev(id, { rs: 30 })),
        ];
        expect(dagRang(ev('x', { pop: true }))).toBe(40);
        expect(dagRang(ev('x'))).toBeUndefined();
        const valda = dagensBästa(events, ruta);
        expect(valda).toHaveLength(DAG_URVAL_MAX);
        expect(valda.slice(0, 2)).toEqual(['hög', 'pop']);
        expect(valda).not.toContain('orankad');
        expect(valda).not.toContain('låg');
    });
    it('bara inom kartans bild, inget utan ruta, passerade hoppas', () => {
        const borta = ev('borta', { rs: 99, lat: 59.33, lng: 18.06 });
        expect(dagensBästa([borta, ev('här', { rs: 25 })], ruta)).toEqual(['här']);
        expect(dagensBästa([ev('här', { rs: 25 })], null)).toEqual([]);
        expect(dagensBästa([ev('här', { rs: 25 })], ruta, undefined, () => true)).toEqual([]);
    });
    it('lika rang: tidigast först', () => {
        const tidig = ev('tidig', { rs: 30, time: new Date(NU + 10 * MIN).toISOString() });
        const sen = ev('sen', { rs: 30, time: new Date(NU + 90 * MIN).toISOString() });
        expect(dagensBästa([sen, tidig], ruta)).toEqual(['tidig', 'sen']);
    });
});

describe('bildEvent (webbens soonPhotoEvent)', () => {
    it('första öppna eventet i högen med en bild att visa', () => {
        const utanBild = ev('utan', { img: undefined });
        const senare = ev('senare', { time: new Date(NU + 5 * 60 * MIN).toISOString() });
        const snart = ev('snart');
        expect(bildEvent([utanBild, senare, snart], NU, false)?.id).toBe('snart');
        expect(bildEvent([utanBild, senare], NU, false)).toBeUndefined();
        expect(bildEvent([snart], NU, false, () => true)).toBeUndefined();
    });
});

describe('väljBildPlatser', () => {
    const plats = (id: string, lat: number) => ({ id, lngLat: [14.8, lat] as [number, number], antal: 1 });
    it('hoppar den valda platsen och platser utan öppet event med bild, närmast mitten först', () => {
        const events = new Map<string, AppFeedEvent[]>([
            ['nära', [ev('nära')]],
            ['långt', [ev('långt')]],
            ['vald', [ev('vald')]],
            ['stängd', [ev('stängd', { time: new Date(NU + 5 * 60 * MIN).toISOString() })]],
        ]);
        const val = väljBildPlatser(
            [plats('långt', 56.95), plats('nära', 56.88), plats('vald', 56.879), plats('stängd', 56.879)],
            id => events.get(id) ?? [],
            NU,
            false,
            { valdId: 'vald', mitt: { lat: 56.879, lng: 14.8 } },
        );
        expect(val.map(p => p.nyckel)).toEqual(['nära', 'långt']);
        expect(val[0].event.id).toBe('nära');
    });
    it('högst BILDBRICKOR_MAX', () => {
        const många = Array.from({ length: 20 }, (_, i) => plats(`p${i}`, 56.8 + i / 100));
        expect(väljBildPlatser(många, id => [ev(id)], NU, false)).toHaveLength(BILDBRICKOR_MAX);
    });
});

describe('högPerBricka', () => {
    it('platsens alla event i tidsordning, uppslaget på representantens id', () => {
        const sen = ev('sen', { time: new Date(NU + 90 * MIN).toISOString() });
        const tidig = ev('tidig', { time: new Date(NU + 10 * MIN).toISOString() });
        const annan = ev('annan', { lat: 57.7, lng: 11.97 });
        const hög = högPerBricka([sen, annan, tidig]);
        expect(hög('sen').map(e => e.id)).toEqual(['tidig', 'sen']);
        expect(hög('annan').map(e => e.id)).toEqual(['annan']);
        expect(hög('okänd')).toEqual([]);
    });
});

describe('bildbrickans droppe (webbens #404/#405)', () => {
    it('lika stor som den valda symbolbrickan, och den valda med bild är störst', () => {
        expect(BILDBRICKA_S).toBe(KROPP_S * VALD_SKALA);
        expect(VALD_BILD_S).toBeGreaterThan(BILDBRICKA_S);
        expect(BILDBRICKA_MÅTT).toEqual(droppMått(BILDBRICKA_S));
    });
    it('märket och siffran ligger innanför vyn', () => {
        const m = BILDBRICKA_MÅTT;
        for (const [p, r] of [[m.märke, m.märkeD / 2], [m.antal, 12]] as const) {
            const { left, top } = iLådanFör(m, p);
            expect(left - r).toBeGreaterThanOrEqual(0);
            expect(left + r).toBeLessThanOrEqual(m.låda);
            expect(top - r).toBeGreaterThanOrEqual(0);
        }
    });
});
