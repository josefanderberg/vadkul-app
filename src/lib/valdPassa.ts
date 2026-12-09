/**
 * HELA DEN VALDA BRICKAN SKA SYNAS (josefanderberg/VADKUL#446, webbens #409,
 * ägarbeslut 9/12, Josef: "Ja, flytta kartan"). Port av webbens
 * apps/web/src/components/v2/v2MapSelectedFit.ts: den valda är stor (med
 * bild VALD_BILD_S, 112 pt) och har titeln under spetsen - nära överkanten
 * eller sidan skars den av. Kartan flyttas BARA så mycket som behövs, på
 * samma zoom, så att brickan och texten ryms under toppraden, innanför
 * sidorna och ovanför kortet. Under 4 pt flyttas inget, och ryms inte allt
 * visas brickans topp. Ren modul.
 */
import { VALD_ANTAL_H, VALD_BILD_LÅDA, VALD_SPETS_LYFT } from './valdBild';

/** Hur långt den valda når från spetsen (pt). */
export type Utsträckning = { upp: number; halv: number; ner: number; textHalv: number };

/** Den valda med bild: droppens ruta ovanför spetsen plus "+N" som sticker
 *  ut uppe till höger; titeln (två rader, ~160 pt bred) under spetsen. */
export const VALD_UTSTRÄCKNING: Utsträckning = {
    upp: VALD_BILD_LÅDA + VALD_ANTAL_H / 2,
    halv: VALD_BILD_LÅDA / 2 + VALD_ANTAL_H / 2,
    ner: VALD_SPETS_LYFT + 44,
    textHalv: 80,
};

/** Den användbara ytan i skärmpunkter. */
export type Yta = { vänster: number; topp: number; höger: number; botten: number };
/** Webbens SELECTED_FIT_TOP_PX: toppraden (plattan och sökpillen) plus luft. */
export const PASSA_TOPP = 76;
/** Webbens SELECTED_FIT_SIDE_PX. */
export const PASSA_SIDA = 8;
const MINSTA_FLYTT = 4;

function skjut(lo: number, hi: number, ytaLo: number, ytaHi: number): number {
    if (hi - lo > ytaHi - ytaLo) return ytaLo - lo;
    if (lo < ytaLo) return ytaLo - lo;
    if (hi > ytaHi) return ytaHi - hi;
    return 0;
}

/**
 * Webbens selectedPinNudge: hur många pt spetsen ska flyttas på skärmen (dx
 * åt höger, dy nedåt) så att hela den valda med texten hamnar i `yta`.
 * Kartan panoreras åt motsatt håll.
 */
export function valdFlytt(spets: { x: number; y: number }, yta: Yta, ut: Utsträckning = VALD_UTSTRÄCKNING): { dx: number; dy: number } {
    const halv = Math.max(ut.halv, ut.textHalv);
    let dx = skjut(spets.x - halv, spets.x + halv, yta.vänster, yta.höger);
    let dy = skjut(spets.y - ut.upp, spets.y + ut.ner, yta.topp, yta.botten);
    if (Math.abs(dx) < MINSTA_FLYTT) dx = 0;
    if (Math.abs(dy) < MINSTA_FLYTT) dy = 0;
    return { dx, dy };
}
