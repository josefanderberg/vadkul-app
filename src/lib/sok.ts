/**
 * Eventsöket i appen. SJÄLVA SÖKET bor sedan 21/10 i @vadkul/kontrakt
 * (huvudrepots packages/kontrakt/src/search.ts + cityPoints.ts, hit via
 * `npm run kontrakt:sync`) - webben kör exakt samma kod (Josef 21/10: "nu är
 * de ju inte synkade riktigt webb och app"). Förut var det här en handport
 * av webbens utils/eventSearch som hade glidit isär.
 *
 * Kontraktets två lägen (se search.ts):
 *  - FILTERLISTA (inget fritt sökord - bara chips, kategoriord och/eller en
 *    ort): dag för dag från kartans dag, närmast först (`närmastPerDag`).
 *    Kategoriorden ersätter chipsen och 🔥 för sökningen.
 *  - FRITT SÖK: rankat (`sokEvent`) - NÄROMRÅDET (25 km) först oavsett
 *    nivå, resten i avståndsband om 25 km, och inom bandet titel →
 *    plats/arrangör → kategori (VADKUL#433, ägarbeslut 9/12, ersätter 21/10:s
 *    "närområdet först inom varje nivå"). Avdelaren "Längre bort" står där
 *    närområdet tar slut (`längreBortStart`, #435). Orten i texten tolkas med
 *    kontraktets 291 orter.
 *  - BÅDA håller sig till OMRÅDET man är i eller tittar på (VADKUL#447,
 *    ägarbeslut 11/12): 25 km runt ens position eller kartans mitt plus
 *    kartans ruta (`?ruta=` från kartan). Resten av länet visas bara när
 *    området inte har något (`områdetPerDag`, kontraktets searchEvents).
 *
 * Här bor bara det appspecifika: stadsraden (`searchCities`/`findCity` ger
 * kontraktets CITIES-städer, som regionvalet kan landa i) och
 * dagsektionerna (lib/dagar).
 */
import {
    CITIES,
    SAME_DISTANCE_KM,
    farSearchStart,
    limitToSearchArea,
    nearestOrigin,
    normalizeSearchQuery,
    searchEvents,
    splitCityFromQuery,
    sortNearestFirst,
    type AppFeedEvent,
    type City,
    type LatLng,
    type SearchBounds,
} from '@vadkul/kontrakt';
import { dagSektioner, type DagSektion } from './dagar';
import { dagOffset } from './vy';

export {
    CATEGORY_SEARCH_WORDS,
    CITY_SEARCH_RADIUS_KM,
    SEARCH_TIER,
    categoryForWord,
    eventSearchTier,
    highlightSegments,
    isFilterQuery,
    normalizeSearchQuery,
    parseCategoryQuery,
    splitCityFromQuery,
    withinCitySearch,
    type HighlightSegment,
} from '@vadkul/kontrakt';

/** Söknyckel för ortnamn: å/ä → a, ö → o, diakriter bort (kontraktets
 *  cityPoints searchKey). */
export const ortNyckel = (s: string) =>
    s.toLowerCase()
        .replace(/[åä]/g, 'a')
        .replace(/ö/g, 'o')
        .replace(/[éè]/g, 'e')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');

const ORT_INDEX = CITIES.map((city, order) => ({ city, order, key: ortNyckel(city.name) }));

/** Stadslistans stad med exakt det namnet - "kar" ger null, aldrig
 *  Karlstad. Sökets ort ("jazz i alvesta") kan vara en av kontraktets 291
 *  orter som inte är en stad; då null. */
export function findCity(name: string): City | null {
    const key = ortNyckel(name);
    if (!key) return null;
    return ORT_INDEX.find(o => o.key === key)?.city ?? null;
}

/** Stadsraden: städer som matchar söktexten - exakt → börjar på →
 *  innehåller, sen listans ordning (största först). Minst två tecken. */
export function searchCities(query: string, limit = 4): City[] {
    const q = ortNyckel(query);
    if (q.length < 2) return [];
    const hits: { city: City; rank: number; order: number }[] = [];
    for (const o of ORT_INDEX) {
        const rank = o.key === q ? 0 : o.key.startsWith(q) ? 1 : o.key.includes(q) ? 2 : -1;
        if (rank >= 0) hits.push({ city: o.city, rank, order: o.order });
    }
    hits.sort((a, b) => a.rank - b.rank || a.order - b.order);
    return hits.slice(0, limit).map(h => h.city);
}

/**
 * Kartans ruta [väst, syd, öst, nord] som `?ruta=`-param till sökskärmen
 * (VADKUL#447). Fyra decimaler = ~10 m, mer behövs inte.
 */
export function rutaTillParam(ruta: readonly number[]): string {
    return ruta.map(n => n.toFixed(4)).join(',');
}

