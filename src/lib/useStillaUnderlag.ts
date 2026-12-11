/**
 * KARTANS UNDERLAG STÅR STILL NÄR INGET ÄNDRATS (josefanderberg/VADKUL#454,
 * Josef 11/12: "Det laggar fortfarande för mycket på kartan på appen").
 *
 * Kartskärmen räknas om varje minut (useNu): dagfiltret och boostarnas
 * fönster räknas mot klockan, och brickorna visar vad som passerat och "om
 * 45 min". Men eventen i perioden byts sällan.
 */
import { useState } from 'react';

/** Samma event i samma ordning (objekten jämförs, inte innehållet). */
export function sammaLista(a: readonly unknown[] | null, b: readonly unknown[] | null): boolean {
    if (a === b) return true;
    if (a === null || b === null || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
}

/**
 * Förra listan så länge den har samma event i samma ordning. Periodens lista
 * filtreras om varje minut och blev en ny lista varje gång - då byggdes allt
 * som hänger på den om: platsernas delning, högarna, och molnen (KartMoln
 * bygger om hela molnvärlden när punkterna byts). Reacts "spara något från
 * förra renderingen": byts innehållet sparas den nya listan direkt.
 */
export function useSammaLista<L extends readonly unknown[] | null>(lista: L): L {
    const [förra, setFörra] = useState<L>(lista);
    if (sammaLista(förra, lista)) return förra;
    setFörra(lista);
    return lista;
}

/**
 * Klockan för något som bara syns ibland: följer `nuMs` medan det syns, och
 * står kvar på den sista minuten det syntes när det inte gör det. Kartans
 * platser på andra sidan zoom 13 byggs då inte om varje minut för ingenting
 * - de kommer ikapp när gränsen passeras.
 */
export function useKlockaNärSynlig(nuMs: number, synlig: boolean): number {
    const [sist, setSist] = useState(nuMs);
    if (synlig && sist !== nuMs) setSist(nuMs);
    return synlig ? nuMs : sist;
}
