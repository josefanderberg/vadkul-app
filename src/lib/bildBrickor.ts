/**
 * BILDBRICKORNA (josefanderberg/VADKUL#443, Josef 9/12: "ser inga
 * bildeventmarkörer"). Port av webbens bildbrickor:
 *  - apps/web/src/components/v2/v2MapBrickPhoto.ts: photosAtZoom (#411),
 *    isOpenBrick (#383/#389), soonPhotoEvent (multibrickans bild);
 *  - apps/web/src/components/v2/v2MapDayPicks.ts: pickDayOpenIds (#393);
 *  - apps/web/src/components/v2/v2MapLabel.ts: labelTimeLeft soon (#270).
 *
 * En bricka är ÖPPEN och visar eventets bild när eventet pågår eller börjar
 * inom 2 h (idag), eller - när kartan visar en annan dag än idag - när det är
 * 🔥-populärt eller bland de högst rankade i kartans bild (upp till fem, de
 * populära inräknade). Bara från stadszoom (13): utzoomat är det vanliga
 * symbolbrickor. Den valda brickan har alltid sin bild (lib/valdBild).
 *
 * Appens brickor är förbakade bilder, så bilden ritas som en vy på kartan
 * ovanpå GL-brickan (components/BildBricka), som den valda (#418). Ren modul.
 */
import type { AppFeedEvent, LatLng } from '@vadkul/kontrakt';
import { valdBildKällor } from './valdBild';
import { platsNyckel, type Ruta } from './vy';

/** Webbens PHOTO_BRICK_MIN_ZOOM (= LABEL_TITLE_MIN_ZOOM, #411). */
export const BILDBRICKA_MIN_ZOOM = 13;
/** Webbens LABEL_TIME_SOON_MS: "snart" = börjar inom 2 h. */
export const SNART_MS = 2 * 60 * 60_000;
/** Webbens LABEL_TIME_ONGOING_MS: "pågår" en timme efter start. */
export const PÅGÅR_MS = 60 * 60_000;
/** Webbens DAY_PICKS_MAX (#393): så många i bild får rangen att öppna dem. */
export const DAG_URVAL_MAX = 5;
/** Webbens POP_FALLBACK_SCORE: populära utan rangpoäng räknas som på ribban. */
const POP_RESERV = 40;
/**
 * Högst så många bildbrickor samtidigt, närmast kartans mitt. Webben har
 * inget tak (GL-bilder), men här är varje bildbricka en egen vy på kartan
 * med en bild att ladda - Stockholm har 20-75 populära en vanlig dag.
 */
export const BILDBRICKOR_MAX = 12;

/** Webbens OpenOnDay: false = idag (bara snart-regeln), annars de populära
 *  plus de valda id:na. */
export type ÖppnaPåDagen = false | ReadonlySet<string>;

export function bilderVidZoom(zoom: number | null | undefined): boolean {
    return typeof zoom === 'number' && Number.isFinite(zoom) && zoom >= BILDBRICKA_MIN_ZOOM;
}

/** Webbens labelTimeLeft(...).soon: pågår (till en timme efter start) eller
 *  börjar inom 2 h. Event utan klockslag är aldrig snart. */
export function ärSnart(e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime'>, nuMs: number): boolean {
    if (e.hasSpecificTime === false) return false;
    const start = Date.parse(e.time);
    if (!Number.isFinite(start)) return false;
    const kvar = start - nuMs;
    if (kvar <= 0) return nuMs < start + PÅGÅR_MS;
    return kvar <= SNART_MS;
}

/** Webbens isOpenOnDay: populära alltid, valda id:n också - bara på andra dagar. */
export function öppenPåDagen(e: Pick<AppFeedEvent, 'id' | 'pop'>, öppna: ÖppnaPåDagen): boolean {
    if (öppna === false) return false;
    return e.pop === true || öppna.has(e.id);
}

/** Webbens isOpenBrick. */
export function ärÖppen(e: Pick<AppFeedEvent, 'id' | 'pop' | 'time' | 'hasSpecificTime'>, nuMs: number, öppna: ÖppnaPåDagen): boolean {
    return ärSnart(e, nuMs) || öppenPåDagen(e, öppna);
}

/** Webbens dayRankOf: rangpoängen (appflödets rs = ps ?? rs), populära utan
 *  poäng på ribban, annars inte med. */
export function dagRang(e: Pick<AppFeedEvent, 'pop' | 'rs'>): number | undefined {
    if (typeof e.rs === 'number' && Number.isFinite(e.rs)) return e.rs;
    return e.pop === true ? POP_RESERV : undefined;
}

