/**
 * VAR BILDBRICKANS ETIKETT STÅR (josefanderberg/VADKUL#446, webbens #406,
 * Josef 9/12: "den ska ju inte bara vara nedanför. utan den ska vara där det
 * får plats bäst. ovan, under, höger eller vänster. Nu hamnar den bakom en
 * annan bildeventmarkör så man ser inte texten"). Port av webbens
 * photoLabelPlacements + stickyPhotoAnchors (v2MapLabel): bara de fyra RAKA
 * lägena, i sidans ordning (#262: under först, sedan inåt mot mitten, utåt
 * och över), och ett KLISTRIGT läge - det förra behålls så länge det är fritt,
 * så texten inte hoppar när kartan panoreras eller en granne tänds.
 *
 * Allt räknas i skärmpunkter kring koordinatens punkt (kartans projektion,
 * x åt höger, y nedåt). Hindren är de andra bildbrickornas droppar, de
 * vanliga brickornas kroppar, den valda och etiketterna som redan placerats
 * (i bildbrickornas ordning, närmast mitten först). Ren modul.
 *
 * SOM WEBBEN (VADKUL#454, Josef 12/12: "valet av placering av titeln inte är
 * helt genomtänkt. Hamnar ovanpå eller under andra grejer. Tycker
 * webbversionen placerar dem mycket bättre"): sidans ordning är kontraktets
 * TITLE_PLACEMENTS_BY_SIDE med bara de raka lägena (webbens
 * photoLabelPlacements - vid kanterna inåt först, sedan under, över och sist
 * utåt), krockrutan är titelns och radens uppskattade mått (webbens
 * labelTextBox med textens bredd och rader, inte en fast ruta), och RYMS
 * INGET LÄGE GÖMS ETIKETTEN ('dold') - som när webbens krockmotor släpper en
 * text. Förr tvingades etiketten fram och hamnade bakom en droppe eller
 * ovanpå brickor.
 */
import { TITLE_PLACEMENTS_BY_SIDE, titleSide, type AppFeedEvent } from '@vadkul/kontrakt';
import { BILDETIKETT_B, BILDETIKETT_H, BILDETIKETT_TOPP, bildRad } from './bildEtikett';
import { öppenPåDagen, type ÖppnaPåDagen } from './bildBrickor';
import { kapaEtikett } from './kartlager';
import { BILDBRICKA_MÅTT, BILDBRICKA_SPETS_LYFT } from './valdBild';

export type EtikettLäge = 'under' | 'hoger' | 'vanster' | 'over';
/** Ett läge, eller 'dold' när inget läge ryms (VADKUL#454). */
export type EtikettVal = EtikettLäge | 'dold';
/** Etikettens synliga mått i pt: titelns och radens bredd, och höjden. */
export type EtikettMått = { bredd: number; höjd: number };
/** Utan uppskattning: hela etikettens ruta (som krockytan i kartan). */
export const STANDARD_MÅTT: EtikettMått = { bredd: BILDETIKETT_B, höjd: BILDETIKETT_H };
export const ETIKETT_LÄGEN_RAKA: readonly EtikettLäge[] = ['under', 'hoger', 'vanster', 'over'];

export type Ruta = { x0: number; y0: number; x1: number; y1: number };
type Punkt = { x: number; y: number };

const B = BILDBRICKA_MÅTT.låda;
const LYFT = BILDBRICKA_SPETS_LYFT;
/** Luft mellan droppen och etiketten i sidled och ovanför. */
export const ETIKETT_LUFT = 4;

/** Etikettens övre vänstra hörn relativt koordinatens punkt (pt) - samma tal
 *  som krockytan i kartan (KartBrickor, hinder-bildetikett) använder. */
export function etikettHörn(läge: EtikettLäge): [number, number] {
    const mittY = -(LYFT + B / 2);
    switch (läge) {
        case 'under': return [-BILDETIKETT_B / 2, BILDETIKETT_TOPP];
        case 'over': return [-BILDETIKETT_B / 2, -(LYFT + B + ETIKETT_LUFT + BILDETIKETT_H)];
        case 'hoger': return [B / 2 + ETIKETT_LUFT, mittY - BILDETIKETT_H / 2];
        case 'vanster': return [-(B / 2 + ETIKETT_LUFT + BILDETIKETT_B), mittY - BILDETIKETT_H / 2];
    }
}

