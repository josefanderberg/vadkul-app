/**
 * VALD STARTSTAD - webbens utils/startChoice (ägarbeslut 8/10 2026, förebild
 * happymap.se): introts platssida låter en välja orten kartan ska öppna i.
 * Ett AKTIVT val VINNER över GPS:en och Stockholm-fallbacken och går aldrig
 * ut - till skillnad från lib/startstad, den GPS-landade stadens månadsminne.
 *
 * Valet är en av kontraktets 291 orter (cityPoints), precis som på webben
 * (josefanderberg/VADKUL#275, ägarbeslut 22/11): förut kunde bara städerna
 * med stadssida väljas, och "Mora" gav "Hittar ingen ort som heter så".
 * Orten är var kameran står; flödet kommer från närmaste stad (lib/plats).
 * Kontots stad (notiserna, app/konto) är fortfarande en stadssida.
 *
 * Lagras (NYCKEL.startval) som ORTNAMNET, som webben; null = "där jag är"
 * (dagens beteende), saknas = aldrig frågat. Före #275 lagrades kontraktets
 * slug - de valen läses fortfarande.
 */
import { CITIES, CITY_BY_SLUG, CITY_POINTS, findCityPoint, searchCities, type City, type CityPoint } from '@vadkul/kontrakt';
import { ortensStad, stadensPlats, stadSomOrt, type Plats, type Ställe } from './plats';

/** Tolka det lagrade värdet - ortnamn, eller slug från före #275. Okänd ort
 *  (omdöpt/borttagen) eller skräp = inget val, hellre dagens beteende än fel
 *  ort. Koordinaterna kommer alltid ur listan, aldrig ur lagringen. */
export function tolkaStartval(raw: unknown): CityPoint | null {
    if (typeof raw !== 'string') return null;
    const ort = findCityPoint(raw);
    if (ort) return ort;
    const stad = CITY_BY_SLUG.get(raw);
    return stad ? stadSomOrt(stad) : null;
}

/** Värdet som lagras för ett val (null = "där jag är"). */
export const lagratStartval = (ort: CityPoint | null): string | null => ort?.name ?? null;

/** Snabbvalen innan man sökt: städerna med stadssida, största först
 *  (webbens popularStartCities sorterar likadant). */
export function snabbvalsOrter(antal = 8): CityPoint[] {
    const ut: CityPoint[] = [];
    for (const stad of [...CITIES].sort((a, b) => (b.population ?? 0) - (a.population ?? 0))) {
        const ort = stadSomOrt(stad);
        if (!ut.some(o => o.name === ort.name)) ut.push(ort);
        if (ut.length >= antal) break;
    }
    return ut;
}

/** Introts sökfält: alla 291 orter, exakt → börjar på → innehåller, sen
 *  storleksordning (kontraktets searchCities, samma som webbens väljare). */
export function sökStartort(fråga: string, antal = 8): CityPoint[] {
    return searchCities(fråga, antal);
}

/** Antal orter man kan välja - platshållarens "Sök bland N orter". */
export const STARTORTER_ANTAL = CITY_POINTS.length;

export interface StadsUnderlag {
    /** Besökets manuella stadsval (sökets stadsrad, stadssidan). */
    manuell: City | null;
    /** GPS-fixens ställe (närmaste ort + närmaste stad), null utan fix. */
    gps: Ställe | null;
    /** "Återgå till min plats" tryckt - GPS:en går då före startvalet,
     *  men bara under besöket. */
    gpsVald: boolean;
    /** Den valda startorten (det här valet vinner över GPS:en). */
    startval: CityPoint | null;
    /** GPS-landningen från förra besöket (lib/startstad). */
    sparad: Ställe | null;
    /** Stockholm-fallbacken (lib/regionVal DEFAULT_CITY). */
    standard: City;
}

export interface Utgång {
    /** Staden som bär flödet (länet) och stadssidans länkar. */
    city: City;
    /** Där kameran står - startorten, GPS:ens ort, annars stadens egen plats. */
    plats: Plats;
    fromGps: boolean;
}

/**
 * Staden och platsen kartan och flödet utgår från - regionContexts
 * prioritetskedja som ren funktion: manuellt besöksval > begärd GPS-återgång
 * > vald startort > GPS > sparad landning > standard.
 */
export function utgångsStad(u: StadsUnderlag): Utgång {
    const stad = (city: City, fromGps: boolean): Utgång => ({ city, plats: stadensPlats(city), fromGps });
    if (u.manuell) return stad(u.manuell, false);
    if (u.gpsVald && u.gps) return { ...u.gps, fromGps: true };
    if (u.startval) return { city: ortensStad(u.startval), plats: u.startval, fromGps: false };
    if (u.gps) return { ...u.gps, fromGps: true };
    if (u.sparad) return { ...u.sparad, fromGps: false };
    return stad(u.standard, false);
}
