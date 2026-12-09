/**
 * Nästa-pilen på den valda multibrickan (josefanderberg/VADKUL#446) - läget
 * ur webbens .pin-next i apps/web/src/components/v2/V2Map.tsx, i brickans
 * egna mått (kroppen 44 px): 16 px stor, vänsterkant vid x 41 (precis utanför
 * droppens kant vid x 39,5 i den höjden) och mitten 16 px över spetsen.
 * Skalas med kroppen, som på webben. Ren modul.
 */
const WEBB_KROPP = 44;
const WEBB_STORLEK = 16;
/** Pilens mitt från kroppens mitt i sidled: 41 + 8 - 22. */
const WEBB_DX = 27;
/** Pilens mitt över spetsen: spetsen vid 52, mitten vid 28 + 8 = 36. */
const WEBB_UPP = 16;
/** Taket för pilens storlek - på den valda med bild blev den annars för stor. */
const STORLEK_MAX = 32;

export function valdNästaLäge(kropp: number): { dx: number; upp: number; storlek: number } {
    const k = kropp / WEBB_KROPP;
    return {
        dx: WEBB_DX * k,
        upp: WEBB_UPP * k,
        storlek: Math.min(STORLEK_MAX, WEBB_STORLEK * k),
    };
}

/** Nästa event i högen efter `nu` (runt), i högens ordning; null utan hög. */
export function nästaIHögen<T extends { id: string }>(hög: readonly T[], nu: string | null): T | null {
    if (hög.length < 2) return null;
    const i = nu ? hög.findIndex(e => e.id === nu) : -1;
    return hög[(i + 1) % hög.length] ?? null;
}