/**
 * Webbens pickDayOpenIds: id:na för de högst rankade eventen inom rutan,
 * högst `max`, bästa först. Lika rang: tidigast först, sedan id. Utan ruta
 * väljs inget. `hoppa` = passerade.
 */
export function dagensBästa(
    events: Iterable<AppFeedEvent>,
    ruta: Ruta | null,
    max = DAG_URVAL_MAX,
    hoppa: (e: AppFeedEvent) => boolean = () => false,
): string[] {
    if (!ruta || max <= 0) return [];
    const [w, s, ö, n] = ruta;
    const rankade: { id: string; rang: number; t: number }[] = [];
    const sedda = new Set<string>();
    for (const e of events) {
        if (sedda.has(e.id)) continue;
        const rang = dagRang(e);
        if (rang === undefined) continue;
        if (!Number.isFinite(e.lat) || !Number.isFinite(e.lng)) continue;
        if (e.lat < s || e.lat > n || e.lng < w || e.lng > ö || hoppa(e)) continue;
        sedda.add(e.id);
        const t = Date.parse(e.time);
        rankade.push({ id: e.id, rang, t: Number.isFinite(t) ? t : Number.POSITIVE_INFINITY });
    }
    rankade.sort((a, b) => b.rang - a.rang || a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return rankade.slice(0, max).map(r => r.id);
}

/**
 * Webbens soonPhotoEvent: det första eventet i platsens hög (högens ordning)
 * som är öppet, inte har varit och har en bild att visa. undefined = brickan
 * står som symbolbricka.
 */
export function bildEvent<T extends AppFeedEvent>(
    grupp: readonly T[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
    harVarit: (e: T) => boolean = () => false,
): T | undefined {
    return grupp.find(e => !harVarit(e) && ärÖppen(e, nuMs, öppna) && valdBildKällor(e.img) !== null);
}

/**
 * Platsens hög för en bricka: brickans id är platsens representant, och
 * högen är alla event på samma plats (lib/vy.platsNyckel) i tidsordning -
 * samma gruppering som brickorna (lib/kartlager.byggBrickor).
 */
export function högPerBricka<T extends AppFeedEvent>(events: readonly T[]): (id: string) => readonly T[] {
    const perId = new Map<string, T>();
    const perPlats = new Map<string, T[]>();
    for (const e of events) {
        perId.set(e.id, e);
        const k = platsNyckel(e);
        const g = perPlats.get(k);
        if (g) g.push(e); else perPlats.set(k, [e]);
    }
    for (const g of perPlats.values()) g.sort((a, b) => Date.parse(a.time) - Date.parse(b.time) || (a.id < b.id ? -1 : 1));
    return id => {
        const rep = perId.get(id);
        return rep ? perPlats.get(platsNyckel(rep)) ?? [rep] : [];
    };
}

export interface BildPlats<T> {
    /** Brickans id (platsens representant) - nyckeln på kartan. */
    nyckel: string;
    lngLat: [number, number];
    /** Eventet vars bild brickan visar - trycket öppnar det. */
    event: T;
    /** Platsens antal event ("+N"). */
    antal: number;
}

/**
 * Bildbrickorna bland de tända brickorna: de med ett öppet event med bild,
 * utom den valda platsen (den har sin egen stora bild), närmast `mitt`
 * först, högst `max`. `grupp` ger platsens hög för en bricka.
 */
export function väljBildPlatser<T extends AppFeedEvent>(
    brickor: readonly { id: string; lngLat: [number, number]; antal: number }[],
    grupp: (id: string) => readonly T[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
    opts: { valdId?: string | null; mitt?: LatLng | null; max?: number; harVarit?: (e: T) => boolean } = {},
): BildPlats<T>[] {
    const ut: (BildPlats<T> & { d: number })[] = [];
    const sedda = new Set<string>();
    for (const b of brickor) {
        if (sedda.has(b.id) || b.id === opts.valdId) continue;
        sedda.add(b.id);
        const event = bildEvent(grupp(b.id), nuMs, öppna, opts.harVarit);
        if (!event) continue;
        const [lng, lat] = b.lngLat;
        const d = opts.mitt ? (lat - opts.mitt.lat) ** 2 + ((lng - opts.mitt.lng) * Math.cos((lat * Math.PI) / 180)) ** 2 : 0;
        ut.push({ nyckel: b.id, lngLat: b.lngLat, event, antal: b.antal, d });
    }
    ut.sort((a, b) => a.d - b.d || (a.nyckel < b.nyckel ? -1 : a.nyckel > b.nyckel ? 1 : 0));
    return ut.slice(0, opts.max ?? BILDBRICKOR_MAX).map(({ d: _d, ...p }) => p);
}
