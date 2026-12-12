/**
 * Driver bildbrickornas insläpp (josefanderberg/VADKUL#454, lib/bildInslapp):
 * ger de av `platser` som får stå på kartan nu. De som redan står står kvar
 * och de som fallit bort försvinner i samma rendering; de nya släpps in en i
 * taget - den första direkt när ingen står, annars med BILD_INSLÄPP_MS emellan.
 */
import { useEffect, useMemo, useState } from 'react';
import { allaInne, BILD_INSLÄPP_MS, släppIn } from './bildInslapp';

const SKILJE = '\u0000';

export function useBildInslapp<P extends { nyckel: string }>(platser: readonly P[]): readonly P[] {
    const [inne, setInne] = useState<readonly string[]>([]);
    // Målet som en sträng: effekten jämför värden, inte arrayens identitet.
    const målNyckel = platser.map(p => p.nyckel).join(SKILJE);
    const mål = useMemo(() => (målNyckel === '' ? [] : målNyckel.split(SKILJE)), [målNyckel]);
    // De som fallit bort släpps direkt (Reacts "justera state när indata
    // ändras"), så en bricka som kommer tillbaka också får vänta på sin tur.
    const städat = släppIn(inne, mål, 0);
    if (städat !== inne) setInne(städat);
    const saknas = !allaInne(städat, mål);
    const tomt = städat.length === 0;

    useEffect(() => {
        if (!saknas) return;
        const timer = setTimeout(() => setInne(f => släppIn(f, mål, 1)), tomt ? 0 : BILD_INSLÄPP_MS);
        return () => clearTimeout(timer);
    }, [mål, inne, saknas, tomt]);

    return useMemo(() => {
        const inneSet = new Set(inne);
        const synliga = platser.filter(p => inneSet.has(p.nyckel));
        return synliga.length === platser.length ? platser : synliga;
    }, [platser, inne]);
}
