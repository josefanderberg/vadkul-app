/**
 * Dygnssvepets takt (josefanderberg/VADKUL#308) - webbens konstanter i
 * apps/web/src/hooks/useWeatherSweep.ts. Ren modul (testad); hooken bor i
 * lib/useVaderSvep.
 */

/** Hela svepet tar ungefär så här lång tid... */
export const SVEP_TOTAL_MS = 2200;
/** ...men varje timme står minst/högst så här länge. */
export const RAM_MIN_MS = 80;
export const RAM_MAX_MS = 230;

/** Hur länge varje ram står för ett svep med `antal` ramar (webbens `per`). */
export function ramLängdMs(antal: number): number {
    if (!(antal > 0)) return RAM_MAX_MS;
    return Math.max(RAM_MIN_MS, Math.min(RAM_MAX_MS, SVEP_TOTAL_MS / antal));
}
