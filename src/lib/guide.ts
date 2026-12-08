/**
 * Guiden på kartan (josefanderberg/VADKUL#384, Josef 8/12 2026: "ett annat typ
 * av intro för första gången användare. Alltså där vi visar var användaren ska
 * klicka för att hitta allt. det kan vara med text men också med ljud. typ som
 * vi har i herotagz"). Förebilden är herotagz startguide (SpaceTour): allt
 * tonas ner utom knappen som förklaras, en ram pulserar runt den, rutan med
 * texten står på andra halvan av skärmen och en röst läser texten.
 *
 * Den här filen är REN (ingen React, inga importer): stegen, textavtrycket som
 * röstfilerna heter efter och geometrin för nertoningen. Inspelningsskriptet
 * (scripts/guiderost.mjs) läser stegen och avtrycket HÄRIFRÅN, så ändra inte
 * det ena utan det andra. components/Guide ritar, lib/guideMal mäter
 * knapparna och lib/guideRost spelar rösten.
 */

/** Knapparna guiden kan peka på. Varje id märks med `guideMål(id)` där knappen ritas. */
export type GuideMålId = 'plattan' | 'sök' | 'profil' | 'dagväljaren' | 'skapa' | 'guideKnapp';

export interface GuideSteg {
    id: string;
    /** Knappen steget pekar på. null = inget hål, kartan syns svagt nertonad. */
    mål: GuideMålId | null;
    text: string;
}

/**
 * Stegen i ordning. En text som ändras behöver spelas in igen
 * (`node scripts/guiderost.mjs`) - tills dess är steget tyst.
 * Inga tankstreck i texterna: rösten läser dem konstigt och Josef vill inte ha dem.
 */
export const GUIDE_STEG: readonly GuideSteg[] = [
    {
        id: 'karta',
        mål: null,
        text: 'Hej och välkommen till VADKUL! Varje bricka på kartan är något kul som händer. Tryck på en bricka, så öppnas eventet.',
    },
    {
        id: 'plattan',
        mål: 'plattan',
        text: 'Här står orten och dagen som kartan visar. Tryck här, så ser du allt som händer i staden.',
    },
    {
        id: 'sök',
        mål: 'sök',
        text: 'Sök hittar event, platser och orter. Där väljer du också kategorier, så visar kartan det du gillar.',
    },
    {
        id: 'profil',
        mål: 'profil',
        text: 'I profilen hittar du dina sparade event, dina vänner och inställningarna.',
    },
    {
        id: 'dagväljaren',
        mål: 'dagväljaren',
        text: 'Här byter du dag. Pilarna stegar en dag i taget och kalendern väljer ett datum. Tryck i mitten för att växla mellan dagen och hela veckan.',
    },
    {
        id: 'skapa',
        mål: 'skapa',
        text: 'Plusset lägger till ett event. Ordnar du något, eller vet du om något kul som inte syns här? Lägg till det!',
    },
    {
        id: 'guideKnapp',
        mål: 'guideKnapp',
        text: 'Vill du se guiden igen trycker du på frågetecknet här nere. Nu kör vi, ha det kul!',
    },
];

/** Alla mål som stegen pekar på, för mätningen när guiden öppnas. */
export const GUIDE_MÅL: readonly GuideMålId[] = GUIDE_STEG.flatMap(s => (s.mål ? [s.mål] : []));

/** Stegen som går att visa: de utan mål och de vars knapp syns. En knapp som inte
 *  ritas (eller har storleken noll) hoppas över i stället för att peka på tomma luften. */
export function guideStegFör(synliga: ReadonlySet<GuideMålId>, steg: readonly GuideSteg[] = GUIDE_STEG): GuideSteg[] {
    return steg.filter(s => s.mål === null || synliga.has(s.mål));
}

/**
 * Textens avtryck: FNV-1a (32 bitar) över textens UTF-16-tecken, som 8
 * hextecken. Röstfilen heter `rost-<avtryck>.mp3`, så en ändrad text har
 * ingen fil förrän den spelats in igen - då är steget tyst i stället för att
 * läsa upp fel mening. Inspelningsskriptet räknar med SAMMA funktion.
 */
export function textAvtryck(text: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
}

/** En rektangel i skärmens punkter, origo uppe till vänster. */
export interface Rekt {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** Luften mellan knappen och hålets kant. */
export const HÅL_LUFT = 6;

/** Hålet runt knappen: knappen plus luft, klippt mot skärmen. */
export function hålRunt(mål: Rekt, bredd: number, höjd: number, luft = HÅL_LUFT): Rekt {
    const x0 = Math.max(0, mål.x - luft);
    const y0 = Math.max(0, mål.y - luft);
    const x1 = Math.min(bredd, mål.x + mål.w + luft);
    const y1 = Math.min(höjd, mål.y + mål.h + luft);
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
}

/**
 * Nertoningen runt hålet som fyra rutor: ovanför och under över hela bredden,
 * vänster och höger i hålets höjd. Appen har ingen SVG-modul (en ny native-
 * modul går inte ut som OTA), så hålet ritas med vanliga vyer. Rutor med
 * storleken noll tas bort.
 */
export function dimRutor(hål: Rekt, bredd: number, höjd: number): Rekt[] {
    return [
        { x: 0, y: 0, w: bredd, h: hål.y },
        { x: 0, y: hål.y + hål.h, w: bredd, h: höjd - hål.y - hål.h },
        { x: 0, y: hål.y, w: hål.x, h: hål.h },
        { x: hål.x + hål.w, y: hål.y, w: bredd - hål.x - hål.w, h: hål.h },
    ].filter(r => r.w > 0 && r.h > 0);
}

/** Står textrutan nere? Ja när knappen sitter på övre halvan (profil, plattan,
 *  sök) eller steget saknar knapp; annars står den uppe, så den aldrig täcker
 *  knappen den pratar om. */
export function rutanNere(mål: Rekt | null, höjd: number): boolean {
    if (!mål) return true;
    return mål.y + mål.h / 2 < höjd / 2;
}
