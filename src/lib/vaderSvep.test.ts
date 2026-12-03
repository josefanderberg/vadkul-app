import { describe, expect, it } from 'vitest';
import { RAM_MAX_MS, RAM_MIN_MS, ramLängdMs, SVEP_TOTAL_MS } from './vaderSvep';

describe('ramLängdMs', () => {
    it('ett helt dygn (25 ramar) tar ungefär svepets tid, som på webben', () => {
        expect(ramLängdMs(25) * 25).toBeCloseTo(SVEP_TOTAL_MS, 6);
    });
    it('ett kort svep står aldrig längre än taket per ram', () => {
        expect(ramLängdMs(3)).toBe(RAM_MAX_MS);
    });
    it('ett mycket långt svep går aldrig fortare än golvet per ram', () => {
        expect(ramLängdMs(200)).toBe(RAM_MIN_MS);
    });
    it('utan ramar faller den tillbaka på taket', () => {
        expect(ramLängdMs(0)).toBe(RAM_MAX_MS);
    });
});
