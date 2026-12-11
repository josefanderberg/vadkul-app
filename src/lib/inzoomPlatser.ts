/**
 * PLATSERNA PÅ BÅDA SIDOR OM ZOOM 13 (josefanderberg/VADKUL#454, Josef 11/12:
 * "Det laggar fortfarande för mycket på kartan på appen").
 *
 * Från OPT_IN_KARTA_MIN_ZOOM (13, VADKUL#386) ritar kartan även kyrkan, PRO
 * och Korpen (lib/kartFilter). Förut berodde kartans underlag på zoomen, så
 * varje gång man zoomade förbi 13 - in eller ut - byggdes HELA landets
 * platser om, och prickkällan (flera hundra kB) skickades om till den native
 * kartan. Mätt med hela flödet: 27 ms (idag) och 70 ms (veckan) i Node, alltså
 * flera hundra ms i telefonen, vid varje passage.
 *
 * Här delas underlaget en gång, oberoende av zoomen. En plats beror bara på
 * sina egna event (lib/kartlager.byggBrickor grupperar per plats), så:
 *  - `orörda`: event på platser där underlaget är detsamma på båda sidor -
 *    nästan alla. De blir samma brickor på alla zoomar.
 *  - `underBerörda` / `överBerörda`: eventen på de platser källorna ändrar,
 *    utan och med dem (källornas egna platser, och platser där de delar
 *    adress med andra).
 * Kartskärmen bygger brickor av varje del för sig och samlar dem per läge
 * (`samla`). Båda lägena får exakt samma brickor per plats som om de byggts
 * var för sig (testat) - bara ordningen mellan platserna skiljer.
 */
import type { AppEvent } from './appEvent';
import type { BrickProps } from './kartlager';
import { platsNyckel } from './vy';

type Brickor = GeoJSON.FeatureCollection<GeoJSON.Point, BrickProps>;

export interface Delning<E extends AppEvent = AppEvent> {
    /** Event på platser där underlaget är detsamma på båda sidor. */
    orörda: readonly E[];
    /** Under gränsen: eventen på de platser som källorna ändrar. */
    underBerörda: readonly E[];
    /** Från gränsen: samma platser med källorna. null = inzoom-läget inte
     *  framräknat (`över` saknas). */
    överBerörda: readonly E[] | null;
}

const INGA: readonly never[] = [];

/**
 * `under` = kartans event under gränsen, `över` = från gränsen (null = inte
 * framräknat än). Eventen jämförs som objekt - båda listorna är filter av
 * samma flöde.
 */
export function delaUnderlag<E extends AppEvent>(under: readonly E[], över: readonly E[] | null): Delning<E> {
    if (!över) return { orörda: under, underBerörda: INGA, överBerörda: null };
    if (över === under) return { orörda: under, underBerörda: INGA, överBerörda: INGA };
    // Platserna där underlaget skiljer: något event finns på bara ena sidan.
    const iUnder = new Set<E>(under);
    const iÖver = new Set<E>(över);
    const berörda = new Set<string>();
    for (const e of över) if (!iUnder.has(e)) berörda.add(platsNyckel(e));
    for (const e of under) if (!iÖver.has(e)) berörda.add(platsNyckel(e));
    if (berörda.size === 0) return { orörda: under, underBerörda: INGA, överBerörda: INGA };
    const orörda: E[] = [];
    const underBerörda: E[] = [];
    for (const e of under) (berörda.has(platsNyckel(e)) ? underBerörda : orörda).push(e);
    return { orörda, underBerörda, överBerörda: över.filter(e => berörda.has(platsNyckel(e))) };
}

/** Ett läges platser: de gemensamma och lägets egen del. */
export function samla(gemensamma: Brickor, del: Brickor): Brickor {
    if (del.features.length === 0) return gemensamma;
    return { type: 'FeatureCollection', features: [...gemensamma.features, ...del.features] };
}
