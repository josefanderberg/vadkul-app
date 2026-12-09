/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EVENT_CATEGORY_KEYS } from '@vadkul/kontrakt';
import { BRICKA_NYCKLAR } from './brickNycklar.generated';
import { brickaIkon } from './brickor';
import {
    ärValdKropp,
    avkodaPng,
    emojiBild,
    klipp,
    emojiBildDelar,
    emojiBildFil,
    emojiId,
    färga,
    ikonLager,
    ikonNamnUr,
    kodaPng,
    läggPå,
    medEmojiBilder,
    type Rgba,
} from './emojiBricka';
import { BRICK_RUTA, BRICK_RUTA_2X, EMOJI_LÄGE, EMOJI_LÄGE_2X, KROPP_NYCKLAR } from './emojiNycklar.generated';
import { IKON_LÄGE, IKON_NAMN, KROPP_BLÄCK } from './ikonNycklar.generated';
import { kategoriFor } from './kategorier';
import { brickIkon } from './symbol';

const png = (namn: string) => avkodaPng(new Uint8Array(readFileSync(fileURLToPath(new URL(`../../assets/brickor/${namn}.png`, import.meta.url)))));

describe('emojiId', () => {
    it('hex-kodpunkter utan VS16, så 🍽 och 🍽️ blir samma', () => {
        expect(emojiId('🤿')).toBe('1f93f');
        expect(emojiId('🍽️')).toBe(emojiId('🍽'));
        expect(emojiId('🧑‍🤝‍🧑')).toBe('1f9d1-200d-1f91d-200d-1f9d1');
        expect(emojiId('')).toBe('');
    });
    it('varje bakad emoji ligger under sitt eget id', () => {
        for (const [id, { e }] of Object.entries(EMOJI_LÄGE)) expect(emojiId(e)).toBe(id);
    });
});

describe('emojiBild', () => {
    it('eventets egen ikon på en sportbricka blir en egen bild (VADKUL#371)', () => {
        expect(emojiBild('bricka-sport', '🏒', '⚽')).toBe('bricka-sport~i-hockey');
        expect(emojiBild('bricka-sport-vald', '🏒', '⚽')).toBe('bricka-sport-vald~i-hockey');
        expect(emojiBild('bricka-music-gron', '🏒', '🎵')).toBe('bricka-music-gron~i-hockey');
    });
    it('en emoji utan egen ikon får kategorins reservikon, som på webben', () => {
        // Dykmasken (Josefs ⚽/🤿 1/11) har ingen egen ikon: pokalen, inte fotbollen.
        expect(emojiBild('bricka-sport', '🤿', '⚽')).toBe('bricka-sport~i-trophy');
        expect(emojiBild('bricka-sport', 'x', '⚽')).toBe('bricka-sport~i-trophy');
    });
    it('ingen egen bild när den förbakade brickan redan bär ikonen', () => {
        expect(emojiBild('bricka-sport', '⚽', '⚽')).toBe('');
        expect(emojiBild('bricka-food', '🍽', '🍽️')).toBe('');
        expect(emojiBild('bricka-music', '🎵', '🎵')).toBe('');
    });
    it('gröna kroppar och Marknad får Övrigts ikon, aldrig emojin (VADKUL#421)', () => {
        expect(emojiBild('bricka-sport-gron', '🤿', '⚽')).toBe('bricka-sport-gron~i-sparkles');
        expect(emojiBild('bricka-sport-gron-vald', '🤿', '⚽')).toBe('bricka-sport-gron-vald~i-sparkles');
        expect(emojiBild('bricka-market', '🤿', '🛍️')).toBe('bricka-market~i-sparkles');
        // En obakad emoji får samma reserv.
        expect(emojiBild('bricka-sport-gron', 'x', '⚽')).toBe('bricka-sport-gron~i-sparkles');
        expect(emojiBild('bricka-market', 'x', '🛍️')).toBe('bricka-market~i-sparkles');
    });
    it('symbolens id säger om den är en ikon', () => {
        expect(ikonNamnUr('i-hockey')).toBe('hockey');
        expect(ikonNamnUr('1f93f')).toBeNull();
        expect(emojiBildDelar('bricka-sport-sparad~i-party-popper')).toEqual({ kropp: 'kropp-sport-sparad', id: 'i-party-popper' });
        expect(emojiBildFil('bricka-sport~i-hockey')).toBe('bricka-sport_i-hockey.png');
    });
    it('delarna och filnamnet går att läsa ur nyckeln', () => {
        expect(emojiBildDelar('bricka-sport-guld-vald~1f93f')).toEqual({ kropp: 'kropp-sport-guld-vald', id: '1f93f' });
        expect(emojiBildDelar('bricka-sport')).toBeNull();
        expect(emojiBildFil('bricka-sport~1f93f')).toBe('bricka-sport_1f93f.png');
    });
    it('en vald kropp sätts ihop med 2x-emojin (VADKUL#340)', () => {
        expect(ärValdKropp('kropp-sport-vald')).toBe(true);
        expect(ärValdKropp('kropp-sport-guld-vald')).toBe(true);
        expect(ärValdKropp('kropp-sport')).toBe(false);
        expect(ärValdKropp('kropp-sport-sparad')).toBe(false);
        // Varje emoji finns i båda upplösningarna, varje cell ligger i ett
        // ark som finns, och 2x-rutan är dubbla.
        const antalArk = Math.max(...Object.values(EMOJI_LÄGE_2X).map(l => l.ark)) + 1;
        for (let n = 0; n < antalArk; n++) expect(png(`emoji2x-${n}`).bredd).toBeGreaterThan(0);
        expect(Object.keys(EMOJI_LÄGE_2X).sort()).toEqual(Object.keys(EMOJI_LÄGE).sort());
        // (Rutan avrundas per upplösning, så 2x kan vara en pixel mindre.)
        expect(Math.abs(BRICK_RUTA_2X.bredd - BRICK_RUTA.bredd * 2)).toBeLessThanOrEqual(1);
        expect(Math.abs(BRICK_RUTA_2X.höjd - BRICK_RUTA.höjd * 2)).toBeLessThanOrEqual(1);
        // Avkodar alla 2x-ark (~5 MB styck): över standardgränsen på en belastad maskin.
    }, 30_000);
    it('varje bricka har en kropp att sätta ihop på', () => {
        const kroppar = new Set(KROPP_NYCKLAR);
        for (const n of BRICKA_NYCKLAR.filter(x => x.startsWith('bricka-'))) {
            expect(kroppar.has(n.replace(/^bricka-/, 'kropp-'))).toBe(true);
        }
        for (const cat of EVENT_CATEGORY_KEYS) {
            const ikon = brickaIkon({ category: cat, guld: true, vald: true });
            expect(emojiBildDelar(`${ikon}~1f93f`)!.kropp).toBe(`kropp-${cat}-guld-vald`);
        }
    });
});

