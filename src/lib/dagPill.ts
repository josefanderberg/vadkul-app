/**
 * DAGPILLEN OVANFÖR DET UPPDRAGNA KORTET (josefanderberg/VADKUL#444, webbens
 * #440, Josef 9/12: "när vi drar upp eventkortet så man inte kan se
 * dagsväljaren där nere. kan vi göra så man kan byta dag eller ifrån dag och
 * vecka där uppe"). Port av webbens apps/web/src/utils/dayPill.ts: pillen står
 * i raden med Nästa, så etiketterna är korta. Ren modul.
 */
const MÅNADER = ['jan', 'feb', 'mars', 'apr', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec'];
const VECKODAGAR = ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'];

function plusDagar(idag: Date, offset: number): Date {
    const d = new Date(idag);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
}

/** Webbens dayPillLabel: Idag, Imorgon, veckodagen inom en vecka, annars
 *  datumet ("20 dec"). */
export function dagPillEtikett(offset: number, idag: Date = new Date()): string {
    if (offset <= 0) return 'Idag';
    if (offset === 1) return 'Imorgon';
    const d = plusDagar(idag, offset);
    if (offset <= 6) return VECKODAGAR[d.getDay()];
    return `${d.getDate()} ${MÅNADER[d.getMonth()]}`;
}

/** Webbens weekPillLabel: "Veckan" när den börjar idag, annars spannet
 *  ("14-20 dec", över ett månadsskifte "29 dec-4 jan"). */
export function veckaPillEtikett(offset: number, dagar = 7, idag: Date = new Date()): string {
    if (offset <= 0 && dagar === 7) return 'Veckan';
    const start = plusDagar(idag, Math.max(0, offset));
    const slut = plusDagar(idag, Math.max(0, offset) + Math.max(1, dagar) - 1);
    if (start.getMonth() === slut.getMonth()) return `${start.getDate()}-${slut.getDate()} ${MÅNADER[slut.getMonth()]}`;
    return `${start.getDate()} ${MÅNADER[start.getMonth()]}-${slut.getDate()} ${MÅNADER[slut.getMonth()]}`;
}

/** Webbens heightVh > 50: pillen tar över när arket står över halva skärmen
 *  och täcker dagväljaren i botten. */
export function dagPillPå(arkHöjd: number, fönsterHöjd: number): boolean {
    return fönsterHöjd > 0 && arkHöjd > fönsterHöjd * 0.5;
}
