/**
 * "Staden man är i" - staden kartan ÖPPNAR i nästa start (webbens
 * utils/startCity, ägarbeslut 31/8: inget intro, kartan ligger över din stad
 * direkt). GPS-svaret gör sedan ett hopp om man flyttat sig. Vi sparar STADEN
 * (kontraktets slug) och ORTEN kameran stod över (#275, när den inte är
 * stadens egen plats), aldrig den råa positionen. Äldre än en månad
 * ignoreras - flyttar man ska kartan inte öppna i fel stad i evighet.
 */
import { CITIES, findCityPoint } from '@vadkul/kontrakt';
import { ärStadensPlats, stadensPlats, type Ställe } from './plats';

export interface SparadStartstad {
    slug: string;
    /** Orten kameran stod över, när den inte är stadens egen plats
     *  (GPS-landningen i Mora: slug leksand, ort Mora). Saknas i poster
     *  sparade före #275 - då står kameran över staden. */
    ort?: string;
    savedAt: number;
}

export const STARTSTAD_MAX_ÅLDER_MS = 30 * 24 * 60 * 60 * 1000;

/** Tolka det lagrade värdet - all validering här så skräp aldrig når kartan.
 *  En okänd ort (omdöpt/borttagen) ger stadens egen plats. */
export function tolkaStartstad(raw: unknown, nowMs: number): Ställe | null {
    if (!raw || typeof raw !== 'object') return null;
    const { slug, ort, savedAt } = raw as Record<string, unknown>;
    if (typeof slug !== 'string' || typeof savedAt !== 'number' || !Number.isFinite(savedAt)) return null;
    if (nowMs - savedAt > STARTSTAD_MAX_ÅLDER_MS) return null;
    const city = CITIES.find(c => c.slug === slug);
    if (!city) return null;
    const plats = typeof ort === 'string' ? findCityPoint(ort) : null;
    return { city, plats: plats ?? stadensPlats(city) };
}

/** Posten som sparas för en landning - orten bara när den inte är stadens
 *  egen plats, så stadssidans "Visa på kartan" öppnar exakt där som förut. */
export function sparadStartstad(s: Ställe, nowMs: number): SparadStartstad {
    return ärStadensPlats(s)
        ? { slug: s.city.slug, savedAt: nowMs }
        : { slug: s.city.slug, ort: s.plats.name, savedAt: nowMs };
}

/** Kartans stadsläge - det kamerans stadshopp jämför före och efter. */
export interface KartStadsläge {
    /** Platsen kameran står över (regionContext `plats`, ortnamnet) - inte
     *  flödets stad: en startort och dess flödesstad är olika ställen (#275). */
    plats: string;
    /** Staden kommer ur en riktig GPS-fix (regionContext). */
    fromGps: boolean;
    /** Staden är ett eget val (stadssidan, söket, Städer) - eller en egen
     *  begäran om GPS-staden ("Återgå till min plats", regionContext gpsValt). */
    manuell: boolean;
}

/**
 * Ska kameran flyga till staden när kartans stad ändras? Alltid - utom när
 * GPS-svaret bara bekräftar staden kartan redan öppnat i: då står kameran
 * redan där, och man kan ha hunnit panorera, så ett hopp till stadens mitt
 * vore ett ryck tillbaka (PR #1:s kamerafix, portad 31/10). Har man flyttat
 * sig (annan stad) gör GPS-svaret ETT hopp som förut, och egna val flyger
 * alltid - även tillbaka till samma stad.
 */
export function stadsbyteFlyger(förra: KartStadsläge, ny: KartStadsläge): boolean {
    const gpsLandning = ny.fromGps && !förra.fromGps && !ny.manuell && !förra.manuell;
    return !(gpsLandning && ny.plats === förra.plats);
}
