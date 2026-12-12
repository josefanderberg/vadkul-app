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
 *
 * TIDSRADEN SOM TEXT (VADKUL#454, Josef 12/12 efter felsökningspanelen: "Det
 * är Chip i titlarna som är felet. Slår jag av det så går det perfekt
 * igen"). Chipen som BILDER i titeltexten (TITEL_TEXT) gjorde att kartan
 * laggade vid varje zoom på iPhone: MapLibre Native måste hämta bilderna till
 * varje kartbit och varje zoomsteg för text med bilder, och appens MapLibre
 * läser in bilderna en och en när de saknas. Kartan ritar därför raden som
 * färgad text (TITEL_TEXT_SOM_TEXT): tiden varmt gul, Gratis grön, priset
 * ljusgrått - samma information utan bilder i texten. Bildchipen finns kvar
 * bakom felsökningens brytare "Chip som bilder" (lib/felsokning).
 */
import { bySideExpression } from '@vadkul/kontrakt';
import { ETIKETT_LÄGEN } from './etikettLagen';

/** Passerade grupper får ingen text (en etikett över en släckt bricka svävar). */
export const ETIKETT_FILTER: unknown[] = ['!', ['get', 'past']];

/**
 * INGEN KARTTITEL FÖR FOTOBRICKOR (VADKUL#454, Josef 12/12: "Den får även
 * dubbla titlar ibland"). En bildbricka har sin titel i vyn
 * (components/BildBricka), och platsens vanliga titel skulle bara vika för
 * krockytan - men titellagrets första läge får stå även när spärren krockar,
 * så när bildetiketten stod ovanför eller vid sidan kom platsens titel med
 * under spetsen också. Brickorna som är bildbrickor bär `utanTitel`
 * (medUtanTitel) och titlarna och kategorin hoppar över dem.
 */
export const UTAN_TITEL_FILTER: unknown[] = ['!', ['to-boolean', ['get', 'utanTitel']]];

/** Kategorireservens filter: tända och inte bildbrickor. */
export const KATEGORI_FILTER: unknown[] = ['all', ETIKETT_FILTER, UTAN_TITEL_FILTER];

/** Brickorna med `utanTitel` för id:na som är bildbrickor. Övriga features
 *  behåller sina objekt; samma samling tillbaka när inget berörs. */
export function medUtanTitel<F extends { features: readonly { properties: { id: string } }[] }>(fc: F, ids: ReadonlySet<string>): F {
    if (ids.size === 0 || !fc.features.some(f => ids.has(f.properties.id))) return fc;
    return {
        ...fc,
        features: fc.features.map(f => (ids.has(f.properties.id) ? { ...f, properties: { ...f.properties, utanTitel: true } } : f)),
    };
}

/** Läge i i brickans ordning (#262) - kontraktets match på brickans `side`. */
export const ankareI = (i: number): unknown => bySideExpression(o => o[i][0]);

export const RAD_FÄRG = '#e2e8f0';
export const RAD_GUL = '#fde047';
export const RAD_SKALA = 0.85;
/** Gratis som grön text (VADKUL#454) - ljusare än chipets #16a34a, så den
 *  syns mot titelns mörka kontur. */
export const RAD_GRÖN = '#4ade80';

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

/** Tidsraden som TEXT, utan bilder (VADKUL#454) - se huvudkommentaren. */
export const TITEL_TEXT_SOM_TEXT: unknown[] = [
    'format',
    ['get', 'titel'], {},
    ['case', ['to-boolean', ['get', 'harRad']], '\n', ''], {},
    ['coalesce', ['get', 'chipText'], ''], { 'font-scale': RAD_SKALA, 'text-color': RAD_GUL },
    ['case', ['==', ['coalesce', ['get', 'gratisChip'], 'chip:none'], 'chip:none'], '',
        ['case', ['==', ['coalesce', ['get', 'chipText'], ''], ''], 'Gratis', ' Gratis']], { 'font-scale': RAD_SKALA, 'text-color': RAD_GRÖN },
    ['coalesce', ['get', 'rad'], ''], {
        'font-scale': RAD_SKALA,
        'text-color': ['case', ['to-boolean', ['get', 'radGul']], RAD_GUL, RAD_FÄRG],
    },
];

/** Bara titeln - felsökningens "Chip i titlarna" av (VADKUL#454). */
export const TITEL_TEXT_UTAN_RAD: unknown[] = ['get', 'titel'];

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
    UTAN_TITEL_FILTER,
    ['any', ['!', ['to-boolean', ['get', 'harRad']]], ['in', ankareI(i), RAKA]],
]);
