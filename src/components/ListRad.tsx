/**
 * En rad i listan under eventkortet - webbens NearbyRow (components/v2/
 * EventCard.tsx) med dess TVÅ layouter:
 *
 *  - MED BILD: bilden kant till kant överst (112 pt, webbens h-28), titeln
 *    OVANPÅ bilden med emojin till vänster och status-, VADKUL- och
 *    kategoribrickan i bildens högerkant, allt på en mörk gradient. Inforaden
 *    (avstånd · plats · tid) under bilden.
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
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BoostStjärna } from '@/components/BoostStjarna';
import { Ikon } from '@/components/Ikon';
import { ärEgetVadkulEvent, type AppEvent } from '@/lib/appEvent';
import { formatKm } from '@/lib/flerEvent';
import { kategoriFor } from '@/lib/kategorier';
import { eventStatus, harBild, markeraTrasigBild, STATUS_BRICKA, sökArrangör, sökTid, tidsHint } from '@/lib/listRad';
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
    onPress: () => void;
}) {
    // Känd trasig länk vid mount → bildlös direkt (webben: 'fallback').
    const [bildOk] = useState(() => harBild(e));
    const [bildFel, setBildFel] = useState(false);
    const medBild = visaBild && bildOk;
    if (baraMedBild && !medBild) return null;

    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const status = eventStatus(e, nuMs);
    const bricka = status === 'later' ? null : STATUS_BRICKA[status];
    const hint = tidsHint(e, nuMs);
    const vadkul = ärEgetVadkulEvent(e as AppEvent);

    // KATEGORIN FÖRST i den kompakta raden, före avståndet (VADKUL#334, Josef
    // 1/12: "gärna vilken kategori det är åt vänster om hur långt det är till
    // eventet") - kortformen, samma ord som under markörerna. Bildlayouten har
    // den redan på bilden. Sökskärmen (#437) visar symbolen framför titeln i
    // stället och har en egen inforad (sökInfo nedan).
    const info = (medKategori: boolean) => (
        <View style={styles.infoRad}>
            {medKategori ? (
                <View style={styles.etikett}>
                    <Text style={styles.etikettText}>{k.kort.toUpperCase()}</Text>
                </View>
            ) : null}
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
    const brickor = (påBild: boolean) => (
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
            {/* Kategorins KORTFORM nere till höger på bilden - samma ord som
                under markörerna på kartan (webben 16/9). Bara i bildlayouten. */}
            {påBild ? (
                <View style={[styles.bricka, styles.glasBricka]}>
                    <Text style={[styles.brickText, styles.glasText]}>{k.kort.toUpperCase()}</Text>
                </View>
            ) : null}
        </>
    );

    if (medBild) {
        return (
            <Pressable style={({ pressed }) => [styles.rad, pressed && styles.tryckt]} onPress={onPress}>
                <View style={styles.bildRam}>
                    {!bildFel ? (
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
                    ) : null}
                    <View style={styles.bildToning} pointerEvents="none">
                        {/* Vit platta bakom emojin (Josef 13/10: "så att det är en
                            vitbakgrund på den, så ser man den tydligare. kanske
                            lite opacity") - på bildens mörka toning försvann den. */}
                        <View style={styles.bildEmojiPlatta}>
                            <SymbolIkon emoji={emoji} category={String(e.category)} storlek={18} textStyle={styles.bildEmoji} />
                        </View>
                        <Text style={styles.bildTitel} numberOfLines={1}>{e.title}</Text>
                        {brickor(true)}
                    </View>
                    {boostad ? <BoostStjärna style={styles.bildStjärna} /> : null}
                </View>
                <View style={styles.underBild}>
                    <View style={styles.flex}>{info(false)}</View>
                    <Text style={styles.chevron}>›</Text>
                </View>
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
                        {brickor(false)}
                    </View>
                    {sökRad ? sökInfo() : info(true)}
                </View>
                <Text style={styles.chevron}>›</Text>
            </View>
        </Pressable>
    );
}

const KANT = '#e2e8f0';

const styles = StyleSheet.create({
    rad: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: KANT, backgroundColor: '#f8fafc' },
    tryckt: { backgroundColor: '#ffffff' },
    flex: { flex: 1, minWidth: 0 },
    bildRam: { height: 112, backgroundColor: KANT, overflow: 'hidden', justifyContent: 'flex-end' },
    /** Webbens bg-gradient-to-t from-black/75 via-black/35 to-transparent. */
    bildToning: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingTop: 28,
        paddingBottom: 8,
        experimental_backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0.75), rgba(0,0,0,0.35) 55%, rgba(0,0,0,0))',
    },
    bildEmojiPlatta: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(255,255,255,0.85)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bildEmoji: { fontSize: 17 },
    /** Boost-stjärnan uppe till vänster på bilden (webbens top-2 left-2.5). */
    bildStjärna: { position: 'absolute', top: 8, left: 10 },
    bildTitel: {
        flex: 1,
        minWidth: 0,
        fontSize: 14,
        fontWeight: '900',
        color: '#ffffff',
        textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    underBild: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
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
    glasBricka: { backgroundColor: 'rgba(255,255,255,0.25)' },
    glasText: { color: '#ffffff' },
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
