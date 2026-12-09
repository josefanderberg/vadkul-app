/**
 * BILDBRICKAN (josefanderberg/VADKUL#443, Josef 9/12: "ser inga
 * bildeventmarkörer"). Appens del av webbens bildbrickor (#383/#389/#393/
 * #404/#407/#411): en tänd bricka vars event pågår eller börjar snart, eller
 * på en annan dag är populärt eller bland de bästa i bild, visar eventets
 * bild. Vilka det blir räknar lib/bildBrickor (testad).
 *
 * Som den valda (components/ValdBild, #418): en vy på kartan (MapLibre RN
 * Marker) ovanpå platsens vanliga GL-bricka, eftersom ett foto inte kan ritas
 * in i de förbakade brickorna utan en native-modul. Droppen är lika stor som
 * den valda symbolbrickan (webbens #404) och täcker GL-brickan; spetsen står
 * på dess spets. Grannarnas titlar viker undan för den via krockytorna i
 * components/KartBrickor (källan events-bild), och platsens egen titel hamnar
 * under spetsen.
 *
 * HÖGEN VÄXLAR (VADKUL#445, webbens #410/#392, Josef 9/12: "De kan växla i
 * samma bildeventmarkör istället"): har högen flera öppna event med bild -
 * även grannarnas när bildbrickor som täcker varandra slagits ihop (#399) -
 * står varje bild BILD_STEG_MS och tonas över på BILD_TONING_MS. Starten
 * sprids ut per hög, så att inte alla byter samtidigt (webbens "högst en hög
 * byter per tick"). Trycket öppnar eventet vars bild syns.
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BildDroppe } from './BildDroppe';
import { BILD_STEG_MS, BILD_TONING_MS } from '@/lib/bildBrickor';
import { BILDBRICKA_MÅTT, BILDBRICKA_SPETS_LYFT, valdBildKällor } from '@/lib/valdBild';

/** Kort, stabil fas per hög (0..steg) - samma hög byter alltid i samma takt. */
function fasFör(nyckel: string, steg: number): number {
    let h = 5381;
    for (let i = 0; i < nyckel.length; i++) h = ((h << 5) + h + nyckel.charCodeAt(i)) | 0;
    return (h >>> 0) % steg;
}

export const BildBricka = memo(function BildBricka({
    nyckel,
    lngLat,
    events,
    antal,
    onPress,
}: {
    /** Platsens brick-id - unikt per markör. */
    nyckel: string;
    lngLat: LngLat;
    /** Högens öppna event med bild, i växlingens ordning (minst ett). */
    events: readonly AppFeedEvent[];
    /** Högens antal event; "+N" visas från 2, som brickans egen badge. */
    antal: number;
    onPress: (e: AppFeedEvent) => void;
}) {
    const [steg, setSteg] = useState(0);
    const flera = events.length > 1;
    useEffect(() => {
        if (!flera) return;
        let intervall: ReturnType<typeof setInterval> | undefined;
        const start = setTimeout(() => {
            setSteg(s => s + 1);
            intervall = setInterval(() => setSteg(s => s + 1), BILD_STEG_MS);
        }, BILD_STEG_MS + fasFör(nyckel, BILD_STEG_MS));
        return () => {
            clearTimeout(start);
            if (intervall) clearInterval(intervall);
        };
    }, [flera, nyckel]);
    const aktuell = events[steg % Math.max(1, events.length)] ?? events[0];
    const källor = useMemo(() => valdBildKällor(aktuell?.img), [aktuell?.img]);
    if (!aktuell || !källor) return null;
    return (
        <Marker
            id={`bild-${nyckel}`}
            lngLat={lngLat}
            anchor="bottom"
            offset={[0, -BILDBRICKA_SPETS_LYFT]}
            onPress={() => onPress(aktuell)}
        >
            <BildDroppe
                mått={BILDBRICKA_MÅTT}
                bild={källor.bild}
                platshållare={källor.platshållare}
                category={String(aktuell.category)}
                emoji={aktuell.emoji}
                antal={antal > 1 ? antal : 0}
                etikett={aktuell.title}
                toning={flera ? BILD_TONING_MS : 150}
            />
        </Marker>
    );
});
