/**
 * Molnigheten över Sverige för kartans moln (josefanderberg/VADKUL#308,
 * webbens #314, Josef 1/12: "där det är mest molnigt att det är mer där
 * alltså mer ogenomskinligt. men är det soligt så kan de vara tunnare") -
 * port av webbens apps/web/src/hooks/useCloudCover.ts. Ändras webben ska
 * kopian följa.
 *
 * Hämtar SMHI:s rutnät med molnigheten (oktas, 48 x 54 punkter, under 1 kB)
 * för plattans dag direkt från telefonen - ingen server och ingen kostnad hos
 * oss. Tolkningen, projektionen och tidsvalet bor i kontraktet (cloudCover).
 *
 * Hämtar först när kartan varit utzoomad så långt att molnen syns med sin
 * trakt (under CLOUD_FADE_ZOOM) - den som bara tittar på sin stad hämtar
 * ingenting. Tiden för dagen tas ur en vanlig punktprognos (samma timme som
 * dagchipet). Medan nästa dags rutnät hämtas står det förra kvar, så molnen
 * tonar om mjukt i stället för att blinka till ortens väder emellan.
 *
 * Klockan är kartans `nuMs` (lib/useNu, en gång i minuten och när appen
 * väcks), avrundad till tio minuter som webbens egen tick - varje tick är
 * bara ett uppslag i minnet, SMHI nås högst en gång per halvtimme.
 */
import { useEffect, useMemo, useState } from 'react';
import {
    CLOUD_COVER_TIME_POINT,
    CLOUD_FADE_ZOOM,
    cloudCoverTimeFor,
    createCloudCoverLoader,
    createSmhiLoader,
    smhiCloudCoverUrl,
    smhiPointUrl,
    type WeatherStep,
} from '@vadkul/kontrakt';
import { hämtaSmhi } from '@/api/smhi';

/** "Just nu" flyttar sig under ett långt besök (webbens TICK_MS). */
const TICK_MS = 10 * 60_000;

const laddaSteg = createSmhiLoader(hämtaSmhi);
const laddaTäcke = createCloudCoverLoader(hämtaSmhi);
const TID_URL = smhiPointUrl(CLOUD_COVER_TIME_POINT.lat, CLOUD_COVER_TIME_POINT.lng);

/**
 * Molnigheten (oktas per punkt i SMHI:s rutnät) för dag `dagOffset` (0 =
 * idag), eller null. `dagOffset` null = ingen enskild dag (veckan) - då
 * gäller ortens väder som förut. `zoom` null = kartan har ingen vy än.
 */
export function useMolnighet(zoom: number | null, dagOffset: number | null, nuMs: number): readonly number[] | null {
    const [önskad, setÖnskad] = useState(false);
    const [steg, setSteg] = useState<WeatherStep[] | null>(null);
    const [inläst, setInläst] = useState<{ url: string; täcke: number[] | null } | null>(null);
    const tick = Math.floor(nuMs / TICK_MS);
    const aktiv = önskad && dagOffset != null;

    // Utzoomat minst en gång - sedan hämtas rutnätet för varje dag man väljer.
    useEffect(() => {
        if (!önskad && zoom != null && zoom < CLOUD_FADE_ZOOM) setÖnskad(true);
    }, [zoom, önskad]);

    useEffect(() => {
        if (!aktiv) return;
        let lever = true;
        laddaSteg(TID_URL).then(s => {
            if (lever) setSteg(förra => (förra === s ? förra : s));
        });
        return () => { lever = false; };
    }, [aktiv, tick]);

    const url = useMemo(() => {
        if (!aktiv || !steg || dagOffset == null) return null;
        const tid = cloudCoverTimeFor(steg, dagOffset, new Date(tick * TICK_MS));
        return tid == null ? null : smhiCloudCoverUrl(tid);
    }, [aktiv, steg, dagOffset, tick]);

    useEffect(() => {
        if (!url) return;
        let lever = true;
        laddaTäcke(url).then(täcke => {
            if (lever) setInläst(förra => (förra && förra.url === url && förra.täcke === täcke ? förra : { url, täcke }));
        });
        return () => { lever = false; };
    }, [url]);

    if (!url) return null;
    return inläst?.täcke ?? null;
}
