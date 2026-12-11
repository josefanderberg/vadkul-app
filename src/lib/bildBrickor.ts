/**
 * BILDBRICKORNA (josefanderberg/VADKUL#443, Josef 9/12: "ser inga
 * bildeventmarkörer"). Port av webbens bildbrickor:
 *  - apps/web/src/components/v2/v2MapBrickPhoto.ts: photosAtZoom (#411),
 *    isOpenBrick (#383/#389), soonPhotoEvent (multibrickans bild);
 *  - apps/web/src/components/v2/v2MapDayPicks.ts: pickDayOpenIds (#393);
 *  - apps/web/src/components/v2/v2MapLabel.ts: labelTimeLeft soon (#270).
 *
 * En bricka är ÖPPEN och visar eventets bild när eventet pågår eller börjar
 * inom 2 h, eller när det är 🔥-populärt eller bland de högst rankade i
 * kartans bild (upp till fem, de populära inräknade) - på andra dagar, och
 * sedan VADKUL#449 även idag (Josef 11/12: "det funkar ju inte nu när man är
 * på idag"). Bara från stadszoom (13): utzoomat är det vanliga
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

/** Webbens OpenOnDay: false = bara snart-regeln, annars de populära plus de
 *  valda id:na. Kartan skickar alltid mängden (VADKUL#449). */
export type ÖppnaPåDagen = false | ReadonlySet<string>;

/**
 * Bara de populära öppna (en tom mängd): platserna för HELA landet byggs med
 * den, så att de inte beror på kartans ruta (VADKUL#454). De bästa i bild
 * läggs på de tända brickorna efteråt (lib/kartlager.medDagensBästa).
 */
export const BARA_POPULÄRA: ÖppnaPåDagen = new Set<string>();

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

/** Webbens isOpenOnDay: populära alltid, valda id:n också. */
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

/** Webbens PHOTO_CAROUSEL_MAX: högst så många bilder bläddrar en hög mellan. */
export const BILDHÖG_MAX = 12;
/** Webbens PHOTO_CYCLE_STEP_MS och PHOTO_FADE_MS (#392/#410): en bild står
 *  4 s och tonas över på 0,8 s. */
export const BILD_STEG_MS = 4000;
export const BILD_TONING_MS = 800;

/**
 * Webbens soonPhotoEvents: ALLA event i platsens hög (högens ordning) som är
 * öppna, inte har varit och har en bild att visa - två med samma omslag
 * räknas som ett. Det första är brickans ansikte; fler än ett växlar i
 * brickan (#410). Tom = brickan står som symbolbricka.
 */
