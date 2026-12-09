import { describe, expect, it } from 'vitest';
import { behöverLäsMer, nästaUtfällda, organizerPageSlug, utfällningsNyckel, utfälldScroll } from './listUtfallning';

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

describe('en nyss utfälld rad scrollas fram (VADKUL#445, webbens expandScrollBy)', () => {
    it('inget när raden redan ryms', () => {
        expect(utfälldScroll(100, 400, 0, 800, 88)).toBe(0);
    });
    it('så att nederkanten syns, med luft', () => {
        expect(utfälldScroll(500, 900, 0, 800, 88)).toBe(112);
    });
    it('aldrig så långt att överkanten hamnar under det klistrade huvudet', () => {
        expect(utfälldScroll(150, 1400, 0, 800, 88)).toBe(62);
        expect(utfälldScroll(50, 1400, 0, 800, 88)).toBe(0);
    });
});
