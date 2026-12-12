import { describe, expect, it } from 'vitest';
import {
    byggPrickar,
    INGEN_BRICKA,
    KARTANS_RAM,
    KROM_RAM,
    medSida,
    prickFilter,
    prickNyckel,
    URVAL_KANDIDATER,
    URVAL_MIN,
    urvalsTak,
    väljBrickor,
    väljHål,
    levandePerId,
    väljTända,
    type UrvalsPunkt,
} from './kartUrval';
import type { BrickProps } from './kartlager';

const MITT = { lat: 59.33, lng: 18.07 };

/** n punkter på en rad österut från mitten, 0,01° isär (närmast först). */
function rad(n: number, pop: (i: number) => boolean = () => false): UrvalsPunkt[] {
    return Array.from({ length: n }, (_, i) => ({
        id: `p${i}`,
        lat: MITT.lat,
        lng: MITT.lng + (i + 1) * 0.01,
        pop: pop(i),
    }));
}

function plats(id: string, lng: number, extra: Partial<BrickProps> = {}): GeoJSON.Feature<GeoJSON.Point, BrickProps> {
    return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, MITT.lat] },
        properties: {
            id, ikon: 'x', emojiBild: '', valdEmojiBild: '', label: 'Musik', titel: id, antal: 1, antalIkon: '',
            past: false, vald: false, sort: 1, etikettPrio: 0,
            fast: false, pop: false, färg: '#ec4899',
            chip: 'chip:none', chipText: '', gratisChip: 'chip:none', rad: '', radGul: false, harRad: false,
            ...extra,
        },
    };
}
const samling = (fs: GeoJSON.Feature<GeoJSON.Point, BrickProps>[]) => ({ type: 'FeatureCollection' as const, features: fs });

describe('urvalsTak (webbens revealAllowance)', () => {
    it('stadszoom och utzoomat: bara minimum', () => {
        expect(urvalsTak(10.5)).toBe(URVAL_MIN);
        expect(urvalsTak(5)).toBe(URVAL_MIN);
    });
    it('från titelzoomen: alla kandidater', () => {
        expect(urvalsTak(13)).toBe(URVAL_KANDIDATER);
        expect(urvalsTak(16)).toBe(URVAL_KANDIDATER);
    });
    it('linjärt däremellan', () => {
        expect(urvalsTak(11.75)).toBe(31);
    });
});

describe('väljTända', () => {
    it('inzoomat: de 50 närmast mitten, aldrig de längre bort', () => {
        const t = väljTända(rad(80), MITT, 14);
        expect(t.size).toBe(50);
        expect(t.has('p0')).toBe(true);
        expect(t.has('p49')).toBe(true);
        expect(t.has('p50')).toBe(false);
    });

    it('urvalet följer mitten (Josef 19/10: "flytta sig på kartan så blir det andra 50")', () => {
        const ny = { lat: MITT.lat, lng: MITT.lng + 0.8 };
        const t = väljTända(rad(80), ny, 14);
        expect(t.has('p0')).toBe(false);
        expect(t.has('p79')).toBe(true);
    });

    it('utzoomat tänds färre, populära först bland de 50 närmaste', () => {
        // Var tionde är populär - p9, p19, … p79. Bara de inom 50 räknas.
        const t = väljTända(rad(80, i => i % 10 === 9), MITT, 10);
        expect(t.size).toBe(URVAL_MIN);
        for (const id of ['p9', 'p19', 'p29', 'p39', 'p49']) expect(t.has(id)).toBe(true);
        expect(t.has('p59')).toBe(false);
        // Resten av platserna fylls närmast först.
        expect(t.has('p0')).toBe(true);
    });

    it('färre punkter än taket: alla tänds', () => {
        expect(väljTända(rad(3), MITT, 14).size).toBe(3);
    });
});

