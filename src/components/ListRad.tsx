/**
 * En rad i appens eventlistor - SAMMA RAD I ALLA LISTOR (josefanderberg/
 * VADKUL#451, ägarbeslut 11/12, Josef: "alla listor med event kan egentligen
 * se likadana ut när de ändå är så lika nu. Känns som det bästa alternativet,
 * för bilder säljer ändå bra"). Port av webbens components/EventListRow
 * (EventRowSquare + EventRowText), som webbens NearbyRow, EventCardGroupList
 * och EventRowCard ritar med. Listan under kortet (bildflödet och listvyn),
 * sökskärmen (src/app/sok.tsx) och stads- och arrangörssidorna (`radkort`)
 * använder den här; väljarlistan har samma utseende i components/ValjarRad.
 *
 *  - Bilden 144 pt i fyrkant kant i kant till vänster i radens hela höjd
 *    (VADKUL#448, Josef: "fylla mer grafiskt även om raderna i listan blir
 *    högre"), symbolen i rutan när bild saknas eller inte laddar, boost-
 *    stjärnan i hörnet.
 *  - Titeln med symbolen framför - alltid - på upp till TRE rader (Josef:
 *    "kanske behövs 3 rader"). Sökträffen färgas kartblå (`fråga`).
 *  - Infon på TVÅ rader: tiden först i sökradens form ("19:00", datum i rader
 *    utan dagrubrik) och platsen - ARRANGÖREN på sökraderna (#400) - sedan
 *    avstånd och pris. Platsen/arrangören är det enda som kortas.
 *  - Brickraden längst ner: status, Gratis ramad och VADKUL. Ingen pil.
 *  - 8 pt band ovanför (`band`, inte på första raden, webbens #370).
 *
 * ERSÄTTER den kompakta raden (#334 smal bildkolumn, #400/#437 sökraden) och
 * bildradens 96 pt (#427). Varje lista behåller sitt beteende: bara de
 * listor som skickar `utfälld`/`utfällning` fäller ut raden (#436, webbens
 * #430) - bilden i 16:9 överst, samma text under och utfällningen sist.
 *
 * Bildflödet (kortets infovy, `baraMedBild`) visar bara rader med bild - en
 * rad vars bild redan är känd som trasig renderas inte alls där, och felar den
 * medan raden syns står ramen kvar tom så inget under hoppar (webbens
 * keepFrame + failedCoverImages, lib/listRad). Övriga listor visar symbolen.
 */
import { SymbolIkon } from '@/components/SymbolIkon';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BoostStjärna } from '@/components/BoostStjarna';
import { Ikon } from '@/components/Ikon';
import { ärEgetVadkulEvent, type AppEvent } from '@/lib/appEvent';
import { formatKm } from '@/lib/flerEvent';
import { kategoriFor } from '@/lib/kategorier';
import { eventStatus, harBild, markeraTrasigBild, STATUS_BRICKA, sökArrangör, sökTid } from '@/lib/listRad';
import { normaliseraPris } from '@/lib/skapaEvent';
import { highlightSegments } from '@/lib/sok';

/** Bandet ovanför en rad (webbens border-t-8). */
export const RAD_BAND = 8;
/** Bildrutans sida och radens minsta höjd (webbens w-36/min-h-36). */
export const RAD_BILD = 144;

