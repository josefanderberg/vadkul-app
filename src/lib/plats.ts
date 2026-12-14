/**
 * PLATSEN - var kameran står, skild från STADEN som bär flödet
 * (josefanderberg/VADKUL#275, ägarbeslut 22/11 2026, Josef: "vi kan ju göra
 * så att man väljer alla städer. Det är ju inte samma som när man skapar ett
 * konto och välja vilken stadssida man ska får notiser om").
 *
 * Startvalet får vara vilken som helst av kontraktets 291 orter (cityPoints,
 * samma lista som webbens StartCityPicker). Flödet hämtas däremot per län, och
 * länet kommer ur närmaste stad i kontraktets stadslista - samma uppslag som
 * GPS:en och scraperns appFeed gör (lib/regionVal). Mora öppnar alltså kartan
 * över Mora och läser Dalarna via Leksand.
 *
 * GPS:en landar på samma sätt i närmaste ORT, inte i närmaste stad med
 * stadssida (i Mora låg kartan förut över Leksand, 4 mil bort).
 *
 * Platsobjekten är STABILA (orten är listans eget objekt, stadens plats
 * cachas per stad), så de kan stå i React-beroenden utan att skapas om.
 */
import { CITIES, findCityPoint, nearestCityPoint, type City, type CityPoint } from '@vadkul/kontrakt';
import { nearestCity } from './regionVal';

/** Där kameran står och vad plattan heter innan kartan rapporterat sin vy. */
export interface Plats {
    name: string;
    lat: number;
    lng: number;
}

/** En stad (flödet) med platsen kameran står över. */
export interface Ställe {
    city: City;
    plats: Plats;
}

const STADENS_PLATS = new Map<City, Plats>();

/** Stadens egen plats: kameran står där stadssidan står (stadssidans "Visa
 *  på kartan", sökets stadsrad, sparad landning, Stockholm-fallbacken). */
export function stadensPlats(city: City): Plats {
    let p = STADENS_PLATS.get(city);
    if (!p) {
        p = { name: city.name, lat: city.lat, lng: city.lng };
        STADENS_PLATS.set(city, p);
    }
    return p;
}

/** Staden som bär ortens flöde: staden med samma namn om orten har en, annars
 *  närmaste stad i kontraktets lista (utan radietak, som servern). */
export function ortensStad(ort: Plats): City {
    return CITIES.find(c => c.name === ort.name) ?? nearestCity(ort.lat, ort.lng);
}

/** Står platsen på stadens egna koordinater (ingen egen ort)? */
export function ärStadensPlats(s: Ställe): boolean {
    return s.plats.name === s.city.name && s.plats.lat === s.city.lat && s.plats.lng === s.city.lng;
}

/** GPS-fixens ställe: kameran i närmaste ort ur 291-listan, flödet från
 *  närmaste stad i kontraktets lista (samma län som förut, som servern).
 *  Positionen själv sparas aldrig - bara orten (lib/startstad). */
export function gpsStälle(lat: number, lng: number): Ställe {
    return { city: nearestCity(lat, lng), plats: nearestCityPoint(lat, lng) };
}

/** Staden som ort ur 291-listan (snabbvalen, äldre startval som lagrats som
 *  slug). Saknas namnet där står kameran på stadens egna koordinater. */
export function stadSomOrt(city: City): CityPoint {
    return findCityPoint(city.name) ?? stadensPlats(city);
}
