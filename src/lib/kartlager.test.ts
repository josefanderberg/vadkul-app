import { describe, expect, it } from 'vitest';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import type { Önskan } from './onskningar';
import {
    antalIkon, bläddraTill, BRICK_SORT_STEG, brickSort, byggBrickor, byggÖnskningar, INGEN_BLÄDDRING, kapaEtikett, kvarAttBläddra,
    kvarIkon, medDagensBästa, valdPlats,
    type Bläddring,
} from './kartlager';
import { BARA_POPULÄRA } from './bildBrickor';

const ev = (id: string, h: number, extra: Partial<AppFeedEvent> = {}): AppFeedEvent => ({
    id,
    title: id,
    time: new Date(2026, 8, 29, h).toISOString(),
    hasSpecificTime: true,
    lat: 59.33,
    lng: 18.06,
    category: 'music',
    ...extra,
});

const NU = new Date(2026, 8, 29, 15).getTime();

describe('byggBrickor', () => {
    it('en bricka per plats med antal, representanten är första levande', () => {
        const fc = byggBrickor([ev('sen', 19), ev('förbi', 10), ev('tidig', 17), ev('annan', 18, { lat: 59.4 })], { nowMs: NU });
        expect(fc.features).toHaveLength(2);
        const grupp = fc.features.find(f => f.properties.antal === 3)!;
        expect(grupp.properties.id).toBe('tidig');
        expect(grupp.properties.past).toBe(false);
    });
    it('alla passerade → dimmad och lägst ritordning', () => {
        const fc = byggBrickor([ev('a', 9), ev('b', 10)], { nowMs: NU });
        expect(fc.features[0].properties).toMatchObject({ past: true, sort: 0, antal: 2 });
    });
    it('valt event blir representant med vald-variant överst', () => {
        const fc = byggBrickor([ev('a', 17), ev('b', 18, { category: 'art' })], { nowMs: NU, valtId: 'b' });
        expect(fc.features[0].properties).toMatchObject({ id: 'b', ikon: 'bricka-art-vald', sort: 4, label: 'Konst' });
    });
    it('stjärnmärkt → guldbricka med ⭐, och stjärnan lyfter representanten i gruppen', () => {
        const stjärnor = new Set(['sen']);
        const fc = byggBrickor([ev('tidig', 17), ev('sen', 19)], { nowMs: NU, stjärnor });
        expect(fc.features[0].properties).toMatchObject({ id: 'sen', ikon: 'bricka-music-stjarna', sort: 3 });
        // Ett passerat stjärnevent lyfts inte - stjärnan lyser bara tills det varit.
        const förbi = byggBrickor([ev('tidig', 17), ev('gammal', 10)], { nowMs: NU, stjärnor: new Set(['gammal']) });
        expect(förbi.features[0].properties.id).toBe('tidig');
        expect(förbi.features[0].properties.ikon).toBe('bricka-music');
    });
    it('boostat → guldbricka med ⭐ överst i ritordningen, via overlayn ELLER eventets eget featuredUntil (4/11)', () => {
        const slut = new Date(2026, 8, 30).getTime();
        const fc = byggBrickor([ev('tidig', 17), ev('sen', 19)], { nowMs: NU, boostar: new Map([['sen', slut]]) });
        expect(fc.features[0].properties).toMatchObject({ id: 'sen', ikon: 'bricka-music-stjarna', sort: 3, fast: true, pop: true });
        const egen = byggBrickor([ev('tidig', 17), ev('eget', 19, { featuredUntil: new Date(slut).toISOString() } as Partial<AppFeedEvent>)], { nowMs: NU });
        expect(egen.features[0].properties).toMatchObject({ id: 'eget', ikon: 'bricka-music-stjarna' });
        // Vald boostad = vald-varianten av stjärnbrickan, allra överst.
        const vald = byggBrickor([ev('sen', 19)], { nowMs: NU, valtId: 'sen', boostar: new Map([['sen', slut]]) });
        expect(vald.features[0].properties).toMatchObject({ ikon: 'bricka-music-stjarna-vald', sort: 4 });
        // Utgången boost = vanlig bricka; passerat boostat event lyfts inte.
        const utgången = byggBrickor([ev('x', 17)], { nowMs: NU, boostar: new Map([['x', NU - 1]]) });
        expect(utgången.features[0].properties.ikon).toBe('bricka-music');
        const förbi = byggBrickor([ev('tidig', 17), ev('gammal', 10)], { nowMs: NU, boostar: new Map([['gammal', slut]]) });
        expect(förbi.features[0].properties).toMatchObject({ id: 'tidig', ikon: 'bricka-music' });
    });
    it('Ticketmaster → guld, pop → tjock kant, sparad → vit kropp', () => {
        const tm = byggBrickor([ev('https://www.ticketmaster.se/event/1', 17, { category: 'stage' })], { nowMs: NU });
        expect(tm.features[0].properties.ikon).toBe('bricka-stage-guld');
        const pop = byggBrickor([ev('p', 17, { pop: true })], { nowMs: NU });
        expect(pop.features[0].properties.ikon).toBe('bricka-music-pop');
        const sparad = byggBrickor([ev('s', 17)], { nowMs: NU, ärSparad: id => id === 's' });
        expect(sparad.features[0].properties.ikon).toBe('bricka-music-sparad');
    });
    // Sedan VADKUL#371 är symbolen en egen ikon: hockeyklubban har sin egen,
    // dykmasken (Josef 1/11: ⚽ på kartan, 🤿 i kortet) får sportens reservikon.
    it('eventets egen emoji ger en egen bild med dess ikon, även för den valda varianten', () => {
        const fc = byggBrickor([ev('h', 17, { category: 'sport', emoji: '🏒' })], { nowMs: NU });
        expect(fc.features[0].properties).toMatchObject({
            ikon: 'bricka-sport',
            emojiBild: 'bricka-sport~i-hockey',
            valdEmojiBild: 'bricka-sport-vald~i-hockey',
        });
        const dyk = byggBrickor([ev('dyk', 17, { category: 'sport', emoji: '🤿' })], { nowMs: NU });
        expect(dyk.features[0].properties).toMatchObject({ emojiBild: 'bricka-sport~i-trophy', valdEmojiBild: 'bricka-sport-vald~i-trophy' });
        const vald = byggBrickor([ev('dyk', 17, { category: 'sport', emoji: '🤿', pop: true })], { nowMs: NU, valtId: 'dyk' });
        expect(vald.features[0].properties).toMatchObject({ ikon: 'bricka-sport-vald', emojiBild: 'bricka-sport-vald~i-trophy', valdEmojiBild: '' });
    });
    it('ingen egen bild när brickan redan visar kortets emoji', () => {
        for (const extra of [{ category: 'sport', emoji: '⚽' }, { category: 'sport' }, { category: 'sport', emoji: '' }]) {
            const fc = byggBrickor([ev('a', 17, extra)], { nowMs: NU });
            expect(fc.features[0].properties).toMatchObject({ emojiBild: '', valdEmojiBild: '' });
        }
    });
    it('kyrkan och PRO har Övrigts bricka men sin egen emoji i kortet - samma på kartan', () => {
        const fc = byggBrickor([ev('k', 17, { category: 'svenskakyrkan' })], { nowMs: NU });
        expect(fc.features[0].properties).toMatchObject({ ikon: 'bricka-other', emojiBild: 'bricka-other~i-church' });
    });
    it('badgen är en bakad bild per antal, ingen för ensamma event', () => {
        expect(antalIkon(1)).toBe('');
        expect(antalIkon(2)).toBe('antal-2');
        expect(antalIkon(99)).toBe('antal-99');
        expect(antalIkon(140)).toBe('antal-99plus');
        const fc = byggBrickor([ev('a', 17), ev('b', 18), ev('c', 19)], { nowMs: NU });
        expect(fc.features[0].properties.antalIkon).toBe('antal-3');
    });
    it('önskningarna blir ett eget lager med kategoribricka och Önskas-etikett', () => {
        const w: Önskan = {
            id: 'w1', title: 'Loppis i Vasaparken varje helg hela hösten', category: 'market',
            description: '', lat: 59.34, lng: 18.05, uid: 'u1', hostName: 'Josef',
            createdAt: NU, expiresAt: NU + 1, fulfilled: false,
        };
        const fc = byggÖnskningar([w]);
        expect(fc.features).toHaveLength(1);
        expect(fc.features[0].properties.id).toBe('w1');
        expect(fc.features[0].properties.ikon).toBe('bricka-market');
        expect(fc.features[0].properties.etikett).toBe('Önskas · Loppis i Vasaparke…');
        expect(fc.features[0].geometry.coordinates).toEqual([18.05, 59.34]);
    });
    it('etiketten bär representantens kapade titel', () => {
        const fc = byggBrickor([ev('x', 17, { title: 'Luleå Hockey/MSSK – Färjestad BK' })], { nowMs: NU });
        expect(fc.features[0].properties.titel).toBe('Luleå Hockey/MSSK…');
        expect(fc.features[0].properties.label).toBe('Musik');
    });
    it('populära får etikettplatsen före stora grupper, stora före små', () => {
        const fc = byggBrickor([
            ev('ensam', 17, { lat: 59.1 }),
            ev('g1', 17, { lat: 59.2 }), ev('g2', 18, { lat: 59.2 }), ev('g3', 19, { lat: 59.2 }),
            ev('pop', 17, { lat: 59.3, pop: true }),
        ], { nowMs: NU });
        const prio = (id: string) => fc.features.find(f => f.properties.id === id)!.properties.etikettPrio;
        expect(prio('pop')).toBeLessThan(prio('g1'));
        expect(prio('g1')).toBeLessThan(prio('ensam'));
    });
});

