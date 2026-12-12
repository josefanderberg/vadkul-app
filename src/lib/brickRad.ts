/**
 * TIDSRADEN UNDER TITLARNA (josefanderberg/VADKUL#446) - port av webbens
 * labelTimeWithInfo + labelInfoRow i apps/web/src/components/v2/v2MapLabel.ts
 * för brickor UTAN bild (bildbrickans etikett: lib/bildEtikett):
 *  - #270 (Josef 22/11: "alla event som vi visar ... visa hur lång tid om det
 *    är inom 5h"): "om 3 h" som ljusgrå text för det som börjar om 2-5 h;
 *  - #383/#425 (Josef 9/12: "så är det någon utan bild så ska det inte vara
 *    bara i gul text. utan den med gul bakgrund ... och gratis ska också
 *    vara i en chip"): det som pågår eller börjar inom 2 h får tiden som GUL
 *    CHIP, Gratis som GRÖN CHIP och sedan bara ett pris som inte är gratis -
 *    brickor utan bild visar inte arrangören;
 *  - #389/#393: de populära och de bästa i bild får klockslaget som chip
 *    (på andra dagar, och sedan VADKUL#449 även idag när de inte börjar
 *    snart).
 * Chipen är förbakade bilder (scripts/baka-chip.mjs, lib/chipBilder.generated;
 * texterna i lib/chipTexter.generated)
 * som titellagren sätter in i texten (components/KartBrickor). Ett klockslag
 * utanför femminuterssteget har ingen bild och står som gul text. Ren modul.
 */
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { CHIP_TEXTER } from './chipTexter.generated';
import { klockslag, tidKvar } from './bildEtikett';
import { öppenPåDagen, type ÖppnaPåDagen } from './bildBrickor';
import { normaliseraPris } from './skapaEvent';

/** Webbens CHIP_NONE_IMAGE: bildplatsen i texten när det inte finns något chip. */
export const CHIP_INGEN = 'chip:none';
export const CHIP_GRATIS = 'chip:gratis';
/** Webbens chipTimeImageId. */
export const chipId = (text: string) => `chip:t:${text}`;

/** Hårt mellanslag: raden bryts aldrig (webbens #419). */
const NBSP = ' ';

export interface BrickRad {
    /** Tidschipets bild-id, eller CHIP_INGEN. */
    chip: string;
    /** Tidschipets text ("om 45 min", "19:00"), eller tom - tidsraden som
     *  TEXT i titlarna (VADKUL#454: chipen som bilder i texten laggade). */
    chipText: string;
    /** Gratis-chipets bild-id, eller CHIP_INGEN. */
    gratisChip: string;
    /** Texten efter chipen (priset, eller tiden när den inte har något chip). */
    rad: string;
    /** Texten är varm gul (ett klockslag utan chip-bild). */
    radGul: boolean;
    /** Brickan har en rad under titeln - då bara raka titellägen (#415). */
    harRad: boolean;
}

export const INGEN_RAD: BrickRad = { chip: CHIP_INGEN, chipText: '', gratisChip: CHIP_INGEN, rad: '', radGul: false, harRad: false };

export function brickRad(
    e: Pick<AppFeedEvent, 'id' | 'pop' | 'time' | 'hasSpecificTime' | 'price'>,
    nuMs: number,
    öppna: ÖppnaPåDagen = false,
): BrickRad {
    const tid = tidKvar(e, nuMs);
    const populär = !tid?.snart && öppenPåDagen(e, öppna);
    if (!tid?.snart && !populär) {
        // "om 3 h": ljusgrå text, ingen chip och ingen info (#270).
        return tid ? { ...INGEN_RAD, rad: tid.text.replace(/ /g, NBSP), harRad: true } : INGEN_RAD;
    }
    const chipText = populär ? klockslag(e) : tid!.text;
    const pris = normaliseraPris(e.price) ?? '';
    const gratis = pris === 'Gratis';
    const efter = gratis ? '' : pris.replace(/ /g, NBSP);
    const harBild = !!chipText && CHIP_TEXTER.has(chipText);
    const delar = [harBild ? '' : chipText.replace(/ /g, NBSP), efter].filter(Boolean);
    const harChip = harBild || gratis;
    const rad = delar.join(`${NBSP}·${NBSP}`);
    if (!harChip && !rad) return INGEN_RAD;
    return {
        chip: harBild ? chipId(chipText) : CHIP_INGEN,
        chipText: harBild ? chipText : '',
        gratisChip: gratis ? CHIP_GRATIS : CHIP_INGEN,
        // Luft mellan chipen och texten efter.
        rad: harChip && rad ? `${NBSP}${rad}` : rad,
        radGul: !harBild && !!chipText,
        harRad: true,
    };
}

/**
 * DEN VALDAS INFORAD (#377, webbens selectedPinInfo, Josef 8/12: "när man
 * klickat på ett event så ska det stå tid, arrangör, och om det kostar"):
 * "19:00 · Arrangör · 420 kr" eller "Gratis". Delar som saknas faller bort;
 * kategorin fylls aldrig i som arrangör.
 */
export function valdInfo(e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime' | 'hostName' | 'price'>): string {
    const värd = (e.hostName ?? '').replace(/\s+/g, ' ').trim();
    const pris = normaliseraPris(e.price) ?? '';
    return [klockslag(e), värd, pris].filter(Boolean).join(' · ');
}
