/**
 * TILLBAKA TILL DÄR DU ÄR (josefanderberg/VADKUL#380, Josef 8/12: "om
 * webbläsaren eller appen vet var jag är ... då ska det ju komma upp en sådan
 * tillbakaknapp uppe vid ortsnamnet, så att man kan ta sig tillbaka till där
 * man är om man vandrar bort på kartan").
 *
 * PORT av webbens apps/web/src/utils/backToMe.ts - ändras webben ska kopian
 * följa. Ren logik för knappen bredvid stadsplattan: NÄR den syns och VILKEN
 * zoom hoppet hem landar på. Appens ruta sätts först när kartan stannat, så
 * webbens två rutor (den levande och den lugnade) är här en och samma.
 *
 * Knappen frågar aldrig efter platsen: utan känd position (minPos) finns
 * ingen knapp.
 */
import { iBild, type Ruta } from './vy';

type Punkt = { lat: number; lng: number };

export interface TillbakaLäge {
    /** Användarens position (regionContext.minPos), null utan behörighet. */
    pos: Punkt | null;
    /** Kartans ruta när den senast stannade. */
    ruta: Ruta | null;
    /** Kartans zoom när den senast stannade. */
    zoom: number | null;
    /** Under den zoomen säger plattan "Sverige" (lib/kartOrt ORT_MIN_ZOOM). */
    bortUnderZoom: number;
    /** Mitt i ett stadshopp beskriver rutan förra vyn - då syns ingen knapp. */
    hoppar: boolean;
    /** Andel av rutans höjd nedifrån som ett öppet kort täcker (0 = inget). */
    täckt?: number;
}

/**
 * Har man vandrat bort från sin position? Ja när kartan är utzoomad till
 * Sverige-nivå, eller när punkten ligger utanför den synliga kartan.
 */
export function visaTillbaka(läge: TillbakaLäge): boolean {
    const { pos, ruta, zoom, bortUnderZoom, hoppar, täckt = 0 } = läge;
    if (!pos || hoppar || zoom === null || !ruta) return false;
    if (!Number.isFinite(pos.lat) || !Number.isFinite(pos.lng)) return false;
    if (zoom < bortUnderZoom) return true;
    return !iBild(pos.lat, pos.lng, ruta, täckt);
}

/**
 * Zoomen hoppet hem landar på: stadsvyn (samma som varje stadslandning),
 * eller den zoom man redan står på om man är inzoomad närmare än så.
 */
export function tillbakaZoom(nuvarande: number | null, landning: number): number {
    return nuvarande !== null && Number.isFinite(nuvarande) && nuvarande > landning ? nuvarande : landning;
}