export function bildEvents<T extends AppFeedEvent>(
    grupp: readonly T[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
    harVarit: (e: T) => boolean = () => false,
): T[] {
    const sedda = new Set<string>();
    const ut: T[] = [];
    for (const e of grupp) {
        if (harVarit(e) || !ärÖppen(e, nuMs, öppna)) continue;
        const k = valdBildKällor(e.img);
        if (!k || sedda.has(k.bild)) continue;
        sedda.add(k.bild);
        ut.push(e);
    }
    return ut;
}

/** Webbens soonPhotoEvent: det första av bildEvents. */
export function bildEvent<T extends AppFeedEvent>(
    grupp: readonly T[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
    harVarit: (e: T) => boolean = () => false,
): T | undefined {
    return bildEvents(grupp, nuMs, öppna, harVarit)[0];
}

/**
 * Webbens photoMergeRank: fler öppna bilder i högen först, sedan populära,
 * sedan pipelinens poäng.
 */
export function högRang(antalÖppna: number, pop: boolean, rang?: number): number {
    const poäng = typeof rang === 'number' && Number.isFinite(rang) ? Math.max(0, Math.min(rang, 99_999)) : 0;
    return antalÖppna * 1_000_000 + (pop ? 100_000 : 0) + poäng;
}

/**
 * Sammanslagningens radie i punkter (#445, webbens PHOTO_MERGE_RADIUS): två
 * bildbrickor närmare än droppens bredd täcker varandra. Droppen är lika
 * bred som den valda symbolbrickan (lib/valdBild.BILDBRICKA_S, 80 pt).
 */
export const BILDHÖG_RADIE = 80;

/** Webbens worldPx: punkten i världspunkter vid `zoom` (MapLibres 512-rutor;
 *  på telefonen är en världspunkt en skärmpunkt). */
export function världsPunkt(lat: number, lng: number, zoom: number): { x: number; y: number } {
    const storlek = 512 * Math.pow(2, zoom);
    const s = Math.max(-0.9999, Math.min(0.9999, Math.sin((lat * Math.PI) / 180)));
    return {
        x: ((lng + 180) / 360) * storlek,
        y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * storlek,
    };
}

/**
 * Webbens photoMergeClusters (#399): ledarens nyckel -> grannarnas nycklar
 * (i rangordning), bara högar med minst en granne. Girigt i rangordning:
 * varje bildbricka går med i den närmaste ledaren inom `radie` (punkter),
 * annars blir den själv ledare. Räknas i världspunkter vid zoomen, så
 * högarna ändras bara när man zoomar, aldrig när man panorerar.
 */
export function slåIhopHögar(
    kandidater: readonly { nyckel: string; lat: number; lng: number; rang: number }[],
    zoom: number,
    radie: number,
): Map<string, string[]> {
    const ordning = [...kandidater].sort((a, b) => b.rang - a.rang || (a.nyckel < b.nyckel ? -1 : a.nyckel > b.nyckel ? 1 : 0));
    const ledare: { nyckel: string; x: number; y: number; grannar: string[] }[] = [];
    const r2 = radie * radie;
    for (const k of ordning) {
        if (!Number.isFinite(k.lat) || !Number.isFinite(k.lng)) continue;
        const p = världsPunkt(k.lat, k.lng, zoom);
        let bäst = -1;
        let bästD = Infinity;
        for (let i = 0; i < ledare.length; i++) {
            const dx = ledare[i].x - p.x;
            const dy = ledare[i].y - p.y;
            const d = dx * dx + dy * dy;
            if (d <= r2 && d < bästD) { bäst = i; bästD = d; }
        }
        if (bäst >= 0) ledare[bäst].grannar.push(k.nyckel);
        else ledare.push({ nyckel: k.nyckel, x: p.x, y: p.y, grannar: [] });
    }
    const ut = new Map<string, string[]>();
    for (const l of ledare) if (l.grannar.length) ut.set(l.nyckel, l.grannar);
    return ut;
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
    /** Eventet vars bild brickan visar först - trycket öppnar det som syns. */
    event: T;
    /** Alla öppna event med bild i högen (högst BILDHÖG_MAX) - fler än ett
     *  växlar i brickan (#410), även grannarnas när högar slagits ihop (#399). */
    events: T[];
    /** Högens antal event ("+N"), grannarnas inräknade. */
    antal: number;
}

/**
 * Bildbrickorna bland de tända brickorna: de med öppna event med bild, utom
 * den valda platsen (den har sin egen stora bild). Med `zoom` och `radie`
 * slås bildbrickor som täcker varandra ihop till en hög på ledarens plats
 * (#399): grannarnas bilder följer med i växlingen och deras antal i "+N".
 * Sist närmast `mitt` först, högst `max`. `grupp` ger platsens hög.
 */
export function väljBildPlatser<T extends AppFeedEvent>(
    brickor: readonly { id: string; lngLat: [number, number]; antal: number }[],
    grupp: (id: string) => readonly T[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
    opts: { valdId?: string | null; mitt?: LatLng | null; max?: number; harVarit?: (e: T) => boolean; zoom?: number | null; radie?: number } = {},
): BildPlats<T>[] {
    const alla: (BildPlats<T> & { rang: number })[] = [];
    const sedda = new Set<string>();
    for (const b of brickor) {
        if (sedda.has(b.id) || b.id === opts.valdId) continue;
        sedda.add(b.id);
        const events = bildEvents(grupp(b.id), nuMs, öppna, opts.harVarit);
        if (events.length === 0) continue;
        const pop = events.some(e => e.pop === true);
        const poäng = Math.max(0, ...events.map(e => (typeof e.rs === 'number' ? e.rs : 0)));
        alla.push({ nyckel: b.id, lngLat: b.lngLat, event: events[0], events: events.slice(0, BILDHÖG_MAX), antal: b.antal, rang: högRang(events.length, pop, poäng) });
    }
    let platser = alla;
    if (typeof opts.zoom === 'number' && Number.isFinite(opts.zoom) && (opts.radie ?? 0) > 0 && alla.length > 1) {
        const högar = slåIhopHögar(
            alla.map(p => ({ nyckel: p.nyckel, lat: p.lngLat[1], lng: p.lngLat[0], rang: p.rang })),
            opts.zoom,
            opts.radie!,
        );
        if (högar.size > 0) {
            const perNyckel = new Map(alla.map(p => [p.nyckel, p]));
            const grannar = new Set([...högar.values()].flat());
            platser = alla.filter(p => !grannar.has(p.nyckel)).map(p => {
                const g = högar.get(p.nyckel);
                if (!g) return p;
                const medlemmar = g.map(n => perNyckel.get(n)!).filter(Boolean);
                const events = [...p.events, ...medlemmar.flatMap(m => m.events)];
                const unika = events.filter((e, i) => events.findIndex(x => x.img === e.img) === i);
                return {
                    ...p,
                    events: unika.slice(0, BILDHÖG_MAX),
                    antal: p.antal + medlemmar.reduce((n, m) => n + m.antal, 0),
                };
            });
        }
    }
    const avstånd = (p: BildPlats<T>) => {
        if (!opts.mitt) return 0;
        const [lng, lat] = p.lngLat;
        return (lat - opts.mitt.lat) ** 2 + ((lng - opts.mitt.lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    };
    return [...platser]
        .sort((a, b) => avstånd(a) - avstånd(b) || (a.nyckel < b.nyckel ? -1 : a.nyckel > b.nyckel ? 1 : 0))
        .slice(0, opts.max ?? BILDBRICKOR_MAX)
        .map(({ rang: _rang, ...p }) => p);
}
