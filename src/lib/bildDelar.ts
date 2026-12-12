/**
 * KARTANS BILDREGISTER I DELAR (josefanderberg/VADKUL#454, Josef 12/12: "det
 * laggar fortfarande otroligt mycket"). MapLibre RN skickar ett <Images>-
 * register till den native kartan HELT varje gång det ändras: JS löser varje
 * bild, Fabric konverterar hela objektet och iOS bygger om det på
 * huvudtråden. Med brickorna, krockytorna, skyltarna och sedan VADKUL#449
 * alla klockslagschip i ETT register (~1000 bilder) gjordes det om för varje
 * ny sammansatt brickbild - flera gånger efter varje zoomstopp.
 *
 * Kartan har därför flera <Images>: ett fast (ändras aldrig), ett för chipen
 * och brickbilderna i delar om högst `max`, där en ny bild bara rör den sista
 * delen. Ren modul.
 */
export type BildDel = Readonly<Record<string, string>>;

/** Så många bilder per del: en ny bild skickar om högst så många. */
export const BILDDEL_MAX = 64;

/**
 * Lägger `tillägg` sist i delarna. Fulla delar och de som inte rörs behåller
 * sina objekt (samma referens), så bara den sista delens register skickas om.
 * Bilder som redan finns i någon del hoppas över.
 */
export function läggTillIDelar(
    delar: readonly BildDel[],
    tillägg: Readonly<Record<string, string>>,
    max = BILDDEL_MAX,
): readonly BildDel[] {
    const nya = Object.entries(tillägg).filter(([k]) => !delar.some(d => k in d));
    if (nya.length === 0) return delar;
    const ut = [...delar];
    let sista: Record<string, string> | null = ut.length > 0 && Object.keys(ut[ut.length - 1]).length < max
        ? { ...ut.pop()! }
        : null;
    for (const [k, v] of nya) {
        if (!sista) sista = {};
        sista[k] = v;
        if (Object.keys(sista).length >= max) {
            ut.push(sista);
            sista = null;
        }
    }
    if (sista) ut.push(sista);
    return ut;
}
