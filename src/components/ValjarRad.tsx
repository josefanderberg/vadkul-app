/**
 * En rad i väljarlistan (flera event på samma plats) - port av webbens rad i
 * apps/web/src/components/v2/EventCardGroupList.tsx (josefanderberg/VADKUL#424):
 *
 *  - TIDEN LÄNGST TILL VÄNSTER (webbens #376, Josef 8/12: "tiden ska ju vara
 *    längst åt vänster"): klockslaget i en kolumn med fast bredd före bilden,
 *    så tiderna står i lod genom hela högen. Utan klockslag är kolumnen tom.
 *  - BILDEN I RADENS HELA HÖJD (webbens #422, Josef 9/12: "Kan inte bilderna
 *    vara så stora. så de inte har margin eller padding uppe och nere"): en
 *    fyrkant på 64 pt från radens över- till underkant, utan rundning.
 *    Bildlösa rader har symbolen i samma kolumn.
 *  - Symbolen framför titeln på rader med bild, och inforaden "arrangör ·
 *    pris" (webbens groupRowMeta: arrangören, annars kategorin).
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
    return (
        <Pressable style={({ pressed }) => [styles.rad, pressed && styles.tryckt, harVarit && styles.dimmad]} onPress={onPress}>
            <Text style={styles.tid}>{väljarRadTid(e)}</Text>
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
    /** Webbens min-h-16 px-4 gap-3, ingen luft uppe och nere (#422). */
    rad: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingHorizontal: 16,
        backgroundColor: '#ffffff',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#e2e8f0',
    },
    tryckt: { backgroundColor: '#f1f5f9' },
    dimmad: { opacity: 0.5 },
    /** Webbens w-10 text-[13px] font-black tabular-nums. */
    tid: { width: 40, fontSize: 13, fontWeight: '900', color: '#0f172a', fontVariant: ['tabular-nums'] },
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
