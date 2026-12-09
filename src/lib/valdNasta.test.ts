import { describe, expect, it } from 'vitest';
import { nästaIHögen, valdNästaLäge } from './valdNasta';

describe('Nästa på den valda multibrickan (VADKUL#446, webbens .pin-next)', () => {
    it('läget skalas med kroppen och står utanför droppens kant', () => {
        const l = valdNästaLäge(80);
        expect(l.dx).toBeCloseTo(27 * 80 / 44);
        expect(l.upp).toBeCloseTo(16 * 80 / 44);
        // Vänsterkanten utanför droppens kant i den höjden (webben: 39,5 av
        // 44, alltså 17,5 från mitten).
        expect(l.dx - l.storlek / 2).toBeGreaterThan(17.5 * 80 / 44);
        expect(valdNästaLäge(200).storlek).toBe(32);
    });
    it('nästa i högen, runt, och inget utan hög', () => {
        const hög = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
        expect(nästaIHögen(hög, 'a')?.id).toBe('b');
        expect(nästaIHögen(hög, 'c')?.id).toBe('a');
        expect(nästaIHögen(hög, null)?.id).toBe('a');
        expect(nästaIHögen([{ id: 'a' }], 'a')).toBeNull();
    });
});
