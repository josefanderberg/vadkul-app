import { describe, expect, it } from 'vitest';
import { nyårsBeslut, nyårsÅr } from './nyar';

describe('nyårsÅr', () => {
    it('önskar nästa år på nyårsafton och samma år efter midnatt', () => {
        expect(nyårsÅr(new Date(2026, 11, 31, 0, 0))).toBe(2027);
        expect(nyårsÅr(new Date(2026, 11, 31, 23, 59))).toBe(2027);
        expect(nyårsÅr(new Date(2027, 0, 1, 0, 0))).toBe(2027);
        expect(nyårsÅr(new Date(2027, 0, 2, 23, 59))).toBe(2027);
    });
    it('tiger resten av året', () => {
        expect(nyårsÅr(new Date(2026, 11, 30, 23, 59))).toBeNull();
        expect(nyårsÅr(new Date(2027, 0, 3, 0, 0))).toBeNull();
        expect(nyårsÅr(new Date(2027, 6, 1))).toBeNull();
        expect(nyårsÅr(new Date(2027, 9, 31))).toBeNull();
    });
});

describe('nyårsBeslut', () => {
    const bas = { år: 2027, introKlar: true, påKartan: true, harLänk: false };
    it('visas på kartan när introt är klart', () => {
        expect(nyårsBeslut(bas)).toBe('visa');
    });
    it('väntar tills lagringen svarat', () => {
        expect(nyårsBeslut({ ...bas, introKlar: null })).toBe('vänta');
    });
    it('hoppar över introt, länkar, andra skärmar och resten av året', () => {
        expect(nyårsBeslut({ ...bas, introKlar: false })).toBe('hoppa');
        expect(nyårsBeslut({ ...bas, harLänk: true })).toBe('hoppa');
        expect(nyårsBeslut({ ...bas, påKartan: false })).toBe('hoppa');
        expect(nyårsBeslut({ ...bas, år: null })).toBe('hoppa');
    });
});
