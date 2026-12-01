import { describe, expect, it } from 'vitest';
import { listansBilder, sokListansOrdning, type PillEvent } from './sokPillen';

// Lokal tid som sok.test: idag = 20 okt, kl 12.
const nu = new Date(2026, 9, 20, 12, 0);
const kl = (dag: number, h: number) => new Date(2026, 9, dag, h, 0).toISOString();
const växjö = { lat: 56.8777, lng: 14.8094 };
const ev = (id: string, time: string, extra: Partial<PillEvent> = {}): PillEvent => ({
    id,
    title: id,
    time,
    lat: 56.88,
    lng: 14.81,
    img: `https://bild/${id}.jpg`,
    ...extra,
});
const aldrig = () => false;
const ids = (xs: { id: string }[]) => xs.map(x => x.id);
const bildIds = (xs: { e: PillEvent }[]) => xs.map(x => x.e.id);

describe('sokListansOrdning (sökskärmens lista utan sökord)', () => {
    it('dag för dag från kartans dag, närmast först inom dagen', () => {
        const långt = ev('langt', kl(20, 13), { lat: 59.33, lng: 18.06 });
        const nära = ev('nara', kl(20, 21));
        const imorgon = ev('imorgon', kl(21, 10));
        const övermorgon = ev('sen', kl(22, 9));
        expect(ids(sokListansOrdning([imorgon, långt, övermorgon, nära], { från: växjö, frånDag: 0, nu, harVarit: aldrig })))
            .toEqual(['nara', 'langt', 'imorgon', 'sen']);
        expect(ids(sokListansOrdning([imorgon, långt, övermorgon, nära], { från: växjö, frånDag: 1, nu, harVarit: aldrig })))
            .toEqual(['imorgon', 'sen']);
    });

    it('passerade är borta, som i sökskärmen', () => {
        const ute = sokListansOrdning([ev('slut', kl(20, 9)), ev('kvar', kl(20, 19))], {
            från: växjö, frånDag: 0, nu, harVarit: e => e.id === 'slut',
        });
        expect(ids(ute)).toEqual(['kvar']);
    });
});

describe('listansBilder (bildstapeln)', () => {
    it('de första i listan som HAR bild, bildlösa och trasiga adresser hoppas över', () => {
        const ut = listansBilder([
            ev('utan', kl(20, 13), { img: undefined }),
            ev('med1', kl(20, 14)),
            ev('data', kl(20, 15), { img: 'data:image/png;base64,AAA' }),
            ev('med2', kl(20, 16)),
            ev('med3', kl(21, 10)),
            ev('med4', kl(21, 11)),
        ], 3);
        expect(bildIds(ut)).toEqual(['med1', 'med2', 'med3']);
        expect(ut[0].img).toBe('https://bild/med1.jpg');
    });

    it('en serie tas en gång: samma titel eller samma bild', () => {
        const ut = listansBilder([
            ev('s1', kl(20, 14), { title: 'Julspelet', img: 'https://bild/jul.jpg' }),
            ev('s2', kl(21, 14), { title: 'Julspelet', img: 'https://bild/jul2.jpg' }),
            ev('x', kl(21, 15), { title: 'Annat', img: 'https://bild/jul.jpg' }),
            ev('y', kl(22, 10)),
        ], 3);
        expect(bildIds(ut)).toEqual(['s1', 'y']);
    });

    it('ingen bild eller max 0 ger tom stapel', () => {
        expect(listansBilder([ev('a', kl(20, 14), { img: undefined })], 3)).toEqual([]);
        expect(listansBilder([ev('a', kl(20, 14))], 0)).toEqual([]);
    });
});
