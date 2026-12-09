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
 *
 * ETIKETTEN MED CHIPEN (VADKUL#445, webbens #377/#414/#425): under spetsen
 * står titeln för den bild som syns och en rad med tiden som gul chip ("om
 * 45 min", på andra dagar klockslaget), Gratis som grön chip och "Arrangör ·
 * pris" (lib/bildEtikett, testad). Den ritas här i vyn, inte i kartans
 * titellager: krockytan i KartBrickor (events-bild) håller undan grannarnas
 * titlar och platsens vanliga titel, och tiden räknas om med `nuMs` utan att
 * någon källa skickas om. Markören förankras uppifrån, så etiketten hänger
 * under spetsen och droppen står kvar där den stod.
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BildDroppe } from './BildDroppe';
import { BILD_STEG_MS, BILD_TONING_MS } from '@/lib/bildBrickor';
import {
    BILDETIKETT_B, BILDETIKETT_TOPP, CHIP_GRATIS_BG, CHIP_GRATIS_BLÄCK, CHIP_KANT, CHIP_TID_BG, CHIP_TID_BLÄCK,
    ETIKETT_RAD_FÄRG, bildRad,
} from '@/lib/bildEtikett';
import { kapaEtikett } from '@/lib/kartlager';
import { BILDBRICKA_MÅTT, BILDBRICKA_SPETS_LYFT, valdBildKällor } from '@/lib/valdBild';

const B = BILDBRICKA_MÅTT.låda;
/** Vyns bredd: etiketten är bredare än droppen; droppen står i mitten. */
const VY_B = Math.max(B, BILDETIKETT_B);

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
    nuMs,
    annanDag,
    onPress,
}: {
    /** Platsens brick-id - unikt per markör. */
    nyckel: string;
    lngLat: LngLat;
    /** Högens öppna event med bild, i växlingens ordning (minst ett). */
    events: readonly AppFeedEvent[];
    /** Högens antal event; "+N" visas från 2, som brickans egen badge. */
    antal: number;
    /** Klockan (kartskärmens minuttick) - tidschipet räknas om med den. */
    nuMs: number;
    /** Kartan visar en annan dag än idag: chipet är klockslaget. */
    annanDag: boolean;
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
    const rad = bildRad(aktuell, nuMs, annanDag);
    return (
        <Marker
            id={`bild-${nyckel}`}
            lngLat={lngLat}
            anchor="top"
            // Vyns överkant = droppens överkant: spetsen står på GL-brickans
            // spets (BILDBRICKA_SPETS_LYFT över koordinaten).
            offset={[0, -(B + BILDBRICKA_SPETS_LYFT)]}
            onPress={() => onPress(aktuell)}
        >
            <View style={styles.vy}>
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
                <View style={styles.etikett} pointerEvents="none">
                    <Text style={styles.titel} numberOfLines={2}>{kapaEtikett(aktuell.title)}</Text>
                    {rad ? (
                        <View style={styles.rad}>
                            {rad.chip ? (
                                <View style={[styles.chip, styles.chipTid]}>
                                    <Text style={[styles.chipText, styles.chipTidText]}>{rad.chip}</Text>
                                </View>
                            ) : null}
                            {rad.gratis ? (
                                <View style={[styles.chip, styles.chipGratis]}>
                                    <Text style={[styles.chipText, styles.chipGratisText]}>Gratis</Text>
                                </View>
                            ) : null}
                            {rad.efter ? <Text style={styles.efter} numberOfLines={1}>{rad.efter}</Text> : null}
                        </View>
                    ) : null}
                </View>
            </View>
        </Marker>
    );
});

/** Webbens titeltext: vit med mörk halo (KartBrickor ETIKETT_STIL). */
const HALO = { textShadowColor: 'rgba(51,65,85,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 3 };

const styles = StyleSheet.create({
    vy: { width: VY_B, alignItems: 'center' },
    /** Under spetsen: koordinaten ligger BILDBRICKA_SPETS_LYFT under den, och
     *  titeln börjar strax under koordinaten (webbens text-offset 0,35 em). */
    etikett: { width: BILDETIKETT_B, alignItems: 'center', marginTop: BILDBRICKA_SPETS_LYFT + BILDETIKETT_TOPP, gap: 2 },
    titel: { fontSize: 13, lineHeight: 16, fontWeight: '800', color: '#ffffff', textAlign: 'center', ...HALO },
    rad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, maxWidth: BILDETIKETT_B },
    /** Webbens chipbild: 17 hög, 6 i sidled, rundning 6, tunn mörk kant. */
    chip: { height: 17, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, borderColor: CHIP_KANT, justifyContent: 'center' },
    chipTid: { backgroundColor: CHIP_TID_BG },
    chipGratis: { backgroundColor: CHIP_GRATIS_BG },
    chipText: { fontSize: 10.5, fontWeight: '700' },
    chipTidText: { color: CHIP_TID_BLÄCK },
    chipGratisText: { color: CHIP_GRATIS_BLÄCK },
    efter: { flexShrink: 1, fontSize: 11, fontWeight: '700', color: ETIKETT_RAD_FÄRG, ...HALO },
});