export function ListRad({
    event: e,
    km,
    nuMs,
    visaBild,
    baraMedBild = false,
    boostad = false,
    fråga,
    sökRad = false,
    daterad = false,
    band = false,
    utfälld = false,
    utfällning = null,
    onUtfälldVy,
    onPress,
}: {
    event: AppFeedEvent;
    km: number | null;
    nuMs: number;
    /** Bildflödet: en trasig bild som syns lämnar en tom ram i stället för
     *  symbolen. Raden ser likadan ut i alla listor (#451). */
    visaBild: boolean;
    /** Bildflödet: en rad utan visningsbar bild renderas inte alls. */
    baraMedBild?: boolean;
    /** Aktivt boostat (lib/boost) - stjärnan uppe till vänster. */
    boostad?: boolean;
    /** Normaliserad söktext (sökskärmen) - träffen i titeln i kartblått. */
    fråga?: string;
    /** Sökskärmen (#400): arrangören efter tiden i stället för platsen. */
    sökRad?: boolean;
    /** Raden utan dagrubrik ovanför (textsöket): tiden bär dagen. */
    daterad?: boolean;
    /** 8 pt band ovanför (inte på listans/dagens första rad, webbens #370). */
    band?: boolean;
    /** Raden utfälld på plats (VADKUL#436, webbens #430): bilden i 16:9
     *  överst, samma text under och `utfällning` sist. */
    utfälld?: boolean;
    utfällning?: React.ReactNode;
    /** Stads- och arrangörssidornas rad (VADKUL#444, webbens EventRowCard).
     *  Sedan #451 samma rad som alla listor; kvar för anroparnas skull. */
    radkort?: boolean;
    /** Utfälld rad har fått sin layout - listan lägger den under dagrubriken
     *  (#452). `bandHöjd` = bandet ovanför bilden i vyns mått. */
    onUtfälldVy?: (vy: View, bandHöjd: number) => void;
    onPress: () => void;
}) {
    // Känd trasig länk vid mount → bildlös direkt (webben: 'fallback').
    const [bildOk] = useState(() => harBild(e));
    const [bildFel, setBildFel] = useState(false);
    // Den utfällda raden anmäler sig EN gång per utfällning, när den fått sin
    // layout - beskrivningen som landar senare flyttar den inte igen.
    const utfälldVy = useRef<View>(null);
    const anmäld = useRef(false);
    useEffect(() => { if (!utfälld) anmäld.current = false; }, [utfälld]);
    const medBild = visaBild && bildOk;
    if (baraMedBild && !medBild) return null;
    const visarBild = bildOk && !bildFel;
    // Bildflödet: en bild som felar medan raden syns lämnar ramen tom.
    const tomRam = medBild && bildFel;

    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const status = eventStatus(e, nuMs);
    const bricka = status === 'later' ? null : STATUS_BRICKA[status];
    const vadkul = ärEgetVadkulEvent(e as AppEvent);
    const tid = sökTid(e, nuMs, daterad);
    const plats = sökRad ? sökArrangör(e) : (e.locationName || null);
    const pris = normaliseraPris(e.price);
    const gratis = pris === 'Gratis';
    const visaPris = !!pris && !gratis;
    const harBrickor = !!bricka || gratis || vadkul;

    const bild = (
        <>
            {visarBild ? (
                <Image
                    source={{ uri: e.img }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    transition={120}
                    recyclingKey={e.id}
                    priority="low"
                    onError={() => {
                        if (e.img) markeraTrasigBild(e.img);
                        setBildFel(true);
                    }}
                />
            ) : !tomRam ? (
                <View style={[styles.rutaSymbol, vadkul && styles.rutaVadkul]}>
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={36} textStyle={styles.rutaEmoji} />
                </View>
            ) : null}
            {boostad ? <BoostStjärna style={styles.stjärna} /> : null}
        </>
    );
    const textBlock = (
        <View style={utfälld ? styles.textUtfälld : styles.text}>
            <View style={styles.titelRad}>
                <SymbolIkon emoji={emoji} category={String(e.category)} storlek={15} textStyle={styles.titelSymbol} />
                <Text style={styles.titel} numberOfLines={3}>
                    {fråga
                        ? highlightSegments(e.title, fråga).map((seg, i) => (
                            <Text key={i} style={seg.hit ? styles.träff : undefined}>{seg.text}</Text>
                        ))
                        : e.title}
                </Text>
            </View>
            {/* NÄR OCH VAR: tiden först, sedan platsen eller arrangören. */}
            {tid || plats ? (
                <View style={styles.infoRad}>
                    {tid ? <Text style={[styles.info, styles.infoFast]} numberOfLines={1}>{tid}</Text> : null}
                    {tid && plats ? <Text style={styles.prick}>·</Text> : null}
                    {plats ? <Text style={[styles.info, styles.infoKortas]} numberOfLines={1}>{plats}</Text> : null}
                </View>
            ) : null}
            {/* Avstånd och pris (Gratis står som bricka). */}
            {km != null || visaPris ? (
                <View style={styles.infoRad2}>
                    {km != null ? (
                        <View style={styles.infoPost}>
                            <Ikon namn="plats" storlek={10} färg="#006AA7" />
                            <Text style={[styles.info, styles.infoFast]} numberOfLines={1}>{formatKm(km)}</Text>
                        </View>
                    ) : null}
                    {visaPris ? <Text style={[styles.info, styles.infoFast]} numberOfLines={1}>{pris}</Text> : null}
                </View>
            ) : null}
            {harBrickor ? (
                <View style={styles.brickRad}>
                    {bricka ? (
                        <View style={[styles.bricka, { backgroundColor: bricka.bg }]}>
                            <Text style={[styles.brickText, { color: bricka.färg }]}>{bricka.text.toUpperCase()}</Text>
                        </View>
                    ) : null}
                    {gratis ? (
                        <View style={[styles.bricka, styles.gratisBricka]}>
                            <Text style={[styles.brickText, styles.gratisText]}>GRATIS</Text>
                        </View>
                    ) : null}
                    {vadkul ? (
                        <View style={[styles.bricka, styles.vadkulBricka]}>
                            <Text style={[styles.brickText, styles.vadkulText]}>VADKUL</Text>
                        </View>
                    ) : null}
                </View>
            ) : null}
        </View>
    );

    // UTFÄLLD (#436): bilden kant i kant i 16:9 överst, samma text under
    // och utfällningen sist. Trycket på bilden eller texten fäller ihop.
    if (utfälld) {
        return (
            <View
                ref={utfälldVy}
                style={[styles.utfälldRad, band && styles.band]}
                onLayout={() => {
                    if (anmäld.current || !onUtfälldVy || !utfälldVy.current) return;
                    anmäld.current = true;
                    const vy = utfälldVy.current;
                    requestAnimationFrame(() => onUtfälldVy(vy, band ? RAD_BAND : 0));
                }}
            >
                <Pressable style={({ pressed }) => [pressed && styles.tryckt]} onPress={onPress} accessibilityState={{ expanded: true }}>
                    {bildOk ? <View style={styles.utfälldBild}>{bild}</View> : null}
                    {textBlock}
                </Pressable>
                {utfällning}
            </View>
        );
    }
    return (
        <Pressable style={({ pressed }) => [styles.rad, band && styles.band, pressed && styles.tryckt]} onPress={onPress}>
            <View style={styles.ruta}>{bild}</View>
            {textBlock}
        </Pressable>
    );
}

const KANT = '#e2e8f0';

const styles = StyleSheet.create({
    tryckt: { backgroundColor: '#f1f5f9' },
    /** Vit platta, bilden kant i kant och texten bredvid (webbens min-h-36). */
    rad: { flexDirection: 'row', alignItems: 'stretch', minHeight: RAD_BILD, backgroundColor: '#ffffff' },
    /** Webbens #370: 8 pt band i hela bredden mellan två event. */
    band: { borderTopWidth: RAD_BAND, borderTopColor: KANT },
    /** Webbens w-36 self-stretch: 144 pt i radens hela höjd. */
    ruta: { width: RAD_BILD, backgroundColor: KANT, overflow: 'hidden' },
    /** Bildlös rad: symbolen mitt i rutan. */
    rutaSymbol: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    rutaVadkul: { backgroundColor: '#ecfdf5' },
    rutaEmoji: { fontSize: 34 },
    stjärna: { position: 'absolute', top: 4, left: 4 },
    text: { flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: 12, paddingRight: 16, paddingVertical: 10 },
    /** Utfälld (#436): webbens aspect-[16/9] kant i kant, texten under. */
    utfälldRad: { backgroundColor: '#ffffff' },
    utfälldBild: { width: '100%', aspectRatio: 16 / 9, backgroundColor: KANT, overflow: 'hidden' },
    textUtfälld: { paddingHorizontal: 16, paddingTop: 10 },
    titelRad: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 2 },
    titel: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 18, fontWeight: '900', color: '#000000' },
    /** Symbolen framför titeln - emojin när ikon saknas. */
    titelSymbol: { fontSize: 14 },
    /** Sökträffen - titeln är redan 900, så träffen får en kartblå färg. */
    träff: { color: '#006AA7' },
    infoRad: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    infoRad2: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 2, marginTop: 2 },
    infoPost: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    info: { fontSize: 11, fontWeight: '700', color: '#64748b' },
    infoFast: { flexShrink: 0 },
    infoKortas: { flexShrink: 1, minWidth: 0 },
    prick: { fontSize: 11, fontWeight: '700', color: '#cbd5e1', marginHorizontal: 5 },
    brickRad: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, overflow: 'hidden' },
    bricka: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
    brickText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
    /** Webbens Gratis-bricka: ramad i grönt. */
    gratisBricka: { borderWidth: 1, borderColor: '#10b981', paddingVertical: 1 },
    gratisText: { color: '#047857' },
    vadkulBricka: { backgroundColor: '#10b981' },
    vadkulText: { color: '#ffffff' },
});