describe('klipp', () => {
    const bild: Rgba = { bredd: 3, höjd: 2, data: new Uint8Array(Array.from({ length: 24 }, (_, i) => i)) };
    it('klipper ut rutan rad för rad', () => {
        const ut = klipp(bild, 1, 0, 2, 2);
        expect([ut.bredd, ut.höjd]).toEqual([2, 2]);
        expect(Array.from(ut.data)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 16, 17, 18, 19, 20, 21, 22, 23]);
    });
    it('vägrar en ruta utanför bilden', () => {
        expect(() => klipp(bild, 2, 0, 2, 1)).toThrow();
        expect(() => klipp(bild, 0, 1, 1, 2)).toThrow();
    });
});

describe('medEmojiBilder', () => {
    const fc = {
        type: 'FeatureCollection' as const,
        features: [
            { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [0, 0] }, properties: { ikon: 'bricka-sport', emojiBild: 'bricka-sport~1f93f' } },
            { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [1, 1] }, properties: { ikon: 'bricka-art', emojiBild: 'bricka-art~1f3b8' } },
            { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [2, 2] }, properties: { ikon: 'bricka-music', emojiBild: '' } },
        ],
    };
    it('byter bara till bilder som är klara', () => {
        const ut = medEmojiBilder(fc, new Set(['bricka-sport~1f93f']));
        expect(ut.features.map(f => f.properties.ikon)).toEqual(['bricka-sport~1f93f', 'bricka-art', 'bricka-music']);
    });
    it('rör inget när inget är klart', () => {
        expect(medEmojiBilder(fc, new Set())).toBe(fc);
    });
});

