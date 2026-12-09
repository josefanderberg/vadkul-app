import { describe, expect, it } from 'vitest';
import { EVENT_CATEGORY_KEYS } from '@vadkul/kontrakt';
import { IKON_NAMN, EMOJI_IKON, KATEGORI_IKON } from './ikonNycklar.generated';
import { KATEGORIER } from './kategorier';
import { RESERV_IKON, brickIkon, normEmoji, symbolIkon } from './symbol';

describe('ikontabellerna (avskrivna ur webben av bakskriptet)', () => {
    it('varje emoji och kategori pekar på en ikon som är bakad', () => {
        for (const namn of [...Object.values(EMOJI_IKON), ...Object.values(KATEGORI_IKON)]) {
            expect(IKON_NAMN, namn).toContain(namn);
        }
    });
    it('varje kategori har en reservikon, och dess egen emoji har en ikon', () => {
        for (const k of EVENT_CATEGORY_KEYS) {
            expect(KATEGORI_IKON[k], k).toBeTruthy();
            expect(symbolIkon(KATEGORIER[k].emoji), k).toBeTruthy();
        }
    });
});

describe('normEmoji', () => {
    it('tar bort variantväljare och hudton, behåller sammansatta emoji', () => {
        expect(normEmoji('🍽️')).toBe('🍽');
        expect(normEmoji('🏃🏽')).toBe('🏃');
        expect(normEmoji('🧑‍💻')).toBe('🧑‍💻');
    });
});

describe('symbolIkon (listor, kort, kategorirader)', () => {
    it('emojins egen ikon går före kategorins', () => {
        expect(symbolIkon('🏒', 'sport')).toBe('hockey');
        expect(symbolIkon('🍽️', 'music')).toBe('utensils');
    });
    it('okänd eller saknad emoji får kategorins ikon', () => {
        expect(symbolIkon('🦄', 'music')).toBe('music');
        expect(symbolIkon(undefined, 'sport')).toBe('trophy');
        expect(symbolIkon('🦄', 'market')).toBe('store');
    });
    it('utan känd kategori: emojins ikon, annars Övrigts - aldrig emojin (VADKUL#421)', () => {
        expect(RESERV_IKON).toBe('sparkles');
        expect(symbolIkon('⛪', 'svenskakyrkan')).toBe('church');
        expect(symbolIkon('🦄')).toBe(RESERV_IKON);
        expect(symbolIkon('🦄', 'constructor')).toBe(RESERV_IKON);
        expect(symbolIkon('constructor')).toBe(RESERV_IKON);
        expect(symbolIkon(null, null)).toBe(RESERV_IKON);
        expect(IKON_NAMN).toContain(RESERV_IKON);
    });
    it('fåglarna har en egen ikon (VADKUL#421)', () => {
        for (const e of ['🐦', '🕊️', '🦅', '🦆']) expect(symbolIkon(e, 'other'), e).toBe('bird');
    });
});

describe('brickIkon (kartans bricka, som webbens)', () => {
    it('egen ikon alltid, reservikon bara på kategorins färg', () => {
        expect(brickIkon('🏒', 'sport', true)).toBe('hockey');
        expect(brickIkon('🦄', 'sport', false)).toBe('trophy');
        // Gröna kroppar och Marknad (delar färg med de egna eventens gröna på
        // webben) pekar inte ut någon kategori: Övrigts ikon, aldrig emojin (VADKUL#421).
        expect(brickIkon('🦄', 'sport', true)).toBe(RESERV_IKON);
        expect(brickIkon('🦄', 'market', false)).toBe(RESERV_IKON);
        expect(brickIkon('🦄', 'constructor', false)).toBe(RESERV_IKON);
    });
});
