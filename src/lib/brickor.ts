/**
 * Teardrop-brickorna - kart-ui-beslutet från huvudrepot: "bricka bakom emojin,
 * bar emoji är prövad och avvisad". MapLibre kan inte rendera färg-emoji som
 * text (SDF-glyfsystemet), så brickorna är förbakade PNG:er med exakt webbens
 * ritkod (scripts/baka-brickor.mjs → assets/brickor/ + brickBilder.generated).
 *
 * Varianterna följer webbens makeBrickaImageData-prioritet:
 *   kropp: stjärna (guld MED ⭐-badge: boostade + stjärnmärkta, webbens
 *          starred - Josef 4/11: "på appen ser jag inte guldstjärna på
 *          eventmarkören") > guld (Ticketmaster, ägarbeslut 1/9, UTAN ⭐) >
 *          sparad (vit) > grön (VADKUL-värdat användarevent, webbens
 *          USER_EVENT_HEX - tips är INTE gröna) > kategorifärg
 *   kant:  vald (vit ram) > stjärna/guld/sparad > 🔥 pop (tjockare) > vanlig
 *
 * De förbakade brickorna bär kategorins emoji. Eventets egen emoji (webbens
 * eventEmoji) sätts ihop i appen ur kropp + emoji - lib/emojiBricka.
 * Ren modul (inga require) så den går att testa; bildregistret importeras
 * av kartan direkt ur brickBilder.generated.
 */
import { EVENT_CATEGORY_KEYS } from '@vadkul/kontrakt';

/** PNG:erna bakades vid DPR 2,5 → rita dem i 1/2,5 så kroppen blir 40 pt. */
export const BRICKA_ICON_SIZE = 1 / 2.5;

/** "+N"-badgens mitt relativt spetsen i pt (webbens COUNT_BADGE_CORNER_X/Y
 *  vid icon-size 1) - kartans antal-lager och stadsherons brickor. */
export const BADGE_X = 20 * Math.SQRT1_2 + 4;
export const BADGE_Y = 7 + 20 * Math.SQRT2 + 20 * Math.SQRT1_2 + 5;
/** Badgens icon-offset i antal-lagren (josefanderberg/VADKUL#337): offset
 *  räknas i BILDENS pixlar och multipliceras med icon-size, så dela med
 *  BRICKA_ICON_SIZE för att landa på BADGE_X/BADGE_Y pt. Offset ligger i
 *  symbolens eget, skärmriktade system - siffran står uppe till höger på
 *  alla zoomar och lutningar. iconTranslate (det förra) räknas i KARTANS
 *  pixlar (icon-translate-anchor map) och trycktes ihop av lutningen nära
 *  inpå (#296): inzoomat hamnade siffran nere till höger. */
export const BADGE_OFFSET: readonly [number, number] = [BADGE_X / BRICKA_ICON_SIZE, -BADGE_Y / BRICKA_ICON_SIZE];
/** DEN VALDA BRICKAN ÄR DUBBELT SÅ STOR (josefanderberg/VADKUL#340, Josef 3/12:
 *  "skitsvårt att se vilken man är på nu på apparna") - webbens
 *  SELECTED_MARKER_SCALE i apps/web/src/components/v2/v2MapBricka.ts (#270),
 *  kopia här eftersom kontraktet inte bär den. Vald-varianterna (bricka-*-vald,
 *  kropp-*-vald), 2x-emojierna och antal-*-2x är BAKADE i den här skalan
 *  (scripts/baka-brickor.mjs, samma tal där) och ritas med vanliga
 *  BRICKA_ICON_SIZE - så blir de dubbelt så stora utan uppskalning (Josef:
 *  "Baka 2x först"). Växer runt spetsen (icon-anchor bottom); siffran följer
 *  med via BADGE_OFFSET, krockytorna och tryckytan skalas med samma tal.
 *  Ändras webbens tal ska det här och bakskriptet följa. */
export const VALD_SKALA = 2;
/** Den valda brickans sifferoffset (josefanderberg/VADKUL#343): vald-kroppen
 *  är VALD_SKALA gånger större i pt vid samma icon-size (dubbla bildpixlar),
 *  så hörnet ligger VALD_SKALA gånger längre från spetsen. Med BADGE_OFFSET
 *  rakt av hamnade siffran nere till höger på den stora kroppen. */
export const VALD_BADGE_OFFSET: readonly [number, number] = [BADGE_OFFSET[0] * VALD_SKALA, BADGE_OFFSET[1] * VALD_SKALA];

export interface BrickTillstånd {
    category: string;
    pop?: boolean;
    /** Boostat eller stjärnmärkt: guldkropp med ⭐-badge (kvittot, som på webben). */
    stjärna?: boolean;
    guld?: boolean;
    sparad?: boolean;
    /** Eget VADKUL-event (lib/appEvent ärEgetVadkulEvent) - smaragdgrön kropp. */
    grön?: boolean;
    vald?: boolean;
}

/** Kategorin vars bricka ett event får. Okänd kategori → other (webbens fallback). */
export function brickansKategori(category: string): string {
    return (EVENT_CATEGORY_KEYS as readonly string[]).includes(category) ? category : 'other';
}

/** Bildnyckeln i registret för en bricka. */
export function brickaIkon(t: BrickTillstånd): string {
    const cat = brickansKategori(t.category);
    const kropp = t.stjärna ? 'stjarna' : t.guld ? 'guld' : t.sparad ? 'sparad' : t.grön ? 'gron' : '';
    let variant: string;
    if (kropp) variant = t.vald ? `${kropp}-vald` : kropp;
    else variant = t.vald ? 'vald' : t.pop ? 'pop' : '';
    return variant ? `bricka-${cat}-${variant}` : `bricka-${cat}`;
}
