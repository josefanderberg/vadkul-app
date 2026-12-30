import { describe, expect, it } from 'vitest';
import {
    egenSkyltId, PROVHUS, LOGGSKYLT_LAYER_IDS, LOGGSKYLT_SOURCE_ID, loggskyltBildId, loggskyltLayers, POI_SIGN_CLOSE_LAYER_ID,
    POI_SIGN_LAYER_IDS, type Loggskylt,
} from '@vadkul/kontrakt';
import {
    LOGGSKYLT_APP_MIN_ZOOM, LOGGSKYLT_TRYCK_MIN_ZOOM, LOGGSKYLTAR_URL, läsLoggskyltar, loggskyltBilder, loggskyltTräffar, medLoggskyltar,
} from './kartLoggskyltar';
import { läggTillSkyltar, medSkyltVal } from './kartSkyltar';
import type { StyleJson, StyleLayerJson } from './themeParkStyle';

const FONT = ['Montserrat SemiBold', 'Open Sans Bold'];
function stilMedSkyltar(): StyleJson {
    const s: StyleJson = {
        version: 8,
        sources: { protomaps: { type: 'vector', tiles: ['https://example.invalid/{z}/{x}/{y}.mvt'] } },
        layers: [
            { id: 'background', type: 'background' },
            { id: 'place_town', type: 'symbol', source: 'protomaps', 'source-layer': 'places', layout: { 'text-font': FONT } },
            { id: 'poi_park', type: 'symbol', source: 'protomaps', 'source-layer': 'pois', layout: { 'text-font': FONT } },
        ],
    };
    läggTillSkyltar(s);
    return s;
}

const RESTAURANG = '17592186044539'; // typkod 1 (node) * 2^44 + 123
const restaurang: Loggskylt = { skyltId: RESTAURANG, typ: 'restaurang', namn: 'Krogen', lat: 56.88, lng: 14.8, till: null, niva: 'gatan' };
const hus: Loggskylt = { skyltId: egenSkyltId(28) as string, typ: 'verksamhet', namn: 'Vill du synas på kartan?', lat: 56.878, lng: 14.8059, till: null, niva: 'staden', hus: true };

