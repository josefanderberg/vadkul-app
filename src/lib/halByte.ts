/**
 * MOLNHÅLETS BYTE EN OCH EN (josefanderberg/VADKUL#315, webbens #309, Josef
 * 1/12: "där man klickar eller håller att de försvinner en och en snabbt på
 * det förra stället och de 10 närmsta där man är nu. så ploppar de upp 1 och
 * en snabbt också").
 *
 * Stegen är en PORT av webbens `apps/web/src/utils/cloudHoleSwap.ts`
 * (planHoleSwap): i varje steg släcks en av förra hålets brickor (den senast
 * tända först) och en av det nyas tänds (närmast först). Ändras webben ska
 * kopian följa.
 *
 * PLATSERNA är appens egna: ny data i en GeoJSON-källa får MapLibre att tona
 * in ALLA dess symboler igen (components/KartBrickor), så hålets brickor kan
 * inte ligga i en källa som skickas om i varje steg - då blinkar hela hålet
 * tio gånger. I stället har hålet HÅL_PLATSER små källor med en bricka var.
 * Ett steg ändrar bara den källa där brickan släcks och tänds; de som står
 * kvar behåller sin plats och rörs aldrig.
 */
import { CLOUD_REVEAL_MAX } from '@vadkul/kontrakt';

/** Tid mellan två steg (ms) - webbens CLOUD_HOLE_STEP_MS. */
export const HÅL_STEG_MS = 40;
/** Så många småkällor hålet har - lika många som det tänder som mest. */
export const HÅL_PLATSER = CLOUD_REVEAL_MAX;

export interface HålSteg {
    /** Förra hålets bricka som släcks i steget. */
    bort: string | null;
    /** Nya hålets bricka som tänds i steget. */
    in: string | null;
}

export interface HålLäge {
    /** Vilken bricka (id) varje småkälla visar, null = tom. */
    platser: readonly (string | null)[];
    /** De visade i den ordning de tändes. */
    ordning: readonly string[];
}

export const TOMT_HÅL: HålLäge = { platser: Array(HÅL_PLATSER).fill(null), ordning: [] };

/** Stegen från det som visas nu till `mål` (närmast först). */
export function planeraHålByte(läge: HålLäge, mål: readonly string[]): HålSteg[] {
    const målSet = new Set(mål);
    const visade = new Set(läge.ordning);
    const bort: string[] = [];
    for (let i = läge.ordning.length - 1; i >= 0; i--) {
        if (!målSet.has(läge.ordning[i])) bort.push(läge.ordning[i]);
    }
    const in_ = mål.filter(k => !visade.has(k));
    const steg: HålSteg[] = [];
    for (let i = 0; i < Math.max(bort.length, in_.length); i++) {
        steg.push({ bort: bort[i] ?? null, in: in_[i] ?? null });
    }
    return steg;
}

/** Ett steg: `bort` töms ur sin plats, `in` tar första lediga (gärna den nyss tömda). */
export function stegaHål(läge: HålLäge, steg: HålSteg): HålLäge {
    const platser = [...läge.platser];
    let ordning = [...läge.ordning];
    if (steg.bort) {
        const i = platser.indexOf(steg.bort);
        if (i >= 0) platser[i] = null;
        ordning = ordning.filter(k => k !== steg.bort);
    }
    if (steg.in && !ordning.includes(steg.in)) {
        const ledig = platser.indexOf(null);
        // Fullt (ska inte hända - varje steg tömmer innan det tänder): hoppa över.
        if (ledig >= 0) {
            platser[ledig] = steg.in;
            ordning.push(steg.in);
        }
    }
    return { platser, ordning };
}

/** Direktbyte (ny data, minskad rörelse): de som står kvar behåller sin plats. */
export function hålDirekt(läge: HålLäge, mål: readonly string[]): HålLäge {
    const målSet = new Set(mål.slice(0, HÅL_PLATSER));
    const platser = läge.platser.map(k => (k != null && målSet.has(k) ? k : null));
    const ordning = läge.ordning.filter(k => målSet.has(k));
    for (const k of målSet) {
        if (ordning.includes(k)) continue;
        const ledig = platser.indexOf(null);
        if (ledig < 0) break;
        platser[ledig] = k;
        ordning.push(k);
    }
    return { platser, ordning };
}
