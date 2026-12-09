/**
 * En rad i listan under eventkortet - webbens NearbyRow (components/v2/
 * EventCard.tsx) med dess TVÅ layouter:
 *
 *  - MED BILD (josefanderberg/VADKUL#424, webbens #427, Josef 9/12: "kanske
 *    större bild också. sen tycker jag inte den pågår, snart chipen är bra
 *    placerad ... gratis kan ju också vara med en sådan chip"): bilden 96 pt
 *    i radens hela höjd kant i kant mot vänster, titeln med symbolen framför
 *    (två rader), inforaden med TIDEN FÖRST ("19:00", sökradens form) och
 *    sedan avstånd, plats och pris, och brickraden längst ner (status,
 *    Gratis som ramad bricka, VADKUL). Ingen kategoritagg - symbolen säger
 *    det - och ingen pil. Mellan två bildrader ligger ett 8 pt band (#370,
 *    `band`) så varje event är avgränsat.
 *  - KOMPAKT: bilden längst till vänster i radens HELA höjd, titel +
 *    brickor och inforaden till höger (ägarbeslut 1/12, josefanderberg/
 *    VADKUL#334, Josef: "den bilden ska vara längst åt vänster. täcka 100% av
 *    höjden, om de inte har en bild så ska de bara visa sin symbol" + "så de
 *    blir flera bilder på varandra utan padding eller margin mellan varje
 *    event"). Ersätter emoji-cirkeln. Kolumnen ligger kant i kant mot
 *    listans vänsterkant och raderna står tätt - skiljelinjen går bara under
 *    textdelen, så bilderna ligger direkt på varandra. Bildlösa event, och
 *    bilder som inte laddar, visar emojin i samma ruta. Används även av
 *    sökskärmen (src/app/sok.tsx), som webbens sökark använder NearbyRow;
 *    `fråga` färgar sökträffen kartblå där.
 *
 * Bildflödet (kortets infovy) visar bara bildrader - en rad vars bild redan
 * är känd som trasig renderas inte alls där, och felar den medan raden syns
 * står ramen kvar tom så inget under hoppar (webbens keepFrame +
 * failedCoverImages, lib/listRad). Webbens viewport-koll (byta till kompakt
 * om raden ligger under kortets kant) har ingen motsvarighet här.
 *
 * `boostad` (Josef 4/11): guldstjärnan uppe till vänster - på bilden, eller
 * i bildkolumnen i den kompakta raden (webbens BoostStar i NearbyRow).
 *
 * `sökRad` (sökskärmen): eventets symbol står FRAMFÖR TITELN på varje rad,
 * och kolumnen visar bilden som alla kompakta rader (josefanderberg/
 * VADKUL#437, Josef 9/12: "det ska ju vara med bild om det finns och
 * symbolen ska vara före varje titel"). #395 lät symbolen ersätta bilden i
 * kolumnen. Kategoriordet behövs inte i inforaden - symbolen säger det.
 * Inforaden är sedan #400 (Josef 9/12: "Det räcker att bara 06:00 står man
 * fattar om det är tid. sen arrangör och sen hur långt det är dit") bara
 * "06:00 · arrangör · 2,3 km" - utan ikoner, som webbens sökrad (NearbyRow
 * med searchRow, utils/searchRow). `daterad` = textsökets rubriklösa lista,
 * där tiden bär dagen ("imorgon 06:00").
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
import { eventStatus, harBild, markeraTrasigBild, STATUS_BRICKA, sökArrangör, sökTid, tidsHint } from '@/lib/listRad';
import { normaliseraPris } from '@/lib/skapaEvent';
import { highlightSegments } from '@/lib/sok';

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
    radkort = false,
    onUtfälldVy,
    onPress,
}: {
    event: AppFeedEvent;
    km: number | null;
    nuMs: number;
    /** Bildlayouten när eventet har en bild (bildflödet, eller Visa bilder). */
    visaBild: boolean;
    /** Bildflödet: en rad utan visningsbar bild renderas inte alls. */
    baraMedBild?: boolean;
    /** Aktivt boostat (lib/boost) - stjärnan uppe till vänster. */
    boostad?: boolean;
    /** Normaliserad söktext (sökskärmen) - träffen i titeln i fetstil. */
    fråga?: string;
    /** Sökskärmen (#400, #437): symbolen framför titeln, ingen
     *  kategorietikett och inforaden "06:00 · arrangör · avstånd". Kolumnen
     *  visar bilden som vanligt. Bara kompakta raden. */
    sökRad?: boolean;
    /** Sökraden utan dagrubrik ovanför (textsöket): tiden bär dagen. */
    daterad?: boolean;
    /** Bildraden: 8 pt band ovanför (inte på dagens första rad, webbens #370). */
    band?: boolean;
    /** Bildraden utfälld på plats (VADKUL#436, webbens #430): bilden i 16:9
     *  överst, samma text under och `utfällning` sist. */
    utfälld?: boolean;
    utfällning?: React.ReactNode;
    /** Stads- och arrangörssidornas rad (VADKUL#444, webbens EventRowCard
     *  #442): alltid bildradens form, med symbolen i rutan utan bild. */
    radkort?: boolean;
    /** Utfälld rad har fått sin layout - listan scrollar fram den (#445). */
    onUtfälldVy?: (vy: View) => void;
    onPress: () => void;
}) {
    // Känd trasig länk vid mount → bildlös direkt (webben: 'fallback').
    const [bildOk] = useState(() => harBild(e));
    const [bildFel, setBildFel] = useState(false);
    // Den utfällda raden anmäler sig EN gång per utfällning, när den fått sin
    // layout - beskrivningen som landar senare scrollar inte igen.
    const utfälldVy = useRef<View>(null);
    const anmäld = useRef(false);
    useEffect(() => { if (!utfälld) anmäld.current = false; }, [utfälld]);
    const medBild = visaBild && bildOk;
    if (baraMedBild && !medBild) return null;
    const visarBild = medBild && !bildFel;

    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const status = eventStatus(e, nuMs);
    const bricka = status === 'later' ? null : STATUS_BRICKA[status];
    const hint = tidsHint(e, nuMs);
    const vadkul = ärEgetVadkulEvent(e as AppEvent);

    // KATEGORIN FÖRST i den kompakta raden, före avståndet (VADKUL#334, Josef
    // 1/12: "gärna vilken kategori det är åt vänster om hur långt det är till
    // eventet") - kortformen, samma ord som under markörerna. Bildraden (#427)
    // och sökskärmen (#437) visar symbolen framför titeln i stället; sökets
    // inforad är sökInfo nedan.
    const info = () => (
        <View style={styles.infoRad}>
            <View style={styles.etikett}>
                <Text style={styles.etikettText}>{k.kort.toUpperCase()}</Text>
            </View>
            <View style={styles.infoPost}>
                <Ikon namn="plats" storlek={10} färg="#64748b" />
                <Text style={styles.info} numberOfLines={1}>
                    {km != null ? `${formatKm(km)}  ` : ''}
                    <Text style={styles.infoPlats}>{e.locationName ?? ''}</Text>
                </Text>
            </View>
            {hint ? (
                <View style={[styles.infoPost, styles.infoTidPost]}>
                    <Ikon namn="tid" storlek={10} färg="#64748b" />
                    <Text style={styles.infoTid} numberOfLines={1}>{hint}</Text>
                </View>
            ) : null}
        </View>
    );
    // SÖKETS INFORAD (#400, Josef 9/12): "06:00 · arrangör · 2,3 km", utan
    // ikoner och kategorietikett - symbolen framför titeln säger redan vad
    // det är. Arrangören är det enda som kortas när det blir trångt, så tiden och
    // avståndet alltid syns. Port av webbens NearbyRow searchRow.
    const sökInfo = () => {
        const tid = sökTid(e, nuMs, daterad);
        const arrangör = sökArrangör(e);
        const delar: { nyckel: string; text: string; kortas: boolean }[] = [];
        if (tid) delar.push({ nyckel: 't', text: tid, kortas: false });
        if (arrangör) delar.push({ nyckel: 'a', text: arrangör, kortas: true });
        if (km != null) delar.push({ nyckel: 'k', text: formatKm(km), kortas: false });
        return (
            <View style={styles.sökInfoRad}>
                {delar.map((d, i) => (
                    <View key={d.nyckel} style={[styles.sökDel, d.kortas && styles.sökDelKortas]}>
                        {i > 0 ? <Text style={styles.sökPrick}>·</Text> : null}
                        <Text style={[styles.info, d.kortas && styles.sökKortas]} numberOfLines={1}>{d.text}</Text>
                    </View>
                ))}
            </View>
        );
    };
    const brickor = () => (
        <>
            {vadkul ? (
                <View style={[styles.bricka, styles.vadkulBricka]}>
                    <Text style={[styles.brickText, styles.vadkulText]}>VADKUL</Text>
                </View>
            ) : null}
            {bricka ? (
                <View style={[styles.bricka, { backgroundColor: bricka.bg }]}>
                    <Text style={[styles.brickText, { color: bricka.färg }]}>{bricka.text.toUpperCase()}</Text>
                </View>
            ) : null}
        </>
    );

    if (medBild || radkort) {
        // WEBBENS #427: bilden | titel, inforad och brickor. Tiden först i
        // sökradens form, sedan avstånd, plats och pris (Gratis står som
        // bricka i stället). Platsen är det enda som kortas.
        const tid = sökTid(e, nuMs, daterad);
        const pris = normaliseraPris(e.price);
        const gratis = pris === 'Gratis';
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
                ) : !medBild ? (
                    <View style={styles.bildRutaSymbol}>
                        <SymbolIkon emoji={emoji} category={String(e.category)} storlek={30} textStyle={styles.kolumnEmoji} />
                    </View>
                ) : null}
                {boostad ? <BoostStjärna liten style={styles.kolumnStjärna} /> : null}
            </>
        );
        const textBlock = (
                <View style={utfälld ? styles.bildTextUtfälld : styles.bildText}>
                    <View style={styles.bildTitelRad}>
                        <SymbolIkon emoji={emoji} category={String(e.category)} storlek={15} textStyle={styles.titelSymbol} />
                        <Text style={styles.bildRadTitel} numberOfLines={2}>{e.title}</Text>
                    </View>
                    <View style={styles.bildInfoRad}>
                        {tid ? <Text style={styles.bildInfoFast} numberOfLines={1}>{tid}</Text> : null}
                        <View style={styles.infoPost}>
                            <Ikon namn="plats" storlek={10} färg="#006AA7" />
                            <Text style={styles.bildInfoFast} numberOfLines={1}>{km != null ? formatKm(km) : 'Okänt avstånd'}</Text>
                        </View>
                        {e.locationName ? <Text style={styles.bildInfoPlats} numberOfLines={1}>{e.locationName}</Text> : null}
                        {pris && !gratis ? <Text style={styles.bildInfoFast} numberOfLines={1}>{pris}</Text> : null}
                    </View>
                    {harBrickor ? (
                        <View style={styles.bildBrickRad}>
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
                    style={[styles.utfälldRad, band && styles.bildRadBand]}
                    onLayout={() => {
                        if (anmäld.current || !onUtfälldVy || !utfälldVy.current) return;
                        anmäld.current = true;
                        const vy = utfälldVy.current;
                        requestAnimationFrame(() => onUtfälldVy(vy));
                    }}
                >
                    <Pressable style={({ pressed }) => [pressed && styles.tryckt]} onPress={onPress} accessibilityState={{ expanded: true }}>
                        {medBild ? <View style={styles.utfälldBild}>{bild}</View> : null}
                        {textBlock}
                    </Pressable>
                    {utfällning}
                </View>
            );
        }
        return (
            <Pressable style={({ pressed }) => [styles.bildRad, band && styles.bildRadBand, pressed && styles.tryckt]} onPress={onPress}>
                <View style={styles.bildRuta}>{bild}</View>
                {textBlock}
            </Pressable>
        );
    }

    // Sökraderna har också bilden i kolumnen (#437) - symbolen står framför
    // titeln i stället, även när kolumnen redan visar den (bildlösa event).
    const tumme = bildOk && !bildFel ? e.img : undefined;
    return (
        <Pressable style={({ pressed }) => [styles.kompakt, pressed && styles.tryckt]} onPress={onPress}>
            <View style={[styles.bildKolumn, vadkul && styles.bildKolumnVadkul]}>
                {tumme ? (
                    <Image
                        source={{ uri: tumme }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        transition={120}
                        recyclingKey={e.id}
                        priority="low"
                        onError={() => {
                            markeraTrasigBild(tumme);
                            setBildFel(true);
                        }}
                    />
                ) : (
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={26} textStyle={styles.kolumnEmoji} />
                )}
                {boostad ? <BoostStjärna liten style={styles.kolumnStjärna} /> : null}
            </View>
            <View style={styles.kompaktInnehåll}>
                <View style={styles.flex}>
                    <View style={styles.titelRad}>
                        {sökRad ? (
                            <SymbolIkon emoji={emoji} category={String(e.category)} storlek={15} textStyle={styles.titelSymbol} />
                        ) : null}
                        <Text style={styles.titel} numberOfLines={1}>
                            {fråga
                                ? highlightSegments(e.title, fråga).map((seg, i) => (
                                    <Text key={i} style={seg.hit ? styles.träff : undefined}>{seg.text}</Text>
                                ))
                                : e.title}
                        </Text>
                        {brickor()}
                    </View>
                    {sökRad ? sökInfo() : info()}
                </View>
                <Text style={styles.chevron}>›</Text>
            </View>
        </Pressable>
    );
}

