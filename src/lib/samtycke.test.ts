import { describe, expect, it } from 'vitest';
import { inloggningFärsk, tolkaSamtycke } from './samtycke';

describe('samtycke', () => {
    it('bara ett uttryckligt ja är ett ja', () => {
        expect(tolkaSamtycke('ja')).toBe('ja');
        expect(tolkaSamtycke('nej')).toBe('nej');
        for (const v of [null, undefined, true, 'JA', {}]) expect(tolkaSamtycke(v)).toBeNull();
    });
    it('en gammal eller okänd inloggning räcker inte för radering', () => {
        const nu = Date.UTC(2026, 11, 24);
        expect(inloggningFärsk(new Date(nu - 60_000).toISOString(), nu)).toBe(true);
        expect(inloggningFärsk(new Date(nu - 5 * 60_000).toISOString(), nu)).toBe(false);
        expect(inloggningFärsk(undefined, nu)).toBe(false);
    });
});
