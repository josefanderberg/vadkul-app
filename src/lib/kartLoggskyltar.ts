/**
 * Loggskyltarna på appens karta (josefanderberg/VADKUL#333, del av #232):
 * ställen, föreningar och företag som prenumererar på skylten, med sin logga,
 * och sedan #465 nivåerna (Gatan, Stadsdelen, Hela staden) och husskyltarna
 * "Vill du synas här?". SAMMA lista och SAMMA lager som webben: listan är
 * webbens /api/skyltar och lagren är kontraktets loggskyltLayers, ett steg
 * tidigare än webben som de andra skyltarna i appen (#251). Husskyltarna
 * följer webbens zoom (HUSSKYLT_APP_MIN_ZOOM).
 *
 * BILDEN: webben ritar skylten på en canvas i webbläsaren, och det kan appens
 * karta inte. Webben ritar den därför färdig på en egen adress (kontraktets
 * loggskyltBildHref, webbens api/skyltar/bild) i LOGGSKYLT_BILD_TATHET gånger
 * måtten, och kartans Images hämtar den därifrån. Lagret skalar ner lika
 * mycket, som de bakade platsskyltarna.
 *
 * Lagren och den vanliga skylten som döljs under en loggskylt läggs i stilen
 * (medLoggskyltar), eftersom appens MapLibre inte kan ändra filtret på ett
 * lager som kom med stilen. Utan loggskyltar kommer samma stil tillbaka.
 *
 * APPEN SÄLJER INTE SKYLTEN (#333): ingen köpknapp, inget pris och ingen
 * länk till köpet. Husskylten säger bara att platsen är ledig, och
 * husskyltarnas serie står utan pris (läsLoggskyltar).
 *
 * HYRDA HUS (josefanderberg/VADKUL#489): ett spelhus i stället för tavlan,
 * bara en annan bild från vadkul.se. Erbjudandena visas inte i appen.
 * EGEN BILD (josefanderberg/VADKUL#504, #507): bilden fritt utan tavla, också
 * den ritad färdig av webben (fri=1 i adressen).
 *
 * Ren, React-fri modul (testas i vitest utan nät).
 */
import {
    doljUnderLoggskyltar, lasLoggskyltar, LOGGSKYLT_BILD_TATHET, LOGGSKYLT_HIT, LOGGSKYLT_LAYER_IDS, LOGGSKYLT_MIN_ZOOM,
    LOGGSKYLT_SOURCE_ID, LOGGSKYLTAR_PATH, loggskyltBildHref, loggskyltBildId, loggskyltGeoJson, loggskyltLayers,
    POI_SIGN_CLOSE_LAYER_ID, POI_SIGN_LAYER_IDS, husskyltNamn, lasSkyltKopNiva, type Loggskylt,
} from '@vadkul/kontrakt';
import { SKYLT_TIDIGARE } from './kartSkyltar';
import type { StyleJson, StyleLayerJson } from './themeParkStyle';

const VADKUL = 'https://vadkul.se';
/** Listan med de aktiva loggskyltarna (webbens API, CDN-cachad i tio minuter). */
export const LOGGSKYLTAR_URL = VADKUL + LOGGSKYLTAR_PATH;
/** Gatans startzoom i appen: ett steg före webben (#251). De dyrare nivåerna följer med. */
export const LOGGSKYLT_APP_MIN_ZOOM = LOGGSKYLT_MIN_ZOOM - SKYLT_TIDIGARE;
/**
 * Husskyltarna följer webbens steg (Josef 22/12: "så man ser den första
 * skylten när kartan laddas på appen"): kartan öppnar på zoom 11, och ett steg
 * tidigare hade seriens andra skylt redan tagit över där.
 */
export const HUSSKYLT_APP_MIN_ZOOM = LOGGSKYLT_MIN_ZOOM;

/**
 * Listan ur webbens svar. Slocknade och trasiga skyltar faller bort.
 * Husskyltarnas serie (Josef 21/12) får appens text utan pris: Gatan frågar
 * bara "Din skylt här?" i stället för att visa 99 kr/mån.
 */
export function läsLoggskyltar(json: unknown, nuMs: number): Loggskylt[] {
    // Husens erbjudanden (VADKUL#488) stannar på webben: appen säljer inget.
    return lasLoggskyltar(json, nuMs)
        .map(({ varor: _, ...s }) => (s.hus ? { ...s, namn: husskyltNamn(lasSkyltKopNiva(s.niva), false) } : s));
}

/** Varje skylts bild till kartans Images: den färdiga bilden på vadkul.se. */
export function loggskyltBilder(skyltar: readonly Loggskylt[]): Record<string, string> {
    const ut: Record<string, string> = {};
    for (const s of skyltar) ut[loggskyltBildId(s.skyltId)] = VADKUL + loggskyltBildHref(s);
    return ut;
}