export function etikettRuta(läge: EtikettLäge, p: Punkt): Ruta {
    return etikettRutaMått(läge, p, STANDARD_MÅTT);
}

/**
 * Etikettens synliga ruta med textens mått (VADKUL#454) - som vyn lägger
 * den: under och över centrerad, höger om vänsterställd från droppens kant,
 * vänster om högerställd mot den, i höjd med droppens mitt.
 */
export function etikettRutaMått(läge: EtikettLäge, p: Punkt, m: EtikettMått = STANDARD_MÅTT): Ruta {
    const mittY = -(LYFT + B / 2);
    let x0: number;
    let y0: number;
    switch (läge) {
        case 'under': x0 = -m.bredd / 2; y0 = BILDETIKETT_TOPP; break;
        case 'over': x0 = -m.bredd / 2; y0 = -(LYFT + B + ETIKETT_LUFT) - m.höjd; break;
        case 'hoger': x0 = B / 2 + ETIKETT_LUFT; y0 = mittY - m.höjd / 2; break;
        case 'vanster': x0 = -(B / 2 + ETIKETT_LUFT) - m.bredd; y0 = mittY - m.höjd / 2; break;
    }
    return { x0: p.x + x0, y0: p.y + y0, x1: p.x + x0 + m.bredd, y1: p.y + y0 + m.höjd };
}

// Textens bredd per tecken i vyns typsnitt (systemets, components/BildBricka):
// titeln 13 pt vikt 800, chipen 10,5 pt och raden 11 pt vikt 700. Hellre
// lite för stort än för litet - en för liten ruta släpper in krockar.
const TITEL_PT = 7.6;
const CHIP_PT = 6.2;
const RAD_PT = 6.4;
/** Chipets sidluft och kant (BildBricka chip: 6 + 6 + 1 + 1). */
const CHIP_KANT = 14;
const RAD_GAP = 4;
const TITEL_RAD_H = 16;
const CHIPRAD_H = 17;
const MELLAN = 2;

/**
 * Etikettens uppskattade mått för högens event (VADKUL#454): den största
 * titeln och raden, eftersom högen växlar bild och titel var fjärde sekund
 * och etiketten ska få plats för alla. Webben mäter texten med canvas;
 * appens vy har inget mått innan den ritats, så det räknas per tecken.
 */
export function etikettMått(
    events: readonly Pick<AppFeedEvent, 'id' | 'pop' | 'title' | 'time' | 'hasSpecificTime' | 'hostName' | 'price'>[],
    nuMs: number,
    öppna: ÖppnaPåDagen,
): EtikettMått {
    let bredd = 0;
    let höjd = 0;
    for (const e of events) {
        const titelB = Array.from(kapaEtikett(e.title ?? '')).length * TITEL_PT;
        const rader = titelB > BILDETIKETT_B ? 2 : 1;
        const rad = bildRad(e, nuMs, öppenPåDagen(e, öppna));
        let radB = 0;
        if (rad) {
            const delar: number[] = [];
            if (rad.chip) delar.push(Array.from(rad.chip).length * CHIP_PT + CHIP_KANT);
            if (rad.gratis) delar.push('Gratis'.length * CHIP_PT + CHIP_KANT);
            if (rad.efter) delar.push(Array.from(rad.efter).length * RAD_PT);
            radB = delar.reduce((sum, d) => sum + d, 0) + RAD_GAP * Math.max(0, delar.length - 1);
        }
        bredd = Math.max(bredd, Math.min(BILDETIKETT_B, Math.max(titelB, radB) + 4));
        höjd = Math.max(höjd, rader * TITEL_RAD_H + (rad ? MELLAN + CHIPRAD_H : 0) + 2);
    }
    return bredd > 0 ? { bredd, höjd } : STANDARD_MÅTT;
}

