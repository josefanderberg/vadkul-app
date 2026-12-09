import { describe, expect, it } from 'vitest';
import { WEATHER_PENDING, weatherEmoji } from '@vadkul/kontrakt';
import { väderIkon } from './vaderIkon';

describe('väderIkon (vädret som symbol, VADKUL#439)', () => {
    it('varje SMHI-symbol får en egen systemsymbol, dag som natt', () => {
        const dag = new Date(2026, 11, 9, 12).getTime();
        const natt = new Date(2026, 11, 9, 23).getTime();
        for (let symbol = 1; symbol <= 27; symbol++) {
            for (const t of [dag, natt]) {
                const emoji = weatherEmoji(symbol, t);
                // Bara termometern för kontraktets egen reserv.
                expect(väderIkon(emoji), `${symbol} ${emoji}`).not.toBe('termometer');
            }
        }
    });
    it('klart väder: sol på dagen, måne på natten', () => {
        expect(väderIkon(weatherEmoji(1, new Date(2026, 11, 9, 12).getTime()))).toBe('sol');
        expect(väderIkon(weatherEmoji(1, new Date(2026, 11, 9, 23).getTime()))).toBe('måne');
    });
    it('med och utan variantväljare', () => {
        expect(väderIkon('☁️')).toBe('moln');
        expect(väderIkon('☁')).toBe('moln');
        expect(väderIkon('🌨️')).toBe('snöfall');
    });
    it('platshållaren och okända tecken får en symbol, aldrig emojin', () => {
        expect(väderIkon(WEATHER_PENDING.emoji)).toBe('solOchMoln');
        expect(väderIkon('🦄')).toBe('termometer');
        expect(väderIkon('')).toBe('termometer');
    });
});