/**
 * Lägg loggskyltarna i stilen: källan, ett lager per nivå direkt efter
 * platsskyltarna (billigast först, så den dyraste vinner en krock, som på
 * webben), och den vanliga skylten på samma ställe döljs. Rör inte indata;
 * utan loggskyltar eller utan platsskyltar i stilen kommer samma stil tillbaka.
 */
export function medLoggskyltar<S extends StyleJson | string>(style: S, skyltar: readonly Loggskylt[]): S {
    if (typeof style === 'string' || skyltar.length === 0) return style;
    const stil = style as StyleJson;
    const lager = stil.layers ?? [];
    let sista = -1;
    lager.forEach((l, i) => { if ((POI_SIGN_LAYER_IDS as readonly string[]).includes(l.id)) sista = i; });
    // Reservstilen (ren Voyager vid nätfel) har inga skyltar och inga bilder.
    if (sista < 0) return style;
    const nära = lager.find(l => l.id === POI_SIGN_CLOSE_LAYER_ID);
    const font = (nära?.layout as Record<string, unknown> | undefined)?.['text-font'];
    const nya = loggskyltLayers({
        minZoom: LOGGSKYLT_APP_MIN_ZOOM,
        husMinZoom: HUSSKYLT_APP_MIN_ZOOM,
        iconScale: 1 / LOGGSKYLT_BILD_TATHET,
        ...(Array.isArray(font) ? { font: font as string[] } : {}),
    }) as unknown as StyleLayerJson[];
    const layers = lager.map(l => {
        if (l.id !== POI_SIGN_CLOSE_LAYER_ID || !('filter' in l)) return l;
        return { ...l, filter: doljUnderLoggskyltar(l.filter, skyltar) } as StyleLayerJson;
    });
    layers.splice(sista + 1, 0, ...nya);
    return {
        ...stil,
        sources: {
            ...((stil.sources as Record<string, unknown> | undefined) ?? {}),
            [LOGGSKYLT_SOURCE_ID]: { type: 'geojson', data: loggskyltGeoJson(skyltar) },
        },
        layers,
    } as unknown as S;
}

// ── Tryck på en loggskylt ────────────────────────────────────────────────────

/**
 * Lägsta zoomen där någon loggskylt syns, ur lagrens egna steg: trycket ska
 * gälla så fort skylten ritas. Gatans startzoom räcker inte, för Hela staden
 * och husskyltarnas serie tänds långt tidigare och kartan öppnar på zoom 11.
 */
export const LOGGSKYLT_TRYCK_MIN_ZOOM = Math.min(
    ...loggskyltLayers({ minZoom: LOGGSKYLT_APP_MIN_ZOOM, husMinZoom: HUSSKYLT_APP_MIN_ZOOM }).map(l => Number(l.minzoom ?? 0)),
);

/** Rutan kartan frågas om kring ett tryck (tavlan är större än en platta). */
export function loggskyltFrågeruta(x: number, y: number): [[number, number], [number, number]] {
    return [
        [x - LOGGSKYLT_HIT.halfWidth, y - LOGGSKYLT_HIT.below],
        [x + LOGGSKYLT_HIT.halfWidth, y + LOGGSKYLT_HIT.above],
    ];
}

/** En tryckt loggskylt till skyltrutan (components/SkyltRuta). */
export interface LoggskyltKandidat {
    loggskylt: Loggskylt;
    lngLat: [number, number];
}

/**
 * Rutans text för en loggskylt. Husskylten ("Vill du synas här?") berättar
 * bara att platsen är ledig: appen säljer inget, inget pris och ingen länk.
 */
export function loggskyltRutaText(s: Loggskylt): { märke: string; namn: string; rad: string | null } {
    if (s.hus) return { märke: 'Ledig plats', namn: s.namn, rad: 'Här kan en förening eller ett företag synas med sin logga.' };
    return { märke: 'Annons', namn: s.namn, rad: s.adress ?? null };
}

/** Loggskyltarna bakom kartans träffar, med skyltens egen position. */
export function loggskyltTräffar(features: readonly GeoJSON.Feature[], skyltar: readonly Loggskylt[]): Loggskylt[] {
    const ut: Loggskylt[] = [];
    for (const f of features) {
        // Bildnamnet först: det är text och bär hela nyckeln. Id:t är ett tal
        // över 2^46, och kartmotorn kan lämna det i en annan form ("7.03e13").
        const bild = f.properties?.bild;
        const id = f.id ?? f.properties?.id;
        const s = skyltar.find(x => loggskyltBildId(x.skyltId) === bild)
            ?? (id == null ? undefined : skyltar.find(x => Number(x.skyltId) === Number(id)));
        if (s && !ut.includes(s)) ut.push(s);
    }
    return ut;
}

export { LOGGSKYLT_HIT, LOGGSKYLT_LAYER_IDS };
