/**
 * Dubbeltrycket på kartan (josefanderberg/VADKUL#338, Josef 3/12 2026: "på
 * webben funkar det hela vägen även när kartan börjar luta. men på apparna då
 * kommer den till precis när den ska börja luta, sen för varje dubbelklick där
 * så zoomar den in superlite").
 *
 * Kartmotorns dubbeltryck zoomar in ett steg med en egen animation (~300 ms).
 * Lutningen (lib/kartLutning, #296) sätts under gester med en kamerauppdatering
 * vid varje rörelsehändelse - och en kamerauppdatering avbryter en pågående
 * animation. Under lutningskurvans start (zoom 12) finns inget steg att ta, så
 * dubbeltrycket gick hela vägen; från 12 och nedåt dödade det första steget
 * animationen efter en bildruta. Webben har inte problemet: där sätts
 * lutningen inne i kartmotorn (transformCameraUpdate) och ingen animation bryts.
 *
 * Kartmotorn säger inte vilken gest som rör kameran, så skärmen känner igen
 * dubbeltrycket själv ur rotvyns touch-händelser: två tryck med ETT finger
 * inom kort tid och kort avstånd. Så länge dubbeltrycket pågår hoppas
 * lutningssteget över; när kartan stannat jämnas lutningen ut som efter ett
 * hopp (kartanStannat). Zoomen landar då på hela steget, lutningen kommer
 * strax efter - en liten skillnad mot webben, där lutningen följer med i varje
 * bildruta av dubbeltrycket.
 *
 * Bara STARTEN av trycken används: på Android kan slutet på ett tryck utebli i
 * JS när kartan tagit gesten, starten kommer alltid. Två fingrar samtidigt
 * (nyp) är inget tryck.
 *
 * Ren, React-fri modul (testas i vitest).
 */

/** Längsta tid mellan första och andra tryckets start för ett dubbeltryck. */
export const DUBBELTRYCK_MS = 400;
/** Längsta avstånd mellan trycken, i skärmpunkter. */
export const DUBBELTRYCK_PX = 48;
/**
 * Så länge efter ett upptäckt dubbeltryck räknas det som pågående om kartan
 * inte stannat innan: animationen är ~300 ms, och ett dubbeltryck som inte
 * flyttade kameran alls (högsta zoomen) får inte låsa lutningen för nästa nyp.
 */
export const DUBBELTRYCK_PÅGÅR_MS = 1000;

export interface Tryck {
    /** Tidpunkt i ms. */
    t: number;
    x: number;
    y: number;
    /** Antal fingrar på skärmen när trycket började, inklusive det här. */
    antal: number;
}

export interface DubbeltryckLäge {
    /** Senaste enfingertrycket som kan bli första halvan av ett dubbeltryck. */
    senaste: Tryck | null;
    /** När det senaste dubbeltrycket upptäcktes, 0 = inget pågående. */
    upptäckt: number;
}

export const INGET_DUBBELTRYCK: DubbeltryckLäge = { senaste: null, upptäckt: 0 };

/** Nästa läge när ett finger sätts ner. */
export function tryckStart(läge: DubbeltryckLäge, tryck: Tryck): DubbeltryckLäge {
    // Fler fingrar än ett är ett nyp eller en rotation: glöm det förra trycket.
    if (tryck.antal !== 1 || !Number.isFinite(tryck.t)) return { senaste: null, upptäckt: läge.upptäckt };
    const förra = läge.senaste;
    if (förra) {
        const dt = tryck.t - förra.t;
        const avstånd = Math.hypot(tryck.x - förra.x, tryck.y - förra.y);
        if (dt >= 0 && dt <= DUBBELTRYCK_MS && avstånd <= DUBBELTRYCK_PX) {
            // Dubbeltryck. Ett tredje tryck börjar om, som i kartmotorn.
            return { senaste: null, upptäckt: tryck.t };
        }
    }
    return { senaste: tryck, upptäckt: läge.upptäckt };
}

/** Pågår ett dubbeltryck (dess zoomanimation) just nu? */
export function dubbeltryckPågår(läge: DubbeltryckLäge, nu: number): boolean {
    return läge.upptäckt > 0 && nu - läge.upptäckt < DUBBELTRYCK_PÅGÅR_MS;
}

/** Kartan har stannat: dubbeltrycket är över. */
export function dubbeltryckKlart(läge: DubbeltryckLäge): DubbeltryckLäge {
    return läge.upptäckt === 0 ? läge : { senaste: läge.senaste, upptäckt: 0 };
}
