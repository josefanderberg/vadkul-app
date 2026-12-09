import { describe, expect, it } from 'vitest';
import { CHIP_TEXTER } from './chipTexter.generated';
import { CHIP_GRATIS, CHIP_INGEN, INGEN_RAD, brickRad, chipId, valdInfo } from './brickRad';

const NU = new Date(2026, 11, 9, 18, 0).getTime();
const MIN = 60_000;
const NB = ' ';
const ev = (min: number, over: Record<string, unknown> = {}) => ({
    id: 'e',
    time: new Date(NU + min * MIN).toISOString(),
    hasSpecificTime: true,
    ...over,
});

describe('tidsraden under titlarna (VADKUL#446, webbens labelTimeWithInfo #270/#425)', () => {
    it('snart: tiden som gul chip, priset efter, ingen arrangör', () => {
        const r = brickRad(ev(47, { price: '160:-', hostName: 'Pustervik' }), NU);
        expect(r.chip).toBe(chipId('om 45 min'));
        expect(r.gratisChip).toBe(CHIP_INGEN);
        expect(r.rad).toBe(`${NB}160${NB}kr`);
        expect(r.harRad).toBe(true);
    });
    it('gratis: grön chip och ingen pristext', () => {
        const r = brickRad(ev(-10, { price: 'Fri entré' }), NU);
        expect(r.chip).toBe(chipId('pågår'));
        expect(r.gratisChip).toBe(CHIP_GRATIS);
        expect(r.rad).toBe('');
    });
    it('om 2-5 h: ljusgrå text utan chip', () => {
        expect(brickRad(ev(190), NU)).toEqual({ ...INGEN_RAD, rad: `om${NB}3${NB}h`, harRad: true });
    });
    it('inget längre fram eller utan klockslag', () => {
        expect(brickRad(ev(400), NU)).toEqual(INGEN_RAD);
        expect(brickRad(ev(30, { hasSpecificTime: false }), NU)).toEqual(INGEN_RAD);
    });
    it('andra dagar: populära och de valda får klockslaget som chip', () => {
        const imorgon = { id: 'p', pop: true as const, time: new Date(2026, 11, 10, 19, 0).toISOString(), hasSpecificTime: true };
        expect(brickRad(imorgon, NU, new Set()).chip).toBe(chipId('19:00'));
        expect(brickRad({ ...imorgon, pop: undefined }, NU, new Set(['p'])).chip).toBe(chipId('19:00'));
        expect(brickRad({ ...imorgon, pop: undefined }, NU, new Set())).toEqual(INGEN_RAD);
    });
    it('ett klockslag utan bakad chip står som gul text', () => {
        const udda = { id: 'p', pop: true as const, time: new Date(2026, 11, 10, 19, 7).toISOString(), hasSpecificTime: true };
        const r = brickRad(udda, NU, new Set());
        expect(r.chip).toBe(CHIP_INGEN);
        expect(r.rad).toBe('19:07');
        expect(r.radGul).toBe(true);
    });
    it('varje tidstext som kan bli chip är bakad', () => {
        for (let min = -59; min <= 120; min += 1) {
            const r = brickRad(ev(min), NU);
            if (r.chip !== CHIP_INGEN) expect(CHIP_TEXTER.has(r.chip.replace('chip:t:', '')), r.chip).toBe(true);
            else expect(r.radGul).toBe(false);
        }
    });
});

describe('den valdas inforad (webbens selectedPinInfo #377)', () => {
    it('tid · arrangör · pris, delar som saknas faller bort', () => {
        const t = new Date(2026, 11, 9, 19, 0).toISOString();
        expect(valdInfo({ time: t, hasSpecificTime: true, hostName: 'Pustervik', price: '420:-' })).toBe('19:00 · Pustervik · 420 kr');
        expect(valdInfo({ time: t, hasSpecificTime: false, price: 'gratis' })).toBe('Gratis');
    });
});