// Kartan har ett brick- och "+N"-lager per steg (components/KartBrickor): med
// flera sort-värden i samma lager blinkar brickorna när kartan stannat
// (maplibre-native#5194). En bricka vars sort saknar steg ritas inte alls.
describe('ett lager per sort-steg (VADKUL#351)', () => {
    const sanningar = [false, true];
    it('varje sort som brickkällan kan få har ett steg', () => {
        for (const past of sanningar) for (const stjärna of sanningar) for (const framhävd of sanningar) {
            expect(BRICK_SORT_STEG).toContain(brickSort({ vald: false, past, stjärna, framhävd }));
        }
    });
    it('brickkällans brickor (utan valet) hamnar alla i ett steg', () => {
        const fc = byggBrickor([
            ev('förbi', 10),
            ev('vanlig', 17, { lat: 59.1 }),
            ev('pop', 17, { lat: 59.2, pop: true }),
            ev('https://www.ticketmaster.se/event/1', 17, { lat: 59.3 }),
            ev('stjärnan', 17, { lat: 59.4 }),
        ], { nowMs: NU, stjärnor: new Set(['stjärnan']) });
        expect(fc.features.map(f => f.properties.sort).sort()).toEqual([0, 1, 2, 2, 3]);
        for (const f of fc.features) expect(BRICK_SORT_STEG).toContain(f.properties.sort);
    });
    it('den valda har inget steg - den ritas i en egen källa', () => {
        expect(BRICK_SORT_STEG).not.toContain(brickSort({ vald: true, past: false, stjärna: false, framhävd: false }));
    });
    it('stegen står i ritordning, nerifrån, utan dubbletter', () => {
        expect([...BRICK_SORT_STEG]).toEqual([...new Set(BRICK_SORT_STEG)].sort((a, b) => a - b));
    });
});

