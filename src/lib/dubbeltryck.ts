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
 * inom kort tid och kort avstånd (`tryckStart`), och det andra trycket släppt
 * snabbt (`tryckSlut` - hålls fingret kvar är det kartmotorns dubbeltryck-och-
 * dra-zoom, som lämnas i fred). Så länge dubbeltrycket pågår hoppas
 * lutningssteget över.
 *
 * LUTNINGEN FÖLJER MED I ZOOMEN (andra varvet, Josef 3/12 efter första OTA:n:
 * "den zoomar först sen tar den och lutar ... kan den inte luta samtidigt.
 * alltså så ser det mer smooth ut"): när kartmotorns egen animation börjar
 * byts den ut mot ett eget kamerahopp (`dubbeltryckHopp`) till ett zoomsteg
 * in kring trycket, med målzoomens lutning - då tonar kartmotorn zoom och
 * lutning tillsammans, som webben. Punkten under fingret står kvar: nya
 * mitten är mittpunkten mellan trycket och gamla mitten i Mercator (ett
 * zoomsteg halverar alla avstånd på skärmen). Med lutningen är det ett
 * närmevärde, utan den exakt. Första varvet (lutning i stoppet efteråt) finns
 * kvar som reserv när punkten inte hunnit räknas om.
 *
 * Två fingrar samtidigt (nyp) är inget tryck.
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
/** Längsta tid det andra trycket får hållas för att räknas som ett tryck. */
export const DUBBELTRYCK_SLÄPP_MS = 300;
/** Det egna hoppets längd, samma som kartmotorns dubbeltryck. */
export const DUBBELTRYCK_HOPP_MS = 300;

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
    /** När det senaste dubbeltrycket upptäcktes (andra tryckets start), 0 = inget pågående. */
    upptäckt: number;
    /** Var det andra trycket började, för att se att det släpps på samma ställe. */
    punkt: { x: number; y: number } | null;
    /** När det andra trycket släpptes som ett tryck, 0 = inte släppt (än). */
    släppt: number;
}

export const INGET_DUBBELTRYCK: DubbeltryckLäge = { senaste: null, upptäckt: 0, punkt: null, släppt: 0 };

/** Nästa läge när ett finger sätts ner. */
export function tryckStart(läge: DubbeltryckLäge, tryck: Tryck): DubbeltryckLäge {
    // Fler fingrar än ett är ett nyp eller en rotation: glöm det förra trycket.
    if (tryck.antal !== 1 || !Number.isFinite(tryck.t)) return { ...läge, senaste: null };
    const förra = läge.senaste;
    if (förra) {
        const dt = tryck.t - förra.t;
        const avstånd = Math.hypot(tryck.x - förra.x, tryck.y - förra.y);
        if (dt >= 0 && dt <= DUBBELTRYCK_MS && avstånd <= DUBBELTRYCK_PX) {
            // Dubbeltryck. Ett tredje tryck börjar om, som i kartmotorn.
            return { senaste: null, upptäckt: tryck.t, punkt: { x: tryck.x, y: tryck.y }, släppt: 0 };
        }
    }
    return { ...läge, senaste: tryck };
}

/**
 * Nästa läge när ett finger lyfts. Släpps det andra trycket snabbt och på
 * samma ställe är dubbeltrycket ett riktigt tryck och det egna hoppet får
 * göras; annars (hållet, draget) står `släppt` kvar på 0.
 */
export function tryckSlut(läge: DubbeltryckLäge, tryck: { t: number; x: number; y: number }): DubbeltryckLäge {
    if (läge.upptäckt === 0 || läge.släppt > 0 || !läge.punkt || !Number.isFinite(tryck.t)) return läge;
    const dt = tryck.t - läge.upptäckt;
    const avstånd = Math.hypot(tryck.x - läge.punkt.x, tryck.y - läge.punkt.y);
    if (dt < 0 || dt > DUBBELTRYCK_SLÄPP_MS || avstånd > DUBBELTRYCK_PX) return läge;
    return { ...läge, släppt: tryck.t };
}

/** Är dubbeltrycket ett släppt tryck som ska bli ett eget hopp? */
export function dubbeltryckSläppt(läge: DubbeltryckLäge): boolean {
    return läge.upptäckt > 0 && läge.släppt > 0;
}

type LngLat = [lng: number, lat: number];

const RAD = Math.PI / 180;
const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const latFrånMercatorY = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;

/**
 * Det egna hoppets mål: ett zoomsteg in från `zoom`, med mitten flyttad så
 * att `tryck` står kvar på samma ställe på skärmen - mittpunkten mellan
 * trycket och gamla mitten i Mercator. Trasiga koordinater behåller mitten.
 */
export function dubbeltryckHopp(zoom: number, mitt: LngLat, tryck: LngLat): { zoom: number; center: LngLat } {
    const målZoom = zoom + 1;
    const ok = [mitt[0], mitt[1], tryck[0], tryck[1]].every(Number.isFinite)
        && Math.abs(mitt[1]) < 85 && Math.abs(tryck[1]) < 85;
    if (!ok) return { zoom: målZoom, center: mitt };
    const lng = (mitt[0] + tryck[0]) / 2;
    const lat = latFrånMercatorY((mercatorY(mitt[1]) + mercatorY(tryck[1])) / 2);
    return { zoom: målZoom, center: [lng, lat] };
}

/** Pågår ett dubbeltryck (dess zoomanimation) just nu? */
export function dubbeltryckPågår(läge: DubbeltryckLäge, nu: number): boolean {
    return läge.upptäckt > 0 && nu - läge.upptäckt < DUBBELTRYCK_PÅGÅR_MS;
}

/** Kartan har stannat: dubbeltrycket är över. */
export function dubbeltryckKlart(läge: DubbeltryckLäge): DubbeltryckLäge {
    return läge.upptäckt === 0 ? läge : { senaste: läge.senaste, upptäckt: 0, punkt: null, släppt: 0 };
}
