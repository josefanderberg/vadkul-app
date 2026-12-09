/**
 * En rad i väljarlistan (flera event på samma plats) - port av webbens rad i
 * apps/web/src/components/v2/EventCardGroupList.tsx (josefanderberg/VADKUL#424):
 *
 *  - BILDEN LÄNGST TILL VÄNSTER I RADENS HELA HÖJD (webbens #422, Josef 9/12:
 *    "Kan inte bilderna vara så stora. så de inte har margin eller padding
 *    uppe och nere"): en fyrkant på 64 pt kant i kant mot listans vänsterkant,
 *    utan rundning. Bildlösa rader har symbolen i samma kolumn.
 *  - TIDEN I INFORADEN, INTE I EN EGEN KOLUMN (VADKUL#446, Josef 9/12 om
 *    webbens #376-kolumn i appen: "där blir tiden så den byter rad det står
 *    20:0 0 ... Kanske inte ska ha den designen på appen. ha tiden som vanligt
 *    vid den andra infon och bilden längst åt vänster"): "20:00 · arrangör ·
 *    pris" (webbens groupRowMeta: arrangören, annars kategorin).
 *  - Symbolen framför titeln på rader med bild.
 */
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BoostStjärna } from '@/components/BoostStjarna';
import { SymbolIkon } from '@/components/SymbolIkon';
import { kategoriFor } from '@/lib/kategorier';
import { harBild } from '@/lib/listRad';
import { normaliseraPris } from '@/lib/skapaEvent';
import { väljarRadInfo, väljarRadTid } from '@/lib/valjarRad';

export function VäljarRad({
    event: e,
    boostad = false,
    harVarit = false,
    onPress,
}: {
    event: AppFeedEvent;
    boostad?: boolean;
    /** Passerad: dämpad, "· har varit" i inforaden. */
    harVarit?: boolean;
    onPress: () => void;
}) {
    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const bild = harBild(e) ? e.img : undefined;
    const { vem, pris } = väljarRadInfo(e, k.label, normaliseraPris(e.price));
    const tid = väljarRadTid(e);
    return (
        <Pressable style={({ pressed }) => [styles.rad, pressed && styles.tryckt, harVarit && styles.dimmad]} onPress={onPress}>
            <View style={styles.bildKolumn}>
                {bild ? (
                    <Image source={{ uri: bild }} style={StyleSheet.absoluteFill} contentFit="cover" transition={100} recyclingKey={e.id} />
                ) : (
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={24} />
                )}
                {boostad && !harVarit ? <BoostStjärna liten style={styles.stjärna} /> : null}
            </View>
            <View style={styles.text}>
                <View style={styles.titelRad}>
                    {bild ? <SymbolIkon emoji={emoji} category={String(e.category)} storlek={14} /> : null}
                    <Text style={styles.titel} numberOfLines={1}>{e.title}</Text>
                </View>
                <View style={styles.infoRad}>
                    {tid ? <Text style={styles.tid}>{`${tid} · `}</Text> : null}
                    <Text style={styles.vem} numberOfLines={1}>{vem}</Text>
                    {pris ? <Text style={styles.fast}>{` · ${pris}`}</Text> : null}
                    {harVarit ? <Text style={styles.fast}> · har varit</Text> : null}
                </View>
            </View>
            <Text style={styles.chevron}>›</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    /** Webbens min-h-16 gap-3, ingen luft uppe och nere (#422) - och bilden
     *  kant i kant mot vänster (#446), så bara höger luft. */
    rad: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingRight: 16,
        backgroundColor: '#ffffff',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#e2e8f0',
    },
    tryckt: { backgroundColor: '#f1f5f9' },
    dimmad: { opacity: 0.5 },
    /** Klockslaget först i inforaden, lite fetare än resten. */
    tid: { flexShrink: 0, fontSize: 11, fontWeight: '800', color: '#334155', fontVariant: ['tabular-nums'] },
    /** Webbens w-16 self-stretch: fyrkanten i radens hela höjd. */
    bildKolumn: {
        width: 64,
        alignSelf: 'stretch',
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    stjärna: { position: 'absolute', top: 4, left: 4 },
    text: { flex: 1, minWidth: 0, paddingVertical: 10 },
    titelRad: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    titel: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: '#1e293b' },
    infoRad: { flexDirection: 'row', alignItems: 'center', marginTop: 2, minWidth: 0 },
    vem: { flexShrink: 1, minWidth: 0, fontSize: 11, fontWeight: '600', color: '#64748b' },
    fast: { flexShrink: 0, fontSize: 11, fontWeight: '600', color: '#64748b' },
    chevron: { fontSize: 20, color: '#94a3b8', marginTop: -2 },
});
