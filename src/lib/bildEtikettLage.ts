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
 */
import { BILDETIKETT_B, BILDETIKETT_H, BILDETIKETT_TOPP } from './bildEtikett';
import { BILDBRICKA_MÅTT, BILDBRICKA_SPETS_LYFT } from './valdBild';

export type EtikettLäge = 'under' | 'hoger' | 'vanster' | 'over';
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
    const [x, y] = etikettHörn(läge);
    return { x0: p.x + x, y0: p.y + y, x1: p.x + x + BILDETIKETT_B, y1: p.y + y + BILDETIKETT_H };
}

/** Bildbrickans droppe (den omslutande rutan). */
export function droppRuta(p: Punkt, låda = B, lyft = LYFT): Ruta {
    return { x0: p.x - låda / 2, y0: p.y - lyft - låda, x1: p.x + låda / 2, y1: p.y - lyft };
}

const krockar = (a: Ruta, b: Ruta) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const innanför = (a: Ruta, yta: Ruta) => a.x0 >= yta.x0 && a.x1 <= yta.x1 && a.y0 >= yta.y0 && a.y1 <= yta.y1;

/** Sidans ordning (#262): under först, sedan inåt mot skärmens mitt. */
export function lägesOrdning(x: number, skärmBredd: number): readonly EtikettLäge[] {
    return x > skärmBredd / 2 + skärmBredd / 6
        ? ['under', 'vanster', 'hoger', 'over']
        : ['under', 'hoger', 'vanster', 'over'];
}

/** Krockarnas vikt när inget läge är fritt (VADKUL#454): en annan
 *  bildbrickas etikett är värst, sedan utanför skärmen och en annan droppe,
 *  minst en vanlig bricka (dess titel viker ändå undan för krockytan). */
const KOSTNAD = { etikett: 100, utanför: 60, droppe: 40, hinder: 1 } as const;

/**
 * Lägena för bildbrickornas etiketter, i deras ordning. Det förra läget går
 * först om det fortfarande är fritt; annars det första fria i sidans ordning.
 * Ryms inget (VADKUL#454, Josef 12/12: "titlarna krockar med varandra") väljs
 * läget som krockar minst - aldrig ovanpå en annan bildbrickas etikett om det
 * går att undvika. Förr stod det förra läget kvar även när en grannes
 * etikett hamnat där.
 */
export function väljEtikettLägen(
    platser: readonly { nyckel: string; p: Punkt }[],
    hinder: readonly Ruta[],
    yta: Ruta,
    förra: ReadonlyMap<string, EtikettLäge> = new Map(),
): Map<string, EtikettLäge> {
    const droppar = platser.map(pl => droppRuta(pl.p));
    const etiketter: Ruta[] = [];
    const ut = new Map<string, EtikettLäge>();
    platser.forEach((pl, i) => {
        const andraDroppar = droppar.filter((_, j) => j !== i);
        const kostnad = (l: EtikettLäge) => {
            const r = etikettRuta(l, pl.p);
            let k = innanför(r, yta) ? 0 : KOSTNAD.utanför;
            for (const e of etiketter) if (krockar(r, e)) k += KOSTNAD.etikett;
            for (const d of andraDroppar) if (krockar(r, d)) k += KOSTNAD.droppe;
            for (const h of hinder) if (krockar(r, h)) k += KOSTNAD.hinder;
            return k;
        };
        const tidigare = förra.get(pl.nyckel);
        const ordning = lägesOrdning(pl.p.x, yta.x1 - yta.x0);
        // Det förra först (lika kostnad behåller det), sedan sidans ordning.
        const kandidater = tidigare ? [tidigare, ...ordning.filter(l => l !== tidigare)] : ordning;
        let val = kandidater[0];
        let bäst = kostnad(val);
        for (const l of kandidater.slice(1)) {
            if (bäst === 0) break;
            const k = kostnad(l);
            if (k < bäst) {
                val = l;
                bäst = k;
            }
        }
        ut.set(pl.nyckel, val);
        etiketter.push(etikettRuta(val, pl.p));
    });
    return ut;
}

/**
 * Samma lägen för samma bildbrickor (VADKUL#454): kartskärmen behåller då
 * sin förra Map, så ett stopp där inget flyttat sig inte ritar om skärmen
 * och kartans krockytor.
 */
export function sammaLägen(a: ReadonlyMap<string, EtikettLäge>, b: ReadonlyMap<string, EtikettLäge>): boolean {
    if (a === b) return true;
    if (a.size !== b.size) return false;
    for (const [k, v] of a) if (b.get(k) !== v) return false;
    return true;
}

/** Inga lägen än (kartskärmens startvärde - där skuggar kartkomponenten Map). */
export const INGA_LÄGEN: ReadonlyMap<string, EtikettLäge> = new Map();
