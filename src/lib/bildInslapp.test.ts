import { describe, expect, it } from 'vitest';
import { allaInne, släppIn } from './bildInslapp';

describe('släppIn (VADKUL#454)', () => {
    it('släpper in de nya en i taget i målets ordning', () => {
        const mål = ['a', 'b', 'c'];
        let inne: readonly string[] = [];
        inne = släppIn(inne, mål, 1);
        expect(inne).toEqual(['a']);
        inne = släppIn(inne, mål, 1);
        expect(inne).toEqual(['a', 'b']);
        inne = släppIn(inne, mål, 1);
        expect(inne).toEqual(['a', 'b', 'c']);
        expect(allaInne(inne, mål)).toBe(true);
    });

    it('de som står kvar står kvar, de som fallit bort försvinner direkt', () => {
        const inne = släppIn(['a', 'b', 'c'], ['c', 'x', 'a'], 1);
        expect(inne).toEqual(['c', 'x', 'a']);
        expect(släppIn(['a', 'b'], ['b'], 0)).toEqual(['b']);
    });

    it('ger samma array när inget ändras', () => {
        const inne = ['a', 'b'];
        expect(släppIn(inne, ['a', 'b'], 1)).toBe(inne);
        expect(släppIn(inne, ['a', 'b'], 0)).toBe(inne);
    });

    it('tomt mål tömmer, och allaInne gäller tomt mål', () => {
        expect(släppIn(['a'], [], 1)).toEqual([]);
        expect(allaInne([], [])).toBe(true);
        expect(allaInne(['a'], ['a', 'b'])).toBe(false);
    });
});