describe('valdPlats (VADKUL#187: valet rör aldrig brickkällan)', () => {
    const plats = [ev('tidig', 17), ev('mitten', 18, { category: 'art' }), ev('sen', 19, { category: 'sports' }), ev('annan', 18, { lat: 59.4 })];
    it('inget valt eller okänt id → ingen vald bricka', () => {
        expect(valdPlats(plats, null, { nowMs: NU })).toBeNull();
        expect(valdPlats(plats, 'finns-inte', { nowMs: NU })).toBeNull();
    });
    it('valt event i en grupp: vald-brickan med eventet som representant, basId = platsens vanliga representant', () => {
        const v = valdPlats(plats, 'mitten', { nowMs: NU })!;
        // Den valdas siffra i dubbel upplösning (VADKUL#340).
        expect(v.bricka.properties).toMatchObject({ id: 'mitten', vald: true, sort: 4, ikon: 'bricka-art-vald', antal: 3, antalIkon: 'antal-3-2x' });
        expect(v.bricka.properties.ramar).toBeUndefined();
        expect(v.basId).toBe('tidig');
        expect(v.bricka.geometry.coordinates).toEqual([18.06, 59.33]);
    });
    it('basId är samma id som platsen har i brickkällan, och där bläddrar multibrickan vidare', () => {
        const källan = byggBrickor(plats, { nowMs: NU });
        const v = valdPlats(plats, 'sen', { nowMs: NU })!;
        const bas = källan.features.find(f => f.properties.id === v.basId)!;
        expect(bas.properties.vald).toBe(false);
        expect(bas.properties.ramar?.length).toBe(3);
        expect(källan.features.some(f => f.properties.vald)).toBe(false);
    });
    it('ensamt event: basId och den valda brickan har samma id', () => {
        const v = valdPlats(plats, 'annan', { nowMs: NU })!;
        expect(v.basId).toBe('annan');
        expect(v.bricka.properties).toMatchObject({ id: 'annan', ikon: 'bricka-music-vald', antal: 1, antalIkon: '' });
    });
    it('stjärnan och boosten följer med till den valda brickan', () => {
        const v = valdPlats([ev('x', 17)], 'x', { nowMs: NU, stjärnor: new Set(['x']) })!;
        expect(v.bricka.properties.ikon).toBe('bricka-music-stjarna-vald');
    });
    it('VADKUL#189: guldet och ⭐ sitter på PLATSEN, även när ett annat event där är valt (webbens isGoldStar)', () => {
        const slut = new Date(2026, 8, 30).getTime();
        const händer = [ev('tidig', 17, { category: 'art' }), ev('stjärnan', 19)];
        const stjärnmärkt = valdPlats(händer, 'tidig', { nowMs: NU, stjärnor: new Set(['stjärnan']) })!;
        expect(stjärnmärkt.bricka.properties).toMatchObject({ id: 'tidig', ikon: 'bricka-art-stjarna-vald', label: 'Konst' });
        expect(stjärnmärkt.basId).toBe('stjärnan');
        const boostad = valdPlats(händer, 'tidig', { nowMs: NU, boostar: new Map([['stjärnan', slut]]) })!;
        expect(boostad.bricka.properties.ikon).toBe('bricka-art-stjarna-vald');
    });
});