describe('väljTända utzoomat med känd vy (webbens #200, VADKUL#261)', () => {
    const VY = { width: 390, height: 844 };
    const ZOOM = 9;
    /** En punkt dx/dy pt från mitten vid ZOOM (öster/söder positivt). */
    function vid(id: string, dx: number, dy: number, pop = false): UrvalsPunkt {
        return vidZoom(id, dx, dy, ZOOM, pop);
    }
    function vidZoom(id: string, dx: number, dy: number, zoom: number, pop = false): UrvalsPunkt {
        const world = 512 * 2 ** zoom;
        const s = Math.sin((MITT.lat * Math.PI) / 180);
        const y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) + dy / world;
        const lat = ((2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) * 180) / Math.PI;
        return { id, lat, lng: MITT.lng + (dx / world) * 360, pop };
    }

    it('samma urval som webben: kontraktets pickSpreadRevealKeys', () => {
        const punkter = [
            ...Array.from({ length: 40 }, (_, i) => vid(`klunga${i}`, 10 + (i % 6) * 4, 10 + Math.floor(i / 6) * 4, i < 4)),
            vid('norr-pop', 0, -230, true),
            vid('söder-pop', 20, 250, true),
            vid('väster', -140, 40),
            vid('öster', 140, -40),
        ];
        const t = väljTända(punkter, MITT, ZOOM, VY);
        expect(t.size).toBe(URVAL_MIN);
        // Inte bara klungan mitt i bild: de populära i bildens kanter och de
        // ensamma vid sidorna kommer med.
        for (const id of ['norr-pop', 'söder-pop', 'väster', 'öster']) expect(t.has(id), id).toBe(true);
        const ur = [...t].filter(id => id.startsWith('klunga')).length;
        expect(ur).toBeLessThan(URVAL_MIN);
    });

    it('på den lutande kartan tänds brickor högt upp som den platta ramen kastade bort (VADKUL#416)', () => {
        // 400 pt norr om mitten vid zoom 14: utanför den platta ramen (422 - ram), innanför med 50° lutning.
        const p = vidZoom('högt', 0, -440, 14);
        expect(väljTända([p], MITT, 14, VY).has('högt')).toBe(false);
        expect(väljTända([p], MITT, 14, VY, undefined, undefined, 50).has('högt')).toBe(true);
    });

    it('event utanför vyn tänds aldrig', () => {
        const t = väljTända([vid('inne', 0, 0), vid('ute', 0, 900)], MITT, ZOOM, VY);
        expect([...t]).toEqual(['inne']);
    });

    it('från zoom 12 gäller urvalet kring mitten igen, även med vy', () => {
        // 80 punkter tätt kring mitten (alla innanför ramen) vid zoom 14.
        const z = 14;
        const tätt = Array.from({ length: 80 }, (_, i) => vidZoom(`t${i}`, (i % 10) * 6 - 27, Math.floor(i / 10) * 6 - 21, z));
        const t = väljTända(tätt, MITT, z, VY);
        expect(t.size).toBe(50);
        expect(t.has('t44')).toBe(true);
    });

    it('kantramen (#262): inga brickor nära kanterna eller under kromet, varken utzoomat eller kring mitten', () => {
        for (const z of [ZOOM, 14]) {
            const halfW = VY.width / 2;
            const halfH = VY.height / 2;
            const punkter = [
                vidZoom('mitten', 0, 0, z),
                vidZoom('vänsterkant', -halfW + 15, 0, z),
                vidZoom('högerkant', halfW - 15, 0, z),
                vidZoom('under-toppraden', 0, -halfH + KROM_RAM.top + 10, z),
                vidZoom('över-dagväljaren', 0, halfH - KROM_RAM.bottom - 5, z),
                vidZoom('innanför', 0, -halfH + KARTANS_RAM.top + 5, z),
            ];
            const t = väljTända(punkter, MITT, z, VY);
            expect([...t].sort(), `zoom ${z}`).toEqual(['innanför', 'mitten']);
        }
    });

    it('utan vy (kartan har inte mätts än): urvalet kring mitten', () => {
        expect(väljTända(rad(80, i => i % 10 === 9), MITT, 10)).toEqual(väljTända(rad(80, i => i % 10 === 9), MITT, 10, null));
    });
});

const ids = (fc: { features: { properties: { id: string } }[] }) => fc.features.map(f => f.properties.id);

