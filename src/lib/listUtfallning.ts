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

/**
 * Webbens expandAlignBy (josefanderberg/VADKUL#452, Josef 11/12: "Den ska ju
 * öppnas så den placeras med bilden kant i kant med där uppe där dagen står.
 * nu hoppar den olika mycket beroende på beskrivningen"): hur långt listan ska
 * scrollas så att en nyss utfälld rads bild står precis under det klistrade
 * huvudets underkant - uppåt (negativt) eller nedåt. Ersätter utfälldScroll
 * (#445), som bara scrollade fram radens nederkant. 0 = står redan där.
 */
export function utfälldJustering(bildTopp: number, klisterBotten: number): number {
    const by = Math.round(bildTopp - klisterBotten);
    return Math.abs(by) <= 1 ? 0 : by;
}
