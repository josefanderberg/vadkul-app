/**
 * En rad i väljarlistan (flera event på samma plats) - port av webbens rad i
 * apps/web/src/components/v2/EventCardGroupList.tsx (josefanderberg/VADKUL#424).
 *
 * SAMMA RAD SOM ALLA LISTOR (VADKUL#451, ägarbeslut 11/12, Josef: "alla
 * listor med event kan egentligen se likadana ut när de ändå är så lika nu")
 * - samma utseende som components/ListRad (webbens components/EventListRow):
 *  - bilden 144 pt i fyrkant kant i kant till vänster i radens hela höjd
 *    (#422/#448), symbolen i rutan när bild saknas;
 *  - titeln med symbolen framför på upp till tre rader;
 *  - infon på två rader: "20:00 · arrangör" (tiden i inforaden, #446; webbens
 *    groupRowMeta: arrangören, annars kategorin) och sedan priset;
 *  - brickorna längst ner: Har varit, Gratis och VADKUL. Ingen pil;
 *  - 8 pt band ovanför (`band`, inte på dagens första rad).
 */
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BoostStjärna } from '@/components/BoostStjarna';
import { RAD_BAND, RAD_BILD } from '@/components/ListRad';
import { SymbolIkon } from '@/components/SymbolIkon';
import { ärEgetVadkulEvent, type AppEvent } from '@/lib/appEvent';
import { kategoriFor } from '@/lib/kategorier';
import { harBild } from '@/lib/listRad';
import { normaliseraPris } from '@/lib/skapaEvent';
import { väljarRadInfo, väljarRadTid } from '@/lib/valjarRad';

export function VäljarRad({
    event: e,
    boostad = false,
    harVarit = false,
    band = false,
    onPress,
}: {
    event: AppFeedEvent;
    boostad?: boolean;
    /** Passerad: dämpad, "Har varit" i brickraden. */
    harVarit?: boolean;
    /** 8 pt band ovanför (inte på dagens första rad). */
    band?: boolean;
    onPress: () => void;
}) {
    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const bild = harBild(e) ? e.img : undefined;
    const { vem, pris } = väljarRadInfo(e, k.label, normaliseraPris(e.price));
    const tid = väljarRadTid(e);
    const gratis = pris === 'Gratis';
    const vadkul = ärEgetVadkulEvent(e as AppEvent);
    const harBrickor = harVarit || gratis || vadkul;
    return (
        <Pressable style={({ pressed }) => [styles.rad, band && styles.band, pressed && styles.tryckt, harVarit && styles.dimmad]} onPress={onPress}>
            <View style={styles.ruta}>
                {bild ? (
                    <Image source={{ uri: bild }} style={StyleSheet.absoluteFill} contentFit="cover" transition={100} recyclingKey={e.id} />
                ) : (
                    <View style={[styles.rutaSymbol, vadkul && styles.rutaVadkul]}>
                        <SymbolIkon emoji={emoji} category={String(e.category)} storlek={36} />
                    </View>
                )}
                {boostad && !harVarit ? <BoostStjärna style={styles.stjärna} /> : null}
            </View>
            <View style={styles.text}>
                <View style={styles.titelRad}>
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={15} />
                    <Text style={styles.titel} numberOfLines={3}>{e.title}</Text>
                </View>
                <View style={styles.infoRad}>
                    {tid ? <Text style={[styles.info, styles.fast]}>{tid}</Text> : null}
                    {tid ? <Text style={styles.prick}>·</Text> : null}
                    <Text style={[styles.info, styles.kortas]} numberOfLines={1}>{vem}</Text>
                </View>
                {pris && !gratis ? <Text style={[styles.info, styles.rad2]} numberOfLines={1}>{pris}</Text> : null}
                {harBrickor ? (
                    <View style={styles.brickRad}>
                        {harVarit ? (
                            <View style={[styles.bricka, styles.harVaritBricka]}>
                                <Text style={[styles.brickText, styles.harVaritText]}>HAR VARIT</Text>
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
        </Pressable>
    );
}

const KANT = '#e2e8f0';

const styles = StyleSheet.create({
    /** Samma platta som ListRad: bilden kant i kant, minst lika hög som bred. */
    rad: { flexDirection: 'row', alignItems: 'stretch', minHeight: RAD_BILD, backgroundColor: '#ffffff' },
    band: { borderTopWidth: RAD_BAND, borderTopColor: KANT },
    tryckt: { backgroundColor: '#f1f5f9' },
    dimmad: { opacity: 0.5 },
    ruta: { width: RAD_BILD, backgroundColor: KANT, overflow: 'hidden' },
    rutaSymbol: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    rutaVadkul: { backgroundColor: '#ecfdf5' },
    stjärna: { position: 'absolute', top: 4, left: 4 },
    text: { flex: 1, minWidth: 0, justifyContent: 'center', paddingLeft: 12, paddingRight: 16, paddingVertical: 10 },
    titelRad: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 2 },
    titel: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 18, fontWeight: '900', color: '#000000' },
    infoRad: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    info: { fontSize: 11, fontWeight: '700', color: '#64748b' },
    fast: { flexShrink: 0, fontVariant: ['tabular-nums'] },
    kortas: { flexShrink: 1, minWidth: 0 },
    prick: { fontSize: 11, fontWeight: '700', color: '#cbd5e1', marginHorizontal: 5 },
    rad2: { marginTop: 2 },
    brickRad: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, overflow: 'hidden' },
    bricka: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
    brickText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
    harVaritBricka: { backgroundColor: '#cbd5e1' },
    harVaritText: { color: '#334155' },
    gratisBricka: { borderWidth: 1, borderColor: '#10b981', paddingVertical: 1 },
    gratisText: { color: '#047857' },
    vadkulBricka: { backgroundColor: '#10b981' },
    vadkulText: { color: '#ffffff' },
});
