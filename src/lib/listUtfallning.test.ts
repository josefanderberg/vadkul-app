import { describe, expect, it } from 'vitest';
import { behöverLäsMer, nästaUtfällda, organizerPageSlug, utfällningsNyckel, utfälldJustering } from './listUtfallning';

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

describe('utfälldJustering (#452, webbens expandAlignBy)', () => {
    it('raden längre ner: scrolla tills bilden står under huvudet', () => {
        expect(utfälldJustering(500, 180)).toBe(320);
    });
    it('raden delvis under huvudet: scrolla uppåt', () => {
        expect(utfälldJustering(120, 180)).toBe(-60);
    });
    it('står redan där (inom en punkt): ingen scroll', () => {
        expect(utfälldJustering(180.6, 180)).toBe(0);
        expect(utfälldJustering(179, 180)).toBe(0);
    });
});
