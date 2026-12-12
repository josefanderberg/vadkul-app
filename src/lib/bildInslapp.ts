/**
 * BILDBRICKORNA SLÄPPS IN EN OCH EN (josefanderberg/VADKUL#454, Josef 12/12:
 * "Det laggar när jag zoomar ut och in"). Varje bildbricka är en egen vy på
 * kartan med foto, skugga, mask och konturtext (components/BildBricka). När
 * kartan passerar stadszoom (13) monterades alla, upp till BILDBRICKOR_MAX, i
 * samma bildruta - och sedan VADKUL#449 är de fler även idag. Nu står de som
 * redan står kvar, de som inte längre ska synas försvinner direkt, och de nya
 * kommer en i taget med BILD_INSLÄPP_MS emellan (lib/useBildInslapp), så
 * monteringen sprids över flera bildrutor i stället för att frysa en.
 */

/** Tiden mellan två nya bildbrickor. Tolv brickor står på en halv sekund. */
export const BILD_INSLÄPP_MS = 45;

/**
 * Nästa steg: de inne som fortfarande ska synas, plus de `antal` första nya i
 * målets ordning. Ordningen i svaret är målets. Ger samma array (samma
 * referens) när inget ändras, så att ett tillstånd kan stå still.
 */
export function släppIn(inne: readonly string[], mål: readonly string[], antal: number): readonly string[] {
    const inneSet = new Set(inne);
    let nya = 0;
    const ut: string[] = [];
    for (const k of mål) {
        if (inneSet.has(k)) ut.push(k);
        else if (nya < antal) {
            ut.push(k);
            nya++;
        }
    }
    if (ut.length === inne.length && ut.every((k, i) => k === inne[i])) return inne;
    return ut;
}

/** Om alla i målet redan är inne (då behövs inga fler steg). */
export function allaInne(inne: readonly string[], mål: readonly string[]): boolean {
    const inneSet = new Set(inne);
    return mål.every(k => inneSet.has(k));
}