describe('loggskyltarna i appen (VADKUL#333)', () => {
    it('listan är webbens, ett steg tidigare än webben', () => {
        expect(LOGGSKYLTAR_URL).toBe('https://vadkul.se/api/skyltar');
        expect(LOGGSKYLT_APP_MIN_ZOOM).toBe(13);
    });

    it('läser webbens svar och släpper slocknade skyltar', () => {
        const nu = Date.UTC(2026, 11, 21);
        const json = { skyltar: [{ ...restaurang }, { ...hus, skyltId: egenSkyltId(29), till: nu - 1 }] };
        expect(läsLoggskyltar(json, nu).map(s => s.skyltId)).toEqual([RESTAURANG]);
        expect(läsLoggskyltar(null, nu)).toEqual([]);
    });

    it('husskyltarna står utan pris i appen', () => {
        const nu = Date.UTC(2026, 11, 21);
        const gatan = { ...hus, skyltId: egenSkyltId(30), niva: 'gatan', namn: 'Din skylt här 99 kr/mån' };
        const lista = läsLoggskyltar({ skyltar: [gatan, hus] }, nu);
        expect(lista.map(s => s.namn)).toEqual(['Din skylt här?', 'Vill du synas på kartan?']);
        expect(Object.values(loggskyltBilder(lista)).some(u => decodeURIComponent(u).includes('kr'))).toBe(false);
    });

    it('varje skylt får den färdiga bilden från vadkul.se', () => {
        const bilder = loggskyltBilder([restaurang, hus]);
        expect(Object.keys(bilder)).toEqual([loggskyltBildId(RESTAURANG), loggskyltBildId(hus.skyltId)]);
        expect(bilder[loggskyltBildId(hus.skyltId)]).toMatch(/^https:\/\/vadkul\.se\/api\/skyltar\/bild\?typ=verksamhet&namn=Vill/);
        expect(bilder[loggskyltBildId(hus.skyltId)]).toContain('hus=1');
    });

    it('utan skyltar, eller i reservstilen, kommer samma stil tillbaka', () => {
        const s = stilMedSkyltar();
        expect(medLoggskyltar(s, [])).toBe(s);
        expect(medLoggskyltar('https://reserv', [restaurang])).toBe('https://reserv');
        const utanSkyltar: StyleJson = { version: 8, layers: [{ id: 'background', type: 'background' }] };
        expect(medLoggskyltar(utanSkyltar, [restaurang])).toBe(utanSkyltar);
    });

    it('lägger källan och nivåernas lager direkt efter platsskyltarna, utan att röra indata', () => {
        const s = stilMedSkyltar();
        const före = JSON.stringify(s);
        const ny = medLoggskyltar(s, [restaurang, hus]);
        expect(JSON.stringify(s)).toBe(före);
        const ids = ny.layers!.map(l => l.id);
        const sista = Math.max(...(POI_SIGN_LAYER_IDS as readonly string[]).map(id => ids.indexOf(id)));
        expect(ids.slice(sista + 1, sista + 1 + LOGGSKYLT_LAYER_IDS.length)).toEqual([...LOGGSKYLT_LAYER_IDS]);
        expect(LOGGSKYLT_LAYER_IDS).toHaveLength(7);
        const källa = (ny.sources as Record<string, { data: { features: unknown[] } }>)[LOGGSKYLT_SOURCE_ID];
        expect(källa.data.features).toHaveLength(2);
        // Samma lager som webben, men ett steg tidigare och nedskalat för 3x-bilden.
        const gatan = ny.layers!.find(l => l.id === 'vadkul-poi-signs-logga') as StyleLayerJson;
        expect(gatan.minzoom).toBe(13);
        expect(loggskyltLayers()[0].minzoom).toBe(14);
        expect(JSON.stringify(gatan.layout?.['icon-size'])).toContain(String(1 / 3));
        expect(gatan.layout?.['text-font']).toEqual(FONT);
    });

    it('vid startzoomen 11 syns bara seriens första husskylt (Josef 22/12)', () => {
        const ny = medLoggskyltar(stilMedSkyltar(), [restaurang, hus]);
        const synliga = ny.layers!
            .filter(l => l.id.endsWith('-hus') && Number(l.minzoom ?? 0) <= 11 && 11 < Number(l.maxzoom ?? 24))
            .map(l => JSON.stringify(l.filter));
        expect(synliga).toHaveLength(1);
        expect(synliga[0]).toContain('"staden"');
    });

    it('ett hyrt hus hämtar spelhusets bild för sin färg (VADKUL#489)', () => {
        expect(Object.values(loggskyltBilder([PROVHUS]))[0]).toContain(`spelhus=${PROVHUS.hyrtHus!.farg}`);
    });

    it('en egen bild hämtas fri, utan tavla (VADKUL#507)', () => {
        const [s] = läsLoggskyltar({ skyltar: [{ ...restaurang, logga: '/skyltloggor/prov-mugg.png', loggaFri: true }] }, 0);
        expect(s.loggaFri).toBe(true);
        expect(Object.values(loggskyltBilder([s]))[0]).toMatch(/^https:\/\/vadkul\.se\/.*[?&]fri=1/);
    });

    it('appen läser huset men aldrig varorna, som bär pris', () => {
        const [s] = läsLoggskyltar({ skyltar: [PROVHUS] }, 0);
        expect(s.hyrtHus).toEqual(PROVHUS.hyrtHus);
        expect(JSON.stringify(s)).not.toContain('prisKr');
    });

    it('den vanliga skylten på samma ställe döljs', () => {
        const ny = medLoggskyltar(stilMedSkyltar(), [restaurang]);
        const nära = ny.layers!.find(l => l.id === POI_SIGN_CLOSE_LAYER_ID) as StyleLayerJson;
        expect(JSON.stringify(nära.filter)).toContain(String(Number(RESTAURANG)));
    });

    it('kartvalet gäller loggskyltarna också', () => {
        const ny = medLoggskyltar(stilMedSkyltar(), [restaurang]);
        const med = medSkyltVal(ny, ['restaurang']);
        const gatan = (s: StyleJson) => s.layers!.find(l => l.id === 'vadkul-poi-signs-logga') as StyleLayerJson;
        expect(JSON.stringify(gatan(med).filter)).not.toBe(JSON.stringify(gatan(ny).filter));
    });

    it('trycket gäller från den zoom där första skylten syns, även på startzoomen 11', () => {
        const lager = medLoggskyltar(stilMedSkyltar(), [restaurang, hus]).layers!.filter(l => LOGGSKYLT_LAYER_IDS.includes(l.id));
        expect(LOGGSKYLT_TRYCK_MIN_ZOOM).toBe(Math.min(...lager.map(l => Number((l as { minzoom?: number }).minzoom))));
        expect(LOGGSKYLT_TRYCK_MIN_ZOOM).toBeLessThanOrEqual(11);
    });

    it('skylten hittas även när kartmotorn lämnar id:t i en annan form', () => {
        const träff = (id: string | undefined, properties: Record<string, unknown>) =>
            ({ type: 'Feature', id, geometry: { type: 'Point', coordinates: [0, 0] }, properties }) as GeoJSON.Feature;
        expect(loggskyltTräffar([träff(Number(hus.skyltId).toExponential(), {})], [restaurang, hus])).toEqual([hus]);
        expect(loggskyltTräffar([träff(undefined, { bild: loggskyltBildId(hus.skyltId) })], [restaurang, hus])).toEqual([hus]);
        expect(loggskyltTräffar([träff(undefined, {})], [restaurang, hus])).toEqual([]);
    });

    it('ett tryck hittar skylten bakom träffen, en gång', () => {
        const f = (id: unknown): GeoJSON.Feature => ({ type: 'Feature', id: id as number, geometry: { type: 'Point', coordinates: [0, 0] }, properties: {} });
        expect(loggskyltTräffar([f(Number(RESTAURANG)), f(Number(RESTAURANG)), f(1)], [restaurang, hus])).toEqual([restaurang]);
    });
});