/** Bildbrickans droppe (den omslutande rutan). */
export function droppRuta(p: Punkt, låda = B, lyft = LYFT): Ruta {
    return { x0: p.x - låda / 2, y0: p.y - lyft - låda, x1: p.x + låda / 2, y1: p.y - lyft };
}

const krockar = (a: Ruta, b: Ruta) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const innanför = (a: Ruta, yta: Ruta) => a.x0 >= yta.x0 && a.x1 <= yta.x1 && a.y0 >= yta.y0 && a.y1 <= yta.y1;

/** Kontraktets ankare -> etikettens läge (MapLibres ankare: 'top' = texten
 *  under punkten, 'left' = texten till höger). */
const ANKARE_LÄGE: Readonly<Record<string, EtikettLäge>> = { top: 'under', left: 'hoger', right: 'vanster', bottom: 'over' };

/**
 * Sidans ordning (VADKUL#454 - webbens photoLabelPlacements): kontraktets
 * TITLE_PLACEMENTS_BY_SIDE med bara de raka lägena. Mitten: under, höger,
 * vänster, över. Vid vänsterkanten inåt först: höger, under, över, vänster -
 * och spegelvänt vid högerkanten.
 */
export function lägesOrdning(x: number, skärmBredd: number): readonly EtikettLäge[] {
    const sida = titleSide(x - skärmBredd / 2, skärmBredd);
    const ordning = TITLE_PLACEMENTS_BY_SIDE[sida] ?? TITLE_PLACEMENTS_BY_SIDE[0];
    return ordning.flatMap(([a]) => (ANKARE_LÄGE[a] ? [ANKARE_LÄGE[a]] : []));
}

/**
 * Lägena för bildbrickornas etiketter (webbens stickyPhotoAnchors + krock-
 * motorn): i bildbrickornas ordning får var och en sitt förra läge om det
 * fortfarande är fritt, annars det första fria i sidans ordning. Fritt =
 * innanför ytan och fritt från hindren, de andra dropparna och etiketterna
 * som redan fått plats. Ryms inget: 'dold' (VADKUL#454) - etiketten göms
 * hellre än att hamna bakom en droppe eller ovanpå brickor.
 */
export function väljEtikettLägen(
    platser: readonly { nyckel: string; p: Punkt; mått?: EtikettMått }[],
    hinder: readonly Ruta[],
    yta: Ruta,
    förra: ReadonlyMap<string, EtikettVal> = new Map(),
): Map<string, EtikettVal> {
    const droppar = platser.map(pl => droppRuta(pl.p));
    const placerade: Ruta[] = [];
    const ut = new Map<string, EtikettVal>();
    platser.forEach((pl, i) => {
        const andra = [...hinder, ...placerade, ...droppar.filter((_, j) => j !== i)];
        const fri = (l: EtikettLäge) => {
            const r = etikettRutaMått(l, pl.p, pl.mått);
            return innanför(r, yta) && !andra.some(h => krockar(r, h));
        };
        const tidigare = förra.get(pl.nyckel);
        const ordning = lägesOrdning(pl.p.x, yta.x1 - yta.x0);
        const kandidater = tidigare && tidigare !== 'dold' ? [tidigare, ...ordning.filter(l => l !== tidigare)] : ordning;
        const val = kandidater.find(fri);
        if (!val) {
            ut.set(pl.nyckel, 'dold');
            return;
        }
        ut.set(pl.nyckel, val);
        placerade.push(etikettRutaMått(val, pl.p, pl.mått));
    });
    return ut;
}

/**
 * Samma lägen för samma bildbrickor (VADKUL#454): kartskärmen behåller då
 * sin förra Map, så ett stopp där inget flyttat sig inte ritar om skärmen
 * och kartans krockytor.
 */
export function sammaLägen(a: ReadonlyMap<string, EtikettVal>, b: ReadonlyMap<string, EtikettVal>): boolean {
    if (a === b) return true;
    if (a.size !== b.size) return false;
    for (const [k, v] of a) if (b.get(k) !== v) return false;
    return true;
}

/** Inga lägen än (kartskärmens startvärde - där skuggar kartkomponenten Map). */
export const INGA_LÄGEN: ReadonlyMap<string, EtikettVal> = new Map();
