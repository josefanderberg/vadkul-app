/**
 * DEN VALDA BRICKAN STOR MED BILD (josefanderberg/VADKUL#418, Josef 9/12:
 * "Även valda med bild" - appens del av webbens #377/#405/#402). Port av
 * webbens valda DOM-markör (apps/web/src/components/v2/v2MapSelectedInfo.ts +
 * .pin-photo i V2Map): eventets bild fyller droppen, kategorimärket står nere
 * till vänster och "+N" uppe till höger, och droppen är webbens PHOTO_GROW
 * (1,4) gånger den valda brickan. Miniatyren (kontraktets coverThumbUrl) är
 * platshållare medan originalet laddar, så bilden kommer direkt.
 *
 * Appens brickor är förbakade bilder i kartlagret, och ett foto kan inte ritas
 * in i dem utan en native-modul. Droppen är därför en vanlig vy på kartan
 * (MapLibre RN Marker, components/ValdBild) ovanpå den valda GL-brickan, med
 * spetsen på samma punkt. Bara JS - går ut som OTA.
 *
 * Måtten i pt relativt spetsen (x åt höger, upp uppåt). Ren modul.
 */
import { coverThumbUrl } from '@vadkul/kontrakt';
import { KROPP_PAD, KROPP_S } from './etikettLagen';
import { VALD_SKALA } from './brickor';

/** Webbens PHOTO_GROW (v2MapSelectedInfo): den valda med bild är 40 % större än den valda utan. */
export const VALD_BILD_VÄXT = 1.4;
/** Droppens kropp (den vridna fyrkantens sida) i pt. */
export const VALD_BILD_S = KROPP_S * VALD_SKALA * VALD_BILD_VÄXT;
/** Vyns sida: den vridna fyrkantens omslutande ruta, spetsen mitt i nederkanten. */
export const VALD_BILD_LÅDA = VALD_BILD_S * Math.SQRT2;
/** Den valda GL-brickans spets står så här högt över koordinaten (bildens luft
 *  under spetsen, i den valdas skala) - vyns nederkant läggs där. */
export const VALD_SPETS_LYFT = KROPP_PAD * VALD_SKALA;
/** Kroppens mitt ovanför spetsen. */
export const VALD_BILD_MITT_UPP = VALD_BILD_S / Math.SQRT2;
/** Kategorimärkets diameter och mitt (nere till vänster, webbens .pin-cat). */
export const VALD_MÄRKE_D = VALD_BILD_S * 0.34;
export const VALD_MÄRKE: { x: number; upp: number } = { x: -VALD_BILD_S * 0.36, upp: VALD_BILD_MITT_UPP - VALD_BILD_S * 0.36 };
/** "+N"-pillens höjd och mitt (uppe till höger, webbens badge-hörn). */
export const VALD_ANTAL_H = 24;
export const VALD_ANTAL: { x: number; upp: number } = { x: VALD_BILD_S * 0.36 + 6, upp: VALD_BILD_MITT_UPP + VALD_BILD_S * 0.36 + 4 };

/** En punkt relativt spetsen som vyns left/top (spetsen mitt i nederkanten). */
export function iLådan(p: { x: number; upp: number }): { left: number; top: number } {
    return { left: VALD_BILD_LÅDA / 2 + p.x, top: VALD_BILD_LÅDA - p.upp };
}

/** Bilden och platshållaren för ett eventomslag, eller null utan användbar bild. */
export function valdBildKällor(img: string | null | undefined): { bild: string; platshållare: string | null } | null {
    if (typeof img !== 'string' || !/^https?:\/\//i.test(img.trim())) return null;
    const bild = img.trim();
    const tumme = coverThumbUrl(bild);
    return { bild, platshållare: tumme && tumme !== bild ? tumme : null };
}

/** "+N"-siffran (webbens DOM-badge): 99+ över 99, inget under 1. */
export function valdAntalText(kvar: number): string {
    if (!(kvar >= 1)) return '';
    return kvar > 99 ? '99+' : String(Math.floor(kvar));
}
