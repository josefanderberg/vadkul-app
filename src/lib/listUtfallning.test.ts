import { describe, expect, it } from 'vitest';
import { behöverLäsMer, nästaUtfällda, organizerPageSlug, utfällningsNyckel } from './listUtfallning';

describe('utfällningen i listan under kortet (VADKUL#436, webbens listExpand)', () => {
    it('en rad i taget: samma rad fäller ihop, en annan tar över', () => {
        expect(nästaUtfällda(null, 'a')).toBe('a');
        expect(nästaUtfällda('a', 'a')).toBeNull();
        expect(nästaUtfällda('a', 'b')).toBe('b');
    });
    it('den boostade tvillingen överst har en egen nyckel', () => {
        expect(utfällningsNyckel('x')).toBe('x');
        expect(utfällningsNyckel('x', true)).toBe('boost:x');
        expect(utfällningsNyckel('x', true)).not.toBe(utfällningsNyckel('x'));
    });
    it('Läs mer vid lång text eller många radbrytningar', () => {
        expect(behöverLäsMer(null)).toBe(false);
        expect(behöverLäsMer('Kort text.')).toBe(false);
        expect(behöverLäsMer('a'.repeat(161))).toBe(true);
        expect(behöverLäsMer('ett\ntvå\ntre\nfyra')).toBe(true);
    });
    it('arrangörssidans slug kommer från kontraktet', () => {
        expect(typeof organizerPageSlug).toBe('function');
    });
});