describe('kroppens flaggor är gruppens (webbens deriveGroupBrick)', () => {
    it('Ticketmaster och 🔥 någonstans bland de kommande ger platsens kropp, även när representanten är ett annat event', () => {
        const tm = byggBrickor([ev('tidig', 17), ev('https://www.ticketmaster.se/event/1', 19, { category: 'stage' })], { nowMs: NU });
        expect(tm.features[0].properties).toMatchObject({ id: 'tidig', ikon: 'bricka-music-guld', sort: 2 });
        const pop = byggBrickor([ev('tidig', 17), ev('het', 19, { pop: true })], { nowMs: NU });
        expect(pop.features[0].properties).toMatchObject({ id: 'tidig', ikon: 'bricka-music-pop', pop: true, sort: 2 });
    });
    it('passerade räknas inte: en förbrukad stjärna, boost, Ticketmaster eller 🔥 lyser inte', () => {
        const fc = byggBrickor(
            [ev('tidig', 17), ev('gammal', 10, { pop: true }), ev('https://www.ticketmaster.se/event/2', 9)],
            { nowMs: NU, stjärnor: new Set(['gammal']) },
        );
        expect(fc.features[0].properties).toMatchObject({ id: 'tidig', ikon: 'bricka-music', pop: false, sort: 1 });
    });
});

