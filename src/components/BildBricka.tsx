/**
 * BILDBRICKAN (josefanderberg/VADKUL#443, Josef 9/12: "ser inga
 * bildeventmarkörer"). Appens del av webbens bildbrickor (#383/#389/#393/
 * #404/#407/#411): en tänd bricka vars event pågår eller börjar snart, eller
 * är populärt eller bland de bästa i bild (även idag sedan VADKUL#449), visar
 * eventets bild. Vilka det blir räknar lib/bildBrickor (testad).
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
 * 45 min", annars klockslaget), Gratis som grön chip och "Arrangör ·
 * pris" (lib/bildEtikett, testad). Den ritas här i vyn, inte i kartans
 * titellager: krockytan i KartBrickor (events-bild) håller undan grannarnas
 * titlar och platsens vanliga titel, och tiden räknas om med `nuMs` utan att
 * någon källa skickas om.
 *
 * DÄR DET FÅR PLATS (VADKUL#446, webbens #406, Josef 9/12: "den ska vara där
 * det får plats bäst. ovan, under, höger eller vänster"): läget väljs av
 * kartskärmen (lib/bildEtikettLage) bland de fyra raka och står kvar så länge
 * det är fritt. Markörens förankring byts med läget, så droppen står kvar på
 * samma ställe. Texten har en riktig kontur (components/KonturText) - en
 * skugga syntes för dåligt mot kartan på telefonen.
 *
 * EN FÄRDIG BILD (VADKUL#454, Josef 11/12: "Appen laggar asmycket så fort
 * man zoomar ut och in"): kartan flyttar och skalar varje bildbricka i varje
 * bildruta. Droppens skugga och rundade mask och konturtextens åtta kopior
 * per rad ritades då om varje gång. Vyn rastreras (iOS) och ritas i en
 * hårdvarutextur (Android), så att den bara ritas om när innehållet byts -
 * bilden laddar, högen växlar - och annars flyttas som en bild.
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BildDroppe } from './BildDroppe';
import { BILD_STEG_MS, BILD_TONING_MS, öppenPåDagen, type ÖppnaPåDagen } from '@/lib/bildBrickor';
import {
    BILDETIKETT_B, BILDETIKETT_TOPP, CHIP_GRATIS_BG, CHIP_GRATIS_BLÄCK, CHIP_KANT, CHIP_TID_BG, CHIP_TID_BLÄCK,
    ETIKETT_RAD_FÄRG, bildRad,
} from '@/lib/bildEtikett';
import { kapaEtikett } from '@/lib/kartlager';
import { ETIKETT_LUFT, type EtikettLäge } from '@/lib/bildEtikettLage';
import { KonturText } from './KonturText';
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
    öppna,
    läge = 'under',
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
    /** Dagens öppna (de populära och de bästa i bild, VADKUL#393/#449): de
     *  som inte börjar snart får klockslaget som chip. */
    öppna: ÖppnaPåDagen;
    /** Var etiketten står (lib/bildEtikettLage). */
    läge?: EtikettLäge;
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
    const rad = bildRad(aktuell, nuMs, öppenPåDagen(aktuell, öppna));
    const justera = läge === 'hoger' ? 'flex-start' : läge === 'vanster' ? 'flex-end' : 'center';
    const textJustering = läge === 'hoger' ? 'left' : läge === 'vanster' ? 'right' : 'center';
    const droppe = (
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
    );
    const etikett = (
        <View style={[styles.etikett, LÄGES_STIL[läge], { alignItems: justera }]} pointerEvents="none">
            <KonturText style={[styles.titel, { textAlign: textJustering }]} numberOfLines={2}>{kapaEtikett(aktuell.title)}</KonturText>
            {rad ? (
                <View style={[styles.rad, { justifyContent: justera }]}>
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
                    {rad.efter ? (
                        <View style={styles.efterYta}>
                            <KonturText style={styles.efter} numberOfLines={1}>{rad.efter}</KonturText>
                        </View>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
    // Förankringen per läge: droppens mitt står alltid på koordinaten och
    // spetsen BILDBRICKA_SPETS_LYFT ovanför den.
    const fäste = läge === 'over'
        ? { anchor: 'bottom' as const, offset: [0, -BILDBRICKA_SPETS_LYFT] as [number, number] }
        : läge === 'hoger'
            ? { anchor: 'bottom-left' as const, offset: [-B / 2, -BILDBRICKA_SPETS_LYFT] as [number, number] }
            : läge === 'vanster'
                ? { anchor: 'bottom-right' as const, offset: [B / 2, -BILDBRICKA_SPETS_LYFT] as [number, number] }
                : { anchor: 'top' as const, offset: [0, -(B + BILDBRICKA_SPETS_LYFT)] as [number, number] };
    return (
        <Marker
            id={`bild-${nyckel}`}
            lngLat={lngLat}
            anchor={fäste.anchor}
            offset={fäste.offset}
            onPress={() => onPress(aktuell)}
        >
            {/* En färdig bild som kartan flyttar (VADKUL#454): utan
                rastreringen ritades skuggan, droppens mask och konturtextens
                kopior om i varje bildruta medan kartan zoomade. */}
            <View
                style={läge === 'hoger' || läge === 'vanster' ? styles.radVy : styles.vy}
                collapsable={false}
                shouldRasterizeIOS
                renderToHardwareTextureAndroid
            >
                {läge === 'vanster' || läge === 'over' ? <>{etikett}{droppe}</> : <>{droppe}{etikett}</>}
            </View>
        </Marker>
    );
});

/** Luften mot droppen per läge. Under: koordinaten ligger
 *  BILDBRICKA_SPETS_LYFT under spetsen och titeln börjar strax under den
 *  (webbens text-offset 0,35 em) - samma tal som krockytan
 *  (lib/bildEtikettLage.etikettHörn). */
const LÄGES_STIL: Record<EtikettLäge, object> = {
    under: { marginTop: BILDBRICKA_SPETS_LYFT + BILDETIKETT_TOPP },
    over: { marginBottom: ETIKETT_LUFT },
    hoger: { marginLeft: ETIKETT_LUFT },
    vanster: { marginRight: ETIKETT_LUFT },
};

const styles = StyleSheet.create({
    vy: { width: VY_B, alignItems: 'center' },
    radVy: { flexDirection: 'row', alignItems: 'center' },
    etikett: { width: BILDETIKETT_B, gap: 2 },
    titel: { fontSize: 13, lineHeight: 16, fontWeight: '800', color: '#ffffff' },
    rad: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: BILDETIKETT_B },
    efterYta: { flexShrink: 1, minWidth: 0 },
    /** Webbens chipbild: 17 hög, 6 i sidled, rundning 6, tunn mörk kant. */
    chip: { height: 17, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, borderColor: CHIP_KANT, justifyContent: 'center' },
    chipTid: { backgroundColor: CHIP_TID_BG },
    chipGratis: { backgroundColor: CHIP_GRATIS_BG },
    chipText: { fontSize: 10.5, fontWeight: '700' },
    chipTidText: { color: CHIP_TID_BLÄCK },
    chipGratisText: { color: CHIP_GRATIS_BLÄCK },
    efter: { fontSize: 11, fontWeight: '700', color: ETIKETT_RAD_FÄRG },
});