describe('PNG och sammansättning', () => {
    it('kodar och avkodar samma pixlar', () => {
        const bild: Rgba = { bredd: 3, höjd: 2, data: new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]) };
        expect(avkodaPng(kodaPng(bild))).toEqual(bild);
        // En riktig kropp: jämför byte för byte utan att skriva ut 148 000 tal vid fel.
        const kropp = png('kropp-sport');
        const tillbaka = avkodaPng(kodaPng(kropp));
        expect([tillbaka.bredd, tillbaka.höjd]).toEqual([kropp.bredd, kropp.höjd]);
        expect(tillbaka.data.every((v, i) => v === kropp.data[i])).toBe(true);
    }, 30_000);
    it('source-over: täckande emoji ersätter, halvgenomskinlig blandas, genomskinlig lämnar', () => {
        const kropp: Rgba = { bredd: 3, höjd: 1, data: new Uint8Array([100, 100, 100, 255, 100, 100, 100, 255, 0, 0, 0, 0]) };
        const emoji: Rgba = { bredd: 3, höjd: 1, data: new Uint8Array([200, 0, 0, 255, 200, 0, 0, 0, 200, 0, 0, 128]) };
        expect(Array.from(läggPå(kropp, emoji, 0, 0).data)).toEqual([200, 0, 0, 255, 100, 100, 100, 255, 200, 0, 0, 128]);
        // Utanför rutan klipps: bara emojins första pixel hamnar i kroppen.
        expect(Array.from(läggPå(kropp, emoji, 2, 0).data)).toEqual([100, 100, 100, 255, 100, 100, 100, 255, 200, 0, 0, 255]);
        expect(kropp.data[0]).toBe(100);
    });

    it('färga byter färgen och behåller täckningen', () => {
        const mask: Rgba = { bredd: 2, höjd: 1, data: new Uint8Array([10, 20, 30, 255, 1, 2, 3, 40]) };
        expect([...färga(mask, [200, 100, 50]).data]).toEqual([200, 100, 50, 255, 200, 100, 50, 40]);
        expect(mask.data[0]).toBe(10);
    });
    it('varje ikon har sina tre lager inom arken, och varje kropp sitt bläck', () => {
        const ark = png('ikonark');
        const ark2x = png('ikonark-2x');
        expect(Object.keys(IKON_LÄGE).sort()).toEqual([...IKON_NAMN].sort());
        for (const l of Object.values(IKON_LÄGE)) {
            for (const [a, c] of [[ark, l.vit], [ark, l.mask], [ark2x, l.mask2x]] as const) {
                expect(c.ax + c.w).toBeLessThanOrEqual(a.bredd);
                expect(c.ay + c.h).toBeLessThanOrEqual(a.höjd);
            }
        }
        expect(Object.keys(KROPP_BLÄCK).sort()).toEqual([...KROPP_NYCKLAR].sort());
        // Färgade kroppar får den vita ikonen, de ljusa (och alla valda) bläck.
        expect(KROPP_BLÄCK['kropp-sport']).toBeNull();
        expect(KROPP_BLÄCK['kropp-sport-pop']).toBeNull();
        expect(KROPP_BLÄCK['kropp-sport-gron']).toBeNull();
        for (const k of KROPP_NYCKLAR.filter(n => ärValdKropp(n) || /-(sparad|guld|stjarna)$/.test(n))) {
            expect(KROPP_BLÄCK[k], k).not.toBeNull();
        }
    });

    // GULDTESTET för hela kedjan: kropp + kategorins IKON på webbens plats och
    // i webbens färg ska bli den förbakade brickan (webbens egen bild, som
    // sedan VADKUL#371 bär ikonen). Bryts det har bakningen, avkodningen,
    // färgningen, sammansättningen eller appens ikontabeller glidit isär
    // från webbens.
    it('kropp + kategorins ikon = den förbakade brickan, i alla varianter', () => {
        let värst = 0;
        const ark = png('ikonark');
        const ark2x = png('ikonark-2x');
        const varianter = ['', '-pop', '-vald', '-sparad', '-sparad-vald', '-guld', '-guld-vald', '-stjarna', '-stjarna-vald', '-gron', '-gron-vald'];
        for (const cat of EVENT_CATEGORY_KEYS) {
            for (const variant of varianter) {
                const namn = brickIkon(kategoriFor(cat).emoji, cat, variant.startsWith('-gron'));
                expect(namn, cat).toBeTruthy();
                const kropp = png(`kropp-${cat}${variant}`);
                // De valda kropparna är bakade i dubbel upplösning (VADKUL#340)
                // och sätts ihop med 2x-masken, som useEmojiBrickor gör.
                const stor = ärValdKropp(`kropp-${cat}${variant}`);
                const ruta = stor ? BRICK_RUTA_2X : BRICK_RUTA;
                expect([kropp.bredd, kropp.höjd]).toEqual([ruta.bredd, ruta.höjd]);
                const lager = ikonLager(stor ? ark2x : ark, `kropp-${cat}${variant}`, namn!);
                const ihop = läggPå(kropp, lager.bild, lager.x, lager.y).data;
                const facit = png(`bricka-${cat}${variant}`).data;
                // Förmultiplicerat (färg × alfa) - det som syns. I nästan
                // genomskinliga kantpixlar är 8-bitarsfärgen grov i sig.
                for (let i = 0; i < facit.length; i += 4) {
                    const a = ihop[i + 3] / 255;
                    const b = facit[i + 3] / 255;
                    for (let k = 0; k < 3; k++) värst = Math.max(värst, Math.abs(ihop[i + k] * a - facit[i + k] * b));
                    värst = Math.max(värst, Math.abs(ihop[i + 3] - facit[i + 3]));
                }
            }
        }
        expect(värst).toBeLessThanOrEqual(3);
    }, 60_000);

    // De bakade emojilagren (används inte av brickorna sedan VADKUL#439, men
    // ligger kvar i bakningen) ska ligga i kroppens ruta, i båda upplösningarna.
    it('emoji-lagren ryms i kropparnas ruta', () => {
        for (const [id, l] of Object.entries(EMOJI_LÄGE).slice(0, 40)) {
            const e = png(`emoji/${id}`);
            expect(l.x + e.bredd).toBeLessThanOrEqual(BRICK_RUTA.bredd);
            expect(l.y + e.höjd).toBeLessThanOrEqual(BRICK_RUTA.höjd);
            const l2 = EMOJI_LÄGE_2X[id];
            expect(l2.x + l2.w).toBeLessThanOrEqual(BRICK_RUTA_2X.bredd);
            expect(l2.y + l2.h).toBeLessThanOrEqual(BRICK_RUTA_2X.höjd);
        }
    });
});