describe('kapaEtikett', () => {
    it('kapar efter 18 tecken utan att klyva emoji eller lämna blanksteg före …', () => {
        expect(kapaEtikett('Kort titel')).toBe('Kort titel');
        expect(kapaEtikett('Ölprovning på puben 🍺🍺')).toBe('Ölprovning på pube…');
        expect(kapaEtikett('Fest med 🎉🎉🎉🎉🎉🎉🎉🎉🎉🎉🎉 hela')).toBe('Fest med 🎉🎉🎉🎉🎉🎉🎉🎉🎉…');
        expect(kapaEtikett('Sjutton tecken ab  mer')).toBe('Sjutton tecken ab…');
    });
});

describe('+N räknar ner på den valda platsen (VADKUL#190, webbens visitedOrderRef)', () => {
    const plats = [ev('a', 17), ev('b', 18), ev('c', 19), ev('d', 20), ev('annan', 18, { lat: 59.4 })];
    const välj = (b: Bläddring, id: string | null) => bläddraTill(b, id ? plats.find(e => e.id === id)! : null);
    const följd = (...ids: (string | null)[]) => ids.reduce<Bläddring>(välj, INGEN_BLÄDDRING);

    it('ordningen följer valen på samma plats och börjar om på en ny plats', () => {
        expect(följd('a', 'b', 'c').ordning).toEqual(['a', 'b', 'c']);
        expect(följd('a', 'b', 'annan').ordning).toEqual(['annan']);
        expect(följd('a', 'b', 'annan', 'c').ordning).toEqual(['c']);
    });
    it('ett event man går tillbaka till står kvar på sin plats i ordningen', () => {
        expect(följd('a', 'b', 'c', 'b').ordning).toEqual(['a', 'b', 'c']);
    });
    it('inget valt tömmer ordningen', () => {
        expect(följd('a', 'b', null)).toEqual(INGEN_BLÄDDRING);
    });
    it('samma objekt tillbaka när inget ändrats (kartskärmen härleder den under renderingen)', () => {
        const b = följd('a', 'b');
        expect(bläddraTill(b, plats[1])).toBe(b);
        expect(bläddraTill(b, plats[0])).toBe(b);
        expect(bläddraTill(INGEN_BLÄDDRING, null)).toBe(INGEN_BLÄDDRING);
    });
    it('kvar = antal minus läget i ordningen, mellan 1 och antal (webbens remaining)', () => {
        const ordning = ['a', 'b', 'c', 'd'];
        expect(ordning.map(id => kvarAttBläddra(4, ordning, id))).toEqual([4, 3, 2, 1]);
        expect(kvarAttBläddra(4, ordning, 'okänd')).toBe(4);
        expect(kvarAttBläddra(4, [], 'a')).toBe(4);
        expect(kvarAttBläddra(2, ['x', 'y', 'z', 'a'], 'a')).toBe(1);
    });
    it('Nästa räknar ner, Bakåt räknar upp igen', () => {
        const ikon = (b: Bläddring, id: string) => valdPlats(plats, id, { nowMs: NU }, b.ordning)!.bricka.properties.antalIkon;
        const b = följd('a', 'b', 'c', 'd');
        // Den valdas siffror är 2x-bilderna (VADKUL#340).
        expect(['a', 'b', 'c', 'd'].map(id => ikon(b, id))).toEqual(['antal-4-2x', 'antal-3-2x', 'antal-2-2x', 'antal-1-2x']);
        expect(ikon(välj(b, 'b'), 'b')).toBe('antal-3-2x');
    });
    it('utan ordning visar den valda brickan totalen som förut, och ett ensamt event har ingen badge', () => {
        expect(valdPlats(plats, 'c', { nowMs: NU })!.bricka.properties.antalIkon).toBe('antal-4-2x');
        expect(valdPlats(plats, 'annan', { nowMs: NU }, ['annan'])!.bricka.properties.antalIkon).toBe('');
    });
    it('brickkällan påverkas inte av bläddringen (#187)', () => {
        const före = JSON.stringify(byggBrickor(plats, { nowMs: NU }));
        valdPlats(plats, 'd', { nowMs: NU }, ['a', 'b', 'c', 'd']);
        expect(JSON.stringify(byggBrickor(plats, { nowMs: NU }))).toBe(före);
    });
    it('kvarIkon: 1 visas, ensiffrigt kvar av en tvåsiffrig total får den breda pillen', () => {
        expect(kvarIkon(1, 4)).toBe('antal-1');
        expect(kvarIkon(3, 9)).toBe('antal-3');
        expect(kvarIkon(9, 12)).toBe('antal-9-bred');
        expect(kvarIkon(10, 12)).toBe('antal-10');
        expect(kvarIkon(100, 140)).toBe('antal-99plus');
        expect(kvarIkon(0, 4)).toBe('');
    });
});

