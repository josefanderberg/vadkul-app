/**
 * Veckomärket "1v+" (josefanderberg/VADKUL#342, webbens #311, Josef 1/12: "när
 * man klickar förbi 1 vecka framåt på dagen ... då vill jag att det står en
 * lite 1v+ ... enklare att ha koll på var man är") - port av webbens
 * apps/web/src/utils/weeksAhead.ts. Ändras webben ska kopian följa.
 *
 * Dagradens etikett byter tyst format från veckodag till datum vid 7 dagar
 * fram (lib/dagar periodLabel); märket säger hur många HELA veckor fram man
 * står, så man märker när man passerat gränsen. Visas i dagväljaren och i
 * stadsplattans dagchip.
 *
 * null = inget märke (idag och de sex närmaste dagarna).
 */
export function veckorFramEtikett(dagOffset: number): string | null {
    if (!Number.isFinite(dagOffset) || dagOffset < 7) return null;
    return `${Math.floor(dagOffset / 7)}v+`;
}