const KANT = '#e2e8f0';

const styles = StyleSheet.create({
    tryckt: { backgroundColor: '#f1f5f9' },
    /** Bildraden (#427): vit platta, bilden kant i kant och texten bredvid. */
    bildRad: { flexDirection: 'row', alignItems: 'stretch', minHeight: 96, backgroundColor: '#ffffff' },
    /** Webbens #370: 8 pt band i hela bredden mellan två event. */
    bildRadBand: { borderTopWidth: 8, borderTopColor: KANT },
    /** Webbens w-24 self-stretch: 96 pt i radens hela höjd. */
    bildRuta: { width: 96, backgroundColor: KANT, overflow: 'hidden' },
    /** Bildlös radkort-rad (#444): symbolen mitt i rutan. */
    bildRutaSymbol: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    bildText: { flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: 12, paddingRight: 14, paddingVertical: 8 },
    /** Utfälld (#436): webbens aspect-[16/9] kant i kant, texten under. */
    utfälldRad: { backgroundColor: '#ffffff' },
    utfälldBild: { width: '100%', aspectRatio: 16 / 9, backgroundColor: KANT, overflow: 'hidden' },
    bildTextUtfälld: { paddingHorizontal: 16, paddingTop: 10 },
    bildTitelRad: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 2 },
    bildRadTitel: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 18, fontWeight: '900', color: '#000000' },
    bildInfoRad: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0, overflow: 'hidden' },
    bildInfoFast: { flexShrink: 0, fontSize: 11, fontWeight: '700', color: '#64748b' },
    bildInfoPlats: { flexShrink: 1, minWidth: 0, fontSize: 11, fontWeight: '700', color: '#64748b' },
    bildBrickRad: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, overflow: 'hidden' },
    /** Webbens Gratis-bricka: ramad i grönt. */
    gratisBricka: { borderWidth: 1, borderColor: '#10b981', paddingVertical: 1 },
    gratisText: { color: '#047857' },
    flex: { flex: 1, minWidth: 0 },
    /** Kompakta raden: bildkolumnen kant i kant, ingen luft mellan raderna -
     *  skiljelinjen står på textdelen (kompaktInnehåll), inte över kolumnen. */
    kompakt: { flexDirection: 'row', alignItems: 'stretch', backgroundColor: '#f8fafc' },
    /** Webbens w-16 i radens hela höjd (self-stretch). */
    bildKolumn: { width: 64, minHeight: 56, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    bildKolumnVadkul: { backgroundColor: '#ecfdf5' },
    kolumnEmoji: { fontSize: 24 },
    kolumnStjärna: { position: 'absolute', top: 4, left: 4 },
    kompaktInnehåll: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 12,
        paddingRight: 12,
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: KANT,
    },
    titelRad: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
    titel: { flexShrink: 1, fontSize: 14, fontWeight: '900', color: '#000000' },
    /** Sökradens symbol framför titeln (#437) - emojin när ikon saknas. */
    titelSymbol: { fontSize: 14 },
    /** Sökträffen - titeln är redan 900, så träffen får en kartblå färg. */
    träff: { color: '#006AA7' },
    bricka: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
    brickText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
    vadkulBricka: { backgroundColor: '#10b981' },
    vadkulText: { color: '#ffffff' },
    infoRad: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    /** Webbens kategorietikett i inforaden (bg-slate-200/80, text-[9px] versalt). */
    etikett: { flexShrink: 0, borderRadius: 999, backgroundColor: 'rgba(226,232,240,0.8)', paddingHorizontal: 6, paddingVertical: 1 },
    etikettText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6, color: '#475569' },
    /** Symbol + text (components/Ikon - inga emojier för tid/plats, 28/10). */
    infoPost: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 },
    infoTidPost: { flexShrink: 0 },
    info: { flexShrink: 1, fontSize: 11, fontWeight: '700', color: '#64748b' },
    infoPlats: { fontWeight: '700' },
    infoTid: { fontSize: 11, fontWeight: '700', color: '#64748b' },
    /** Sökets inforad (#400): delarna med en prick emellan, bara arrangören krymper. */
    sökInfoRad: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    sökDel: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
    sökDelKortas: { flexShrink: 1, minWidth: 0 },
    sökKortas: { flexShrink: 1 },
    sökPrick: { fontSize: 11, fontWeight: '700', color: '#cbd5e1', marginHorizontal: 5 },
    chevron: { fontSize: 20, color: '#94a3b8', marginTop: -2 },
});