describe('medDagensBästa (VADKUL#454: platserna beror inte på kartans ruta)', () => {
    const händelser = [
        ev('vanlig', 21),
        ev('bäst', 21, { lat: 59.4, price: '120 kr' }),
        ev('pop', 22, { lat: 59.5, pop: true }),
        ev('förbi', 9, { lat: 59.6 }),
    ];
    const perId = new Map(händelser.map(e => [e.id, e]));
    const bästa = new Set(['bäst', 'förbi']);

    it('ger samma brickor som när urvalet låg i byggBrickor', () => {
        const förut = byggBrickor(händelser, { nowMs: NU, öppna: bästa });
        const nu = medDagensBästa(byggBrickor(händelser, { nowMs: NU, öppna: BARA_POPULÄRA }), bästa, perId, NU);
        expect(nu).toEqual(förut);
        const b = nu.features.find(f => f.properties.id === 'bäst')!;
        expect(b.properties.harRad).toBe(true);
    });
    it('de populära är öppna redan utan urvalet', () => {
        const fc = byggBrickor(händelser, { nowMs: NU, öppna: BARA_POPULÄRA });
        expect(fc.features.find(f => f.properties.id === 'pop')!.properties.harRad).toBe(true);
        expect(fc.features.find(f => f.properties.id === 'bäst')!.properties.harRad).toBe(false);
    });
    it('samma samling tillbaka när ingen tänd bricka är bland de bästa', () => {
        const fc = byggBrickor([ev('vanlig', 21)], { nowMs: NU, öppna: BARA_POPULÄRA });
        expect(medDagensBästa(fc, bästa, perId, NU)).toBe(fc);
        expect(medDagensBästa(fc, false, perId, NU)).toBe(fc);
        expect(medDagensBästa(fc, BARA_POPULÄRA, perId, NU)).toBe(fc);
    });
    it('rör bara de berörda brickorna', () => {
        const fc = byggBrickor(händelser, { nowMs: NU, öppna: BARA_POPULÄRA });
        const nu = medDagensBästa(fc, bästa, perId, NU);
        expect(nu).not.toBe(fc);
        nu.features.forEach((f, i) => {
            if (f.properties.id === 'bäst') expect(f).not.toBe(fc.features[i]);
            else expect(f).toBe(fc.features[i]);
        });
    });
});
