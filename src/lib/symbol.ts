/**
 * EGNA IKONER I STÄLLET FÖR EMOJI (josefanderberg/VADKUL#371, Josef 8/12 2026:
 * "skitbra ikoner. ha dem nu istället. byt på både app och web" och "byt dem
 * i alla kategorier och framför titeln på eventen på alla sidor"). Port av
 * webbens apps/web/src/utils/brickaIcons.ts - ändras webben ska kopian följa.
 * Tabellerna (vilken emoji som får vilken ikon) är INTE kopierade för hand:
 * scripts/baka-brickor.mjs skriver av dem ur webbens modul till
 * ikonNycklar.generated, tillsammans med ikonbilderna.
 *
 * Emojin är fortfarande det eventen bär. Här översätts den till en ikon:
 * emojins egen, annars kategorins, annars Övrigts (RESERV_IKON) - ALDRIG
 * emojin. Webbens #421 (Josef 9/12: "Vi måste göra den till vår egen symbol,
 * och inte använda emoji") och VADKUL#439 (Josef 9/12: "jag vill inte ha
 * några emoji ikoner kvar någonstans, på varken webb eller app").
 * Ren modul (inga require) så den går att testa.
 */
import { BRICK_RESERVIKON, EMOJI_IKON, KATEGORI_IKON } from './ikonNycklar.generated';

const har = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * Sista reserven (josefanderberg/VADKUL#421, webbens FALLBACK_ICON, Josef 9/12:
 * "Vi måste göra den till vår egen symbol, och inte använda emoji"): Övrigts
 * ikon när varken emojin eller kategorin ger någon - aldrig emojin. Förut
 * ritades emojin på gröna brickor och för okända kategorier.
 */
export const RESERV_IKON: string = har(KATEGORI_IKON, 'other') ? KATEGORI_IKON.other : 'sparkles';

/** Emojin utan variantväljare och hudton (webbens normEmoji) - så uppslaget
 *  inte beror på hur källan skrev den. */
export function normEmoji(emoji: string): string {
    return emoji.replace(/[\uFE0F\uFE0E]/g, '').replace(/\uD83C[\uDFFB-\uDFFF]/g, '');
}

/** Emojins EGEN ikon, eller null. */
function egenIkon(emoji?: string | null): string | null {
    if (!emoji) return null;
    const n = normEmoji(emoji);
    return har(EMOJI_IKON, n) ? EMOJI_IKON[n] : null;
}

/**
 * Ikonen i listor, kort och kategorirader (webbens symbolIconFor): emojins
 * egen, annars kategorins, annars Övrigts.
 */
export function symbolIkon(emoji?: string | null, category?: string | null): string {
    return egenIkon(emoji) ?? (category && har(KATEGORI_IKON, category) ? KATEGORI_IKON[category] : RESERV_IKON);
}

/**
 * Ikonen på kartans BRICKA (webbens brickaIconFor): emojins egen, annars
 * kategorins - utom på de egna eventens gröna kropp och i Marknad (samma
 * gröna på webben, färgen pekar inte ut någon kategori), där Övrigts ikon
 * ritas. Aldrig emojin (webbens #421, VADKUL#439).
 */
export function brickIkon(emoji: string, brickansKategori: string, grön: boolean): string {
    const reserv = !grön && har(BRICK_RESERVIKON, brickansKategori) ? BRICK_RESERVIKON[brickansKategori] : null;
    return egenIkon(emoji) ?? reserv ?? RESERV_IKON;
}
