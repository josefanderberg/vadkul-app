import { describe, expect, it } from 'vitest';
import {
    KOD_LÄNGD, ejInbjudnaVänner, giltigKod, gästlista, inbjudningslänk, läsInbjudan,
    nyInbjudningskod, privatDocId, svarSammanfattning, tolkaSvar, ärPrivatId,
} from './privatEvent';
import { tolkaPrivataEvent } from './anvandarEvent';

const slump = (frö: number) => (n: number) => Uint8Array.from({ length: n }, (_, i) => (frö + i * 7) % 256);

describe('id:na (som webben)', () => {
    it('prefixet och dokument-id:t', () => {
        expect(ärPrivatId('privat_abc')).toBe(true);
        expect(ärPrivatId('abc')).toBe(false);
        expect(privatDocId('privat_abc__2026-12-20')).toBe('abc');
    });
});

describe('inbjudan', () => {
    const kod = 'A'.repeat(KOD_LÄNGD);
    it('koden', () => {
        const k = nyInbjudningskod(slump(3));
        expect(k).toHaveLength(KOD_LÄNGD);
        expect(giltigKod(k)).toBe(true);
        expect(giltigKod('kort')).toBe(false);
    });
    it('länken är webbens', () => {
        expect(inbjudningslänk('Doc1234567890', kod)).toBe(`https://vadkul.se/?privat=Doc1234567890&k=${kod}`);
    });
    it('routerns parametrar', () => {
        expect(läsInbjudan('Doc1234567890', kod)).toEqual({ docId: 'Doc1234567890', kod });
        expect(läsInbjudan(['Doc1234567890'], [kod])).toEqual({ docId: 'Doc1234567890', kod });
        expect(läsInbjudan('../x', kod)).toBeNull();
        expect(läsInbjudan('Doc1234567890', 'fel')).toBeNull();
        expect(läsInbjudan(undefined, undefined)).toBeNull();
    });
});

describe('gästlistan', () => {
    it('värden först, sedan efter svar', () => {
        const r = gästlista('h', ['a', 'b', 'c', 'd'], { b: 'kommer', c: 'kan-inte', d: 'kanske' });
        expect(r.map(x => x.uid)).toEqual(['h', 'b', 'd', 'a', 'c']);
        expect(svarSammanfattning(r)).toBe('1 kommer · 1 kanske · 1 kan inte');
    });
    it('svaren tolkas defensivt', () => {
        expect(tolkaSvar('kanske')).toBe('kanske');
        expect(tolkaSvar('ja')).toBeNull();
    });
    it('bjud in fler: bara vänner som inte är med', () => {
        expect(ejInbjudnaVänner([{ uid: 'a' }, { uid: 'b' }, { uid: 'h' }], ['a'], 'h')).toEqual([{ uid: 'b' }]);
    });
});

describe('tolkaPrivataEvent', () => {
    const nu = new Date(2026, 11, 17, 12);
    const bas = { title: 'Middag', time: new Date(2026, 11, 20, 18, 30), lat: 56.8, lng: 14.8, hostUid: 'h', invitedUids: ['a', 'a', 3, 'b'], url: 'https://x.se' };
    it('privat id, docId, inbjudna och ingen utlänk', () => {
        const [e] = tolkaPrivataEvent([{ id: 'doc1', data: bas }], nu);
        expect(e.id).toBe('privat_doc1');
        expect(e.docId).toBe('doc1');
        expect(e.privat).toBe(true);
        expect(e.invitedUids).toEqual(['a', 'b']);
        expect(e.url).toBeUndefined();
    });
    it('serien får privata tillfällen', () => {
        const ut = tolkaPrivataEvent([{ id: 'doc1', data: { ...bas, repeatDays: 3 } }], nu);
        expect(ut.map(e => e.id)).toEqual(['privat_doc1__2026-12-20', 'privat_doc1__2026-12-21', 'privat_doc1__2026-12-22']);
        expect(ut.every(e => e.docId === 'doc1')).toBe(true);
    });
    it('passerade faller bort', () => {
        expect(tolkaPrivataEvent([{ id: 'd', data: { ...bas, time: new Date(2026, 11, 1) } }], nu)).toEqual([]);
    });
});

import { privatDok, privatÄndring } from './privatEvent';
import { nyttEventDok, ändratEventDok } from './skapaEvent';

describe('privatDok', () => {
    const input = { title: ' Middag ', time: new Date(2026, 11, 20, 18), lat: 1, lng: 2, hostName: 'Ida', hostUid: 'h', price: '100 kr', isTip: true, repeatDays: 3 };
    it('har bara fält som privateEvents-reglerna släpper', () => {
        const d = privatDok(nyttEventDok(input), ['a', 'h', 'a', ''], 'K'.repeat(32));
        const tillåtna = ['title', 'time', 'lat', 'lng', 'locationName', 'category', 'emoji', 'hostName', 'hostUid', 'description', 'createdAt', 'updatedAt', 'coverImage', 'price', 'repeatWeekly', 'repeatWeeks', 'repeatIntervalWeeks', 'repeatDays', 'invitedUids', 'inviteCode'];
        expect(Object.keys(d).every(k => tillåtna.includes(k))).toBe(true);
        expect(d.invitedUids).toEqual(['a']);
        expect(d.title).toBe('Middag');
        expect(d.repeatDays).toBe(3);
    });
    it('ändringen rör inte de publika fälten', () => {
        const ä = privatÄndring(ändratEventDok(input));
        expect('url' in ä.sätt).toBe(false);
        expect(ä.radera).not.toContain('isTip');
        expect(ä.radera).toContain('repeatWeekly');
    });
});