/** `?ruta=` tillbaka till en ruta, eller null om den saknas eller är trasig. */
export function läsRutaParam(param: string | undefined): SearchBounds | null {
    if (!param) return null;
    const tal = param.split(',').map(Number);
    if (tal.length !== 4 || !tal.every(Number.isFinite)) return null;
    const [west, south, east, north] = tal;
    return west < east && south < north ? { west, south, east, north } : null;
}

/**
 * Varifrån söket räknar "nära" (VADKUL#447, webbens nearestOrigin): ens
 * position om den ligger i kartans ruta, annars rutans mitt - tittar man på
 * Göteborg från Växjö är det Göteborg som gäller. Utan ruta: positionen,
 * annars den valda staden.
 */
export function sökOrigo(minPos: LatLng | null, ruta: SearchBounds | null, stad: LatLng): LatLng {
    return nearestOrigin(null, minPos, ruta) ?? { lat: stad.lat, lng: stad.lng };
}

/**
 * Fria sökets träffar, bäst först (kontraktets searchEvents): en ort i
 * texten begränsar till ortcirkeln och är då närområdet, annars `nära`
 * (sökOrigo). Bara träffar i området (25 km runt `nära` plus `ruta`) så
 * länge där finns några (VADKUL#447). Flödets id ÄR källänken, så
 * länksöket ("tickster") fungerar utan url-fältet. Tom fråga = tom lista.
 */
export function sokEvent(
    events: readonly AppFeedEvent[],
    fråga: string,
    max = 50,
    nära: LatLng | null = null,
    ruta: SearchBounds | null = null,
): AppFeedEvent[] {
    return searchEvents(events, fråga, nära, ruta).slice(0, max);
}

/**
 * Var fria sökets träfflista lämnar närområdet (VADKUL#435, webbens
 * farSearchStart i EventCard, #433): index för första träffen utanför
 * CITY_SEARCH_RADIUS_KM - där avdelaren "Längre bort" ritas. Räknas från
 * SAMMA mitt som rankningen i `sokEvent`: sökets ort, annars `nära`.
 * -1 = ingen avdelare (ingen mitt, eller allt ligger nära); 0 = inget ligger
 * nära, avdelaren står överst.
 */
export function längreBortStart(
    träffar: readonly { lat?: number | null; lng?: number | null }[],
    fråga: string,
    nära: LatLng | null,
): number {
    const { city } = splitCityFromQuery(normalizeSearchQuery(fråga));
    return farSearchStart(träffar, city ?? nära);
}

/**
 * Filterlistan (inget fritt sökord - bara chips, kategoriord och/eller ort):
 * sticky dagsektioner från `frånDag` (kartans dag, 0 = idag) och framåt, och
 * inom varje dag det NÄRMASTE `från` först (kontraktets sortNearestFirst:
 * inom SAME_DISTANCE_KM gäller klockslaget). Dagarna före kartans dag är
 * borta, som på kartan.
 */
export const LIKA_NÄRA_KM = SAME_DISTANCE_KM;

export function närmastPerDag<T extends { time: string; lat: number; lng: number }>(
    events: readonly T[],
    från: LatLng,
    frånDag: number,
    nu: Date = new Date(),
): DagSektion<T>[] {
    // Pågående event som startade före idag hör till Idag (som dagSektioner).
    const kvar = events.filter(e => Math.max(0, dagOffset(e.time, nu)) >= frånDag);
    return dagSektioner(kvar, nu).map(s => ({ ...s, data: sortNearestFirst(s.data, från) }));
}

/**
 * SÖKSKÄRMENS STANDARDLISTA (och chips/kategoriord utan ort) håller sig till
 * området (VADKUL#447, ägarbeslut 11/12, Josef: "den ska ju vara över
 * området där man är eller där man kollar, inte event jättelångt bort" -
 * "gäller främst när man inte ens sökt något utan det som visar default"):
 * bara det inom 25 km från `från` eller i kartans `ruta`, närmast först dag
 * för dag. Flödet är hela länet, så förut kom länets andra ände efter de
 * närmaste varje dag. Har området inget från `frånDag` och framåt visas
 * hela underlaget som förut, så listan inte blir tom.
 */
export function områdetPerDag<T extends { time: string; lat: number; lng: number }>(
    events: readonly T[],
    från: LatLng,
    ruta: SearchBounds | null,
    frånDag: number,
    nu: Date = new Date(),
): DagSektion<T>[] {
    const iOmrådet = närmastPerDag(limitToSearchArea(events, från, ruta), från, frånDag, nu);
    return iOmrådet.length > 0 ? iOmrådet : närmastPerDag(events, från, frånDag, nu);
}
