import { describe, expect, it } from 'vitest';
import { precipParticles, type PrecipParticle } from '@vadkul/kontrakt';
import { FALL_MARGINAL_PT, partikelBana } from './vaderPartiklar';

const flinga = (över: Partial<PrecipParticle> = {}): PrecipParticle => ({
    type: 'flake', left: 50, size: 7, dur: 10, delay: 0, sway: 12, opacity: 0.9, ...över,
});

describe('partikelBana', () => {
    it('faller från strax ovanför skärmen till strax under den, i kontraktets takt', () => {
        const b = partikelBana(flinga(), 844);
        expect(b.från).toBe(-FALL_MARGINAL_PT);
        expect(b.till).toBe(844 + FALL_MARGINAL_PT);
        expect(b.varaktighetMs).toBe(10_000);
        expect(b.startAndel).toBe(0);
    });

    it('en negativ fördröjning betyder att partikeln redan är på väg, som webbens animation-delay', () => {
        expect(partikelBana(flinga({ dur: 10, delay: -2.5 }), 800).startAndel).toBeCloseTo(0.25, 6);
        // Längre bakåt än ett helt fall: samma läge som ett fall senare.
        expect(partikelBana(flinga({ dur: 10, delay: -12.5 }), 800).startAndel).toBeCloseTo(0.25, 6);
    });

    it('kontraktets egna partiklar ger alltid en spelbar bana', () => {
        for (const p of precipParticles({ kind: 'sleet', intensity: 3 })) {
            const b = partikelBana(p, 844);
            expect(b.startAndel).toBeGreaterThanOrEqual(0);
            expect(b.startAndel).toBeLessThan(1);
            expect(b.varaktighetMs).toBeGreaterThan(0);
            expect(b.till).toBeGreaterThan(b.från);
        }
    });

    it('tål orimliga värden utan att ge NaN', () => {
        const b = partikelBana(flinga({ dur: 0, delay: 0 }), -5);
        expect(b.startAndel).toBe(0);
        expect(b.varaktighetMs).toBe(1000);
        expect(b.till).toBe(FALL_MARGINAL_PT);
    });
});
