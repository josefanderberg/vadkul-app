import { BUILDING_3D_LAYER_ID, BUILDING_3D_MIN_ZOOM, TILT_FULL_ZOOM, TILT_MAX_DEG, TILT_START_ZOOM } from '@vadkul/kontrakt';
import { describe, expect, it } from 'vitest';
import { läggTillHus3d, lutningsSteg, stoppMedLutning } from './kartLutning';
import { transformThemeParkStyle, type StyleJson } from './themeParkStyle';

// josefanderberg/VADKUL#296, Josef 27/11: "när man zoomar in så ska kartan
// vinklas och visas i 3d när man kommer nära, med en mjuk övergång, precis
// som på webben".
describe('lutningsSteg', () => {
    it('plan karta under kurvans start behöver inget steg', () => {
        expect(lutningsSteg(11, 0)).toBeNull();
        expect(lutningsSteg(TILT_START_ZOOM, 0)).toBeNull();
    });
    it('ger kurvans lutning när kartan ligger efter', () => {
        expect(lutningsSteg(13.25, 0)).toBe(25);
        expect(lutningsSteg(TILT_FULL_ZOOM, 30)).toBe(TILT_MAX_DEG);
        expect(lutningsSteg(16, 30)).toBe(TILT_MAX_DEG);
    });
    it('lägger kartan plan igen när man zoomat ut', () => {
        expect(lutningsSteg(11, 40)).toBe(0);
    });
    it('rättar inte avvikelser under tröskeln, så kameran inte jagar sig själv', () => {
        expect(lutningsSteg(13.25, 25.3)).toBeNull();
        expect(lutningsSteg(13.25, 24.4)).toBe(25);
        expect(lutningsSteg(16, 49.8)).toBeNull();
    });
    it('trasiga värden ger inget steg respektive plan utgångspunkt', () => {
        expect(lutningsSteg(NaN, 10)).toBeNull();
        expect(lutningsSteg(13.25, NaN)).toBe(25);
    });
});

describe('stoppMedLutning', () => {
    it('Android får zoomen och kurvans lutning rakt av', () => {
        expect(stoppMedLutning(14, 0, 'android')).toEqual({ zoom: 14, pitch: 40 });
        expect(stoppMedLutning(11, 50, 'android')).toEqual({ zoom: 11, pitch: 0 });
    });
    // iOS räknar zoomen till en höjd med lutningen kartan har NU och sätter
    // den nya lutningen efteråt: resultatet blir skickad zoom + log2(cos(ny) /
    // cos(nu)). Den skickade zoomen ska ta ut precis det.
    const iosLandar = (skickad: { zoom: number; pitch: number }, pitchNu: number) =>
        skickad.zoom + Math.log2(Math.cos((skickad.pitch * Math.PI) / 180) / Math.cos((pitchNu * Math.PI) / 180));
    it('iOS landar på den begärda zoomen, uppåt och nedåt i lutning', () => {
        expect(iosLandar(stoppMedLutning(14, 0, 'ios'), 0)).toBeCloseTo(14, 9);
        expect(iosLandar(stoppMedLutning(11, 50, 'ios'), 50)).toBeCloseTo(11, 9);
        expect(iosLandar(stoppMedLutning(13, 35, 'ios'), 35)).toBeCloseTo(13, 9);
    });
    it('iOS: högre skickad zoom när kartan ska luta sig mer, lägre när den ska plana ut', () => {
        expect(stoppMedLutning(14, 0, 'ios').zoom).toBeGreaterThan(14);
        expect(stoppMedLutning(11, 50, 'ios').zoom).toBeLessThan(11);
        expect(stoppMedLutning(11, 0, 'ios')).toEqual({ zoom: 11, pitch: 0 });
    });
});

describe('3D-husen i stilen', () => {
    const voyagerLik = (): StyleJson => ({
        version: 8,
        sources: { protomaps: { type: 'vector' } },
        layers: [
            { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
            { id: 'building', type: 'fill', source: 'protomaps', 'source-layer': 'buildings', paint: { 'fill-color': '#ccc' } },
            { id: 'pois', type: 'symbol', source: 'protomaps', 'source-layer': 'pois' },
            { id: 'place_city', type: 'symbol', source: 'protomaps', 'source-layer': 'places' },
        ],
    } as StyleJson);

    it('läggs före första symbol-lagret, så skyltar och ortsnamn ritas ovanpå', () => {
        const s = voyagerLik();
        expect(läggTillHus3d(s)).toBe(true);
        const ids = s.layers!.map(l => l.id);
        expect(ids.indexOf(BUILDING_3D_LAYER_ID)).toBe(ids.indexOf('pois') - 1);
        const hus = s.layers!.find(l => l.id === BUILDING_3D_LAYER_ID)!;
        expect(hus).toMatchObject({ type: 'fill-extrusion', source: 'protomaps', minzoom: BUILDING_3D_MIN_ZOOM });
    });
    it('bara kartan som ber om husen får dem, och den hämtade stilen rörs inte', () => {
        const original = voyagerLik();
        const med = transformThemeParkStyle(original, { skyltar: true, hus3d: true });
        const utan = transformThemeParkStyle(original);
        expect(med.layers!.some(l => l.id === BUILDING_3D_LAYER_ID)).toBe(true);
        expect(utan.layers!.some(l => l.id === BUILDING_3D_LAYER_ID)).toBe(false);
        expect(original.layers!.some(l => l.id === BUILDING_3D_LAYER_ID)).toBe(false);
        // Husen ligger under skyltlagren.
        const ids = med.layers!.map(l => l.id);
        expect(ids.indexOf(BUILDING_3D_LAYER_ID)).toBeLessThan(ids.indexOf('vadkul-poi-signs'));
    });
});
