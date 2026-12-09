/**
 * Titellagrens uttryck (josefanderberg/VADKUL#446) - i en ren modul så att
 * MapLibres egen tolk kan testa dem (titelUttryck.test, som webbens
 * v2MapLabel.test). Används av components/KartBrickor.
 *
 * TIDSRADEN UNDER TITELN (lib/brickRad - webbens titleTextField,
 * #270/#383/#425): titeln, och på en egen rad tidschipet och Gratis-chipet som
 * BILDER i texten (förbakade av scripts/baka-chip.mjs) följt av priset - eller
 * "om 3 h" som ljusgrå text. Utan rad står bara titeln; chip:none är en
 * genomskinlig bild på 1 pt (webbens CHIP_NONE_IMAGE). Raden är mindre och
 * ljusgrå, ett klockslag utan bakad chip varm gul.
 *
 * BARA RAKA LÄGEN MED TIDSRAD (webbens #415, Josef 9/12: "när det står med
 * gult tid och gratis ... aldrig snett"): en bricka med rad får sin titel
 * under, höger om, vänster om eller ovanför - aldrig i de sneda lägena.
 *
 * DEN VALDAS INFORAD (#377, webbens selectedPinInfo): titeln och under den
 * "19:00 · Arrangör · 420 kr", mindre och ljusgrå.
 */
import { bySideExpression } from '@vadkul/kontrakt';
import { ETIKETT_LÄGEN } from './etikettLagen';

/** Passerade grupper får ingen text (en etikett över en släckt bricka svävar). */
export const ETIKETT_FILTER: unknown[] = ['!', ['get', 'past']];

/** Läge i i brickans ordning (#262) - kontraktets match på brickans `side`. */
export const ankareI = (i: number): unknown => bySideExpression(o => o[i][0]);

export const RAD_FÄRG = '#e2e8f0';
export const RAD_GUL = '#fde047';
export const RAD_SKALA = 0.85;

export const TITEL_TEXT: unknown[] = [
    'format',
    ['get', 'titel'], {},
    ['case', ['to-boolean', ['get', 'harRad']], '\n', ''], {},
    ['image', ['coalesce', ['get', 'chip'], 'chip:none']], {},
    ['image', ['coalesce', ['get', 'gratisChip'], 'chip:none']], {},
    ['coalesce', ['get', 'rad'], ''], {
        'font-scale': RAD_SKALA,
        'text-color': ['case', ['to-boolean', ['get', 'radGul']], RAD_GUL, RAD_FÄRG],
    },
];

export const VALD_TITEL_TEXT: unknown[] = [
    'format',
    ['get', 'titel'], {},
    ['case', ['!=', ['coalesce', ['get', 'info'], ''], ''], '\n', ''], {},
    ['coalesce', ['get', 'info'], ''], { 'font-scale': RAD_SKALA, 'text-color': RAD_FÄRG },
];

const RAKA = ['literal', ['top', 'left', 'right', 'bottom']];
/** Ett fast filter per läge - ett nytt filterobjekt vid varje rendering
 *  hade fått kartan att lägga ut titlarna på nytt. */
export const TITEL_FILTER: unknown[][] = ETIKETT_LÄGEN.map((_, i) => [
    'all',
    ETIKETT_FILTER,
    ['any', ['!', ['to-boolean', ['get', 'harRad']]], ['in', ankareI(i), RAKA]],
]);
