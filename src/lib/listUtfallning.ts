/**
 * Utfällningen i listan under kortet (josefanderberg/VADKUL#436) - port av
 * webbens apps/web/src/utils/listExpand.ts (listExpandKey, nextExpandedKey,
 * descriptionNeedsMore). Ren modul.
 */
export { organizerPageSlug } from '@vadkul/kontrakt';

/** Beskrivningen visas på tre rader i utfällningen (webbens line-clamp-3). */
export const BESKRIVNING_KORT_RADER = 3;
/** Webbens LIST_DESCRIPTION_PREVIEW_CHARS. */
export const BESKRIVNING_KORT_TECKEN = 160;

/** Webbens descriptionNeedsMore: lång text, eller fler radbrytningar än tre
 *  rader rymmer. */
export function behöverLäsMer(text: string | null | undefined): boolean {
    const t = (text ?? '').trim();
    if (!t) return false;
    return t.length > BESKRIVNING_KORT_TECKEN || (t.match(/\n/g)?.length ?? 0) >= 3;
}

/** Webbens listExpandKey: en boostad rad står både i blocket överst och på
 *  sin dag - bara raden man tryckte på ska fällas ut, inte tvillingen. */
export function utfällningsNyckel(eventId: string, boostadBlock = false): string {
    return boostadBlock ? `boost:${eventId}` : eventId;
}

/** Webbens nextExpandedKey: samma rad fälls ihop, en annan tar över. */
export function nästaUtfällda(nu: string | null, tryckt: string): string | null {
    return nu === tryckt ? null : tryckt;
}

/** Luft under en nyss utfälld rad mot skärmens nederkant (hemindikatorn). */
export const UTFÄLLD_BOTTENLUFT = 40;

/**
 * Webbens expandScrollBy (#430): hur långt listan ska scrollas så att en
 * nyss utfälld rad syns - inget om den redan ryms, annars så att
 * nederkanten kommer fram (med lite luft), men aldrig så långt att radens
 * överkant hamnar under det klistrade huvudet. 0 = scrolla inte.
 */
export function utfälldScroll(
    radTopp: number,
    radBotten: number,
    vyTopp: number,
    vyBotten: number,
    klister: number,
    luft = 12,
): number {
    if (radBotten + luft <= vyBotten) return 0;
    const förBotten = radBotten + luft - vyBotten;
    const tillToppgräns = radTopp - (vyTopp + klister);
    return Math.max(0, Math.min(förBotten, tillToppgräns));
}