describe('väljBrickor', () => {
    it('bara urvalet kring mitten blir brickor', () => {
        const fs = Array.from({ length: 60 }, (_, i) => plats(`e${i}`, MITT.lng + (i + 1) * 0.01));
        const b = väljBrickor(samling(fs), MITT, 14);
        expect(b.features).toHaveLength(50);
        expect(ids(b)).not.toContain('e50');
    });

    it('fasta platser är brickor även långt bort, utan att ta plats från urvalet', () => {
        const fs = [
            ...Array.from({ length: 60 }, (_, i) => plats(`e${i}`, MITT.lng + (i + 1) * 0.01)),
            plats('guld', MITT.lng + 5, { fast: true }),
        ];
        const b = väljBrickor(samling(fs), MITT, 14);
        expect(ids(b)).toContain('guld');
        expect(b.features).toHaveLength(51);
    });

    it('passerade är aldrig brickor, utom den valda', () => {
        const fs = [
            plats('förbi', MITT.lng + 0.01, { past: true }),
            plats('fastMenFörbi', MITT.lng + 0.02, { past: true, fast: true }),
            plats('valdFörbi', MITT.lng + 0.03, { past: true, vald: true }),
        ];
        expect(ids(väljBrickor(samling(fs), MITT, 14))).toEqual(['valdFörbi']);
    });

    it('innan kartan rapporterat sin vy: bara de fasta', () => {
        const fs = [plats('a', MITT.lng + 0.01), plats('fast', MITT.lng + 0.02, { fast: true })];
        expect(ids(väljBrickor(samling(fs), null, 14))).toEqual(['fast']);
    });
});

describe('byggPrickar + prickFilter', () => {
    it('en prick per plats, med kategorins färg och platsens id', () => {
        const p = byggPrickar(samling([plats('a', MITT.lng), plats('b', MITT.lng + 1, { past: true, antal: 3 })]));
        expect(p.features.map(f => f.properties)).toEqual([
            { id: 'a', farg: '#ec4899', past: false, antal: 1 },
            { id: 'b', farg: '#ec4899', past: true, antal: 3 },
        ]);
    });

    it('filtret gömmer prickarna under brickorna (match, unika etiketter)', () => {
        expect(prickFilter(['a', 'b', 'a'])).toEqual(['match', ['get', 'id'], ['a', 'b'], false, true]);
    });

    it('inga brickor: fortfarande ett giltigt filter som visar allt', () => {
        expect(prickFilter([])).toEqual(['match', ['get', 'id'], [INGEN_BRICKA], false, true]);
    });
});

describe('prickNyckel', () => {
    it('samma synliga innehåll = samma nyckel, även om objekten byggts om', () => {
        const a = samling([plats('a', MITT.lng, { sort: 1 })]);
        const b = samling([plats('a', MITT.lng, { sort: 2, vald: true })]);
        expect(prickNyckel(a)).toBe(prickNyckel(b));
    });

    it('"har varit" och antal ändrar nyckeln', () => {
        const bas = prickNyckel(samling([plats('a', MITT.lng)]));
        expect(prickNyckel(samling([plats('a', MITT.lng, { past: true })]))).not.toBe(bas);
        expect(prickNyckel(samling([plats('a', MITT.lng, { antal: 2 })]))).not.toBe(bas);
    });
});

