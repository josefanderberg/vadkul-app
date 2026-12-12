/**
 * DOLD FELSÖKNING AV KARTAN (josefanderberg/VADKUL#454, Josef 12/12: "på
 * webben går det superbra. men appen laggar sönder" -> testpanelen "Aa gör
 * så!!"). Brytare som stänger av en del av kartan i taget, och en mätare
 * med bildrutor och vad appen håller i minnet. Panelen (src/app/felsokning)
 * öppnas med fem tryck på versionsraden i Profil.
 *
 * Läget lever bara i minnet: allt är som vanligt igen när appen startas om,
 * så att ingen av kartans delar kan bli avslagen av misstag. Ren modul.
 */
export type Brytare = 'moln' | 'vader' | 'lutning' | 'bildbrickor' | 'brickvaxling' | 'chip' | 'chipbilder';

export const BRYTARE: readonly { nyckel: Brytare; namn: string; förklaring: string }[] = [
    { nyckel: 'moln', namn: 'Moln', förklaring: 'Molnlagret ovanpå kartan (räknas i JS i varje bildruta)' },
    { nyckel: 'vader', namn: 'Väder', förklaring: 'Snö, regn och solglöd över kartan' },
    { nyckel: 'lutning', namn: 'Lutning', förklaring: 'Kartan lutar sig inzoomat (sätts från JS medan man nyper)' },
    { nyckel: 'bildbrickor', namn: 'Bildbrickor', förklaring: 'Fotona i brickorna från zoom 13' },
    { nyckel: 'brickvaxling', namn: 'Brickväxling', förklaring: 'Multibrickornas växling och högarnas turordning' },
    { nyckel: 'chip', namn: 'Tidsraden i titlarna', förklaring: 'Tid, Gratis och pris under titlarna' },
    { nyckel: 'chipbilder', namn: 'Chip som bilder', förklaring: 'Tidsraden som chipbilder, som förut (laggade på iPhone). Av = färgad text' },
];

export interface Felsökning {
    /** Avslagna delar - tom = allt som vanligt. */
    av: ReadonlySet<Brytare>;
    /** Mätarrutan på kartan. */
    mätare: boolean;
}

/** Som vanligt: allt på utom chipbilderna - tidsraden är färgad text
 *  (VADKUL#454, Josef 12/12: "Det är Chip i titlarna som är felet"). */
export const NORMAL: Felsökning = { av: new Set<Brytare>(['chipbilder']), mätare: false };

let läge: Felsökning = NORMAL;
const lyssnare = new Set<() => void>();

function sätt(nytt: Felsökning): void {
    läge = nytt;
    for (const fn of lyssnare) fn();
}

export function läsFelsökning(): Felsökning {
    return läge;
}

export function prenumereraFelsökning(fn: () => void): () => void {
    lyssnare.add(fn);
    return () => { lyssnare.delete(fn); };
}

/** Är delen påslagen? */
export function på(f: Felsökning, b: Brytare): boolean {
    return !f.av.has(b);
}

export function växlaBrytare(b: Brytare): void {
    const av = new Set(läge.av);
    if (av.has(b)) av.delete(b);
    else av.add(b);
    sätt({ ...läge, av });
}

export function sättMätare(visa: boolean): void {
    if (läge.mätare !== visa) sätt({ ...läge, mätare: visa });
}

export function återställFelsökning(): void {
    sätt(NORMAL);
}

/**
 * Bildrutorna den senaste sekunden ur tidsstämplar (ms, stigande): hur
 * många, och det längsta glappet mellan två - ett långt glapp är ett
 * stopp där tråden var upptagen.
 */
export function bildrutor(tider: readonly number[], nu: number, fönsterMs = 1000): { perSekund: number; längstaMs: number } {
    const från = nu - fönsterMs;
    let antal = 0;
    let längsta = 0;
    let förra: number | null = null;
    for (const t of tider) {
        if (t < från) continue;
        antal++;
        if (förra != null) längsta = Math.max(längsta, t - förra);
        förra = t;
    }
    if (förra != null) längsta = Math.max(längsta, nu - förra);
    return { perSekund: Math.round((antal * 1000) / fönsterMs), längstaMs: Math.round(längsta) };
}

/** Kartans tal för mätaren (event i minnet, brickor, bilder ...) - skrivs
 *  av kartskärmen utan att något renderas om. */
export const kartTal = new Map<string, number>();

/** Tidpunkterna för kartans rörelsehändelser (en per ritad bildruta medan
 *  kartan rör sig) - mätarens "karta per sekund". Bara när mätaren visas. */
export const kartRörelser: number[] = [];

export function noteraRörelse(nu: number): void {
    if (!läge.mätare) return;
    kartRörelser.push(nu);
    if (kartRörelser.length > 300) kartRörelser.splice(0, kartRörelser.length - 300);
}

/** Fem tryck inom `fönsterMs` öppnar panelen. Ger de tider som ska sparas och om det räckte. */
export function femTryck(tider: readonly number[], nu: number, antal = 5, fönsterMs = 3000): { tider: number[]; öppna: boolean } {
    const kvar = [...tider.filter(t => nu - t <= fönsterMs), nu];
    if (kvar.length >= antal) return { tider: [], öppna: true };
    return { tider: kvar, öppna: false };
}
