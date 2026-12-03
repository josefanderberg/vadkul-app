/**
 * Dygnssvepet vid dagbyte (josefanderberg/VADKUL#308, Josef 1/12: "vi kan gå
 * snabbt genom vädret hur det är. så kommer vi fram till kl 12 på dagen typ")
 * - port av webbens apps/web/src/hooks/useWeatherSweep.ts. Ändras webben ska
 * kopian följa.
 *
 * När plattans dag byts spelas prognosen upp timme för timme från kl 12 dagen
 * före fram till kl 12 (idag: fram till nu) - ett helt dygn, natten med
 * (kontraktets weatherSweepSteps). Ett helt dygn tar ~2,2 s. Under tiden
 * följer plattans symbol och temperatur, molnen, nederbörden och solen med.
 * Ingen klocka under plattan (webbens #317 - bygg inte tillbaka den). Första
 * laddningen och ortsbyten spelar inget svep, bara dagbyten. Med minskad
 * rörelse hoppar det direkt till slutet.
 */
import { useEffect, useRef, useState } from 'react';
import { formatTemp, weatherEmoji, type CityWeather, type WeatherStep } from '@vadkul/kontrakt';
import { useMinskadRörelse } from './useMinskadRorelse';
import { ramLängdMs } from './vaderSvep';

export interface SveptVäder {
    /** SMHI-symbolen som gäller just nu över kartan (svepets ram, annars chipets). */
    symbol: number | null;
    /** Tiden vädret gäller (sol/natt); null = okänd, då ingen sol. */
    timeMs: number | null;
    /** Plattans emoji och temperatur medan svepet spelar, annars null. */
    emoji: string | null;
    temp: string | null;
}

export function useVaderSvep(väder: CityWeather | null, dagOffset: number): SveptVäder {
    const minskad = useMinskadRörelse();
    const [spel, setSpel] = useState<{ ramar: WeatherStep[]; i: number } | null>(null);
    const förraDagRef = useRef(dagOffset);
    const svepRef = useRef<WeatherStep[]>([]);
    const minskadRef = useRef(minskad);
    useEffect(() => {
        svepRef.current = väder?.sweep ?? [];
        minskadRef.current = minskad;
    });

    useEffect(() => {
        if (förraDagRef.current === dagOffset) return;
        förraDagRef.current = dagOffset;
        const ramar = svepRef.current;
        const timrar: ReturnType<typeof setTimeout>[] = [];
        // Ett nytt dagbyte mitt i ett svep avbryter det gamla.
        timrar.push(setTimeout(() => setSpel(null), 0));
        if (ramar.length < 2 || minskadRef.current) return () => timrar.forEach(clearTimeout);
        const per = ramLängdMs(ramar.length);
        // Sista ramen ÄR plattans eget värde - där tar viloläget över direkt.
        ramar.slice(0, -1).forEach((_, i) => {
            timrar.push(setTimeout(() => setSpel({ ramar, i }), per * i));
        });
        timrar.push(setTimeout(() => setSpel(null), per * (ramar.length - 1)));
        return () => timrar.forEach(clearTimeout);
    }, [dagOffset]);

    if (spel) {
        const r = spel.ramar[spel.i];
        return {
            symbol: r.symbol,
            timeMs: r.time,
            emoji: weatherEmoji(r.symbol, r.time),
            temp: formatTemp(r.temp),
        };
    }
    const sista = väder?.sweep?.at(-1);
    return {
        symbol: väder?.state === 'fresh' ? väder.symbol ?? null : null,
        timeMs: sista?.time ?? null,
        emoji: null,
        temp: null,
    };
}