describe('molnhålet', () => {
    // Zoom 8: världen är 512·256 pt bred, så 0,01° österut är ~3,6 pt.
    const ZOOM = 8;
    const TRYCK = { lat: MITT.lat, lng: MITT.lng };

    it('utan tryck tänds ingenting', () => {
        expect(väljHål(samling([plats('a', MITT.lng)]), null, ZOOM).features).toHaveLength(0);
    });

    it('tänder de tio närmaste trycket, närmast först och oavsett popularitet (VADKUL#315)', () => {
        // Elva platser i blandad ordning, den elfte (längst bort) populär.
        const fc = samling([
            plats('p11', MITT.lng + 0.011, { pop: true }),
            ...[3, 1, 10, 2, 7, 5, 9, 4, 6, 8].map(n => plats(`p${n}`, MITT.lng + n * 0.001)),
        ]);
        expect(väljHål(fc, TRYCK, ZOOM).features.map(f => f.properties.id))
            .toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10']);
    });

    it('ett tryck i havet tänder aldrig de närmaste långt bort', () => {
        // 1° österut är ~364 pt vid zoom 8 - långt utanför hålets 110 pt.
        expect(väljHål(samling([plats('långt', MITT.lng + 1)]), TRYCK, ZOOM).features).toHaveLength(0);
    });

    it('levandePerId slår upp platser utom de passerade (VADKUL#315)', () => {
        const m = levandePerId(samling([plats('a', MITT.lng), plats('varit', MITT.lng, { past: true })]));
        expect([...m.keys()]).toEqual(['a']);
        expect(m.get('a')?.properties.id).toBe('a');
    });

    it('passerade platser tänds inte', () => {
        const fc = samling([plats('varit', MITT.lng + 0.01, { past: true }), plats('kommer', MITT.lng + 0.02)]);
        expect(väljHål(fc, TRYCK, ZOOM).features.map(f => f.properties.id)).toEqual(['kommer']);
    });

    it('det som redan är bricka tar sin plats bland de tio men ritas inte igen', () => {
        const fc = samling(Array.from({ length: 11 }, (_, i) => plats(`e${i}`, MITT.lng + (i + 1) * 0.001)));
        expect(väljHål(fc, TRYCK, ZOOM, new Set(['e0'])).features.map(f => f.properties.id))
            .toEqual(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9']);
    });

    it('hålet är samma mått i pt på alla zoomar: inzoomat ryms färre grader', () => {
        const fc = samling([plats('nära', MITT.lng + 0.01), plats('bit', MITT.lng + 0.2)]);
        expect(väljHål(fc, TRYCK, 8).features).toHaveLength(2);
        expect(väljHål(fc, TRYCK, 12).features.map(f => f.properties.id)).toEqual(['nära']);
    });
});

describe('medSida (#262: titlarna växer mot mitten)', () => {
    const VY = { width: 390, height: 844 };
    const Z = 14;
    // 0,001° österut ≈ 23 pt vid zoom 14. Sedan VADKUL#270 (kontraktets
    // TITLE_SIDE_EDGE_PX, hit med synken i #295) räknas bara en remsa på
    // 90 pt längs kanten som vänster/höger - 0,006° ≈ 138 pt från mitten
    // ligger 57 pt från kanten på en 390 pt bred skärm.
    const fc = samling([
        plats('mitt', MITT.lng),
        plats('vänster', MITT.lng - 0.006),
        plats('höger', MITT.lng + 0.006),
    ]);

    it('brickor i remsan längs bildens vänster- och högerkant får sin sida, mitten 0', () => {
        const sidor = Object.fromEntries(medSida(fc, MITT, Z, VY).features.map(f => [f.properties.id, f.properties.side]));
        expect(sidor).toEqual({ mitt: 0, vänster: 1, höger: 2 });
    });

    it('en bricka en bit in från kanten tar den vanliga ordningen (#270)', () => {
        // 0,004° ≈ 92 pt från mitten = 103 pt från kanten, utanför remsan.
        const inne = samling([plats('halvvägs', MITT.lng + 0.004)]);
        expect(medSida(inne, MITT, Z, VY).features[0].properties.side).toBe(0);
    });

    it('utan mitt eller vy rörs brickorna inte (lagren tar den vanliga ordningen)', () => {
        expect(medSida(fc, null, Z, VY)).toBe(fc);
        expect(medSida(fc, MITT, Z, null)).toBe(fc);
    });

    it('väljBrickor sätter sidan när vyn är känd', () => {
        const b = väljBrickor(fc, MITT, Z, VY);
        expect(b.features.find(f => f.properties.id === 'höger')?.properties.side).toBe(2);
        expect(väljBrickor(fc, MITT, Z).features.every(f => f.properties.side === undefined)).toBe(true);
    });
});
