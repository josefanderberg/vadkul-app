/**
 * SÖKPILLEN UPPE TILL HÖGER (josefanderberg/VADKUL#312, port av webbens
 * apps/web/src/components/v2/SearchPeekButton.tsx från VADKUL#310).
 * Ägarbeslut 1/12, Josef: "så man fattar att det är både sök och filter ...
 * kanske bara stå sök vänster om den symbolen som är nu. minimalistisk" +
 * "de som har bilder. så när man klickar på sök alltså de som visas i
 * listan". Ersätter den runda filterknappen: EN vit pill
 * [bildstapel] Sök [filtersymbol], som öppnar sökskärmen som förut.
 *
 * Som webben: bildstapeln är små överlappande fyrkanter (28 px, rundade 7,
 * vit ring), den första överst längst till vänster - två på telefon, tre
 * från 640 px (webbens sm). Bilderna = listans översta event med bild
 * (lib/sokPillen); en bild som inte laddar ersätts av nästa i tur. Kartans
 * filter syns som en BLÅ PRICK på symbolen (webbens 6/10-recept - den
 * blåfyllda knappen är borta med cirkeln).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import type { PillBild } from '@/lib/sokPillen';
import { FilterIkon } from './FilterIkon';

const RUTA = 28;
const RING = 2;
/** Webbens -ml-3 mellan 28 px-rutor (ringen ligger utanpå där). */
const ÖVERLAPP = 12;
/** Webbens sm-brytpunkt: tre rutor från 640 px, annars två. */
const BRED_SKÄRM = 640;
const TEXT = '#334155';

export function SokPill<T extends { id: string }>({
    bilder,
    filterPå,
    höjd,
    onPress,
    onBredd,
}: {
    /** Listans översta event med bild, några i reserv utöver de som syns. */
    bilder: PillBild<T>[];
    filterPå: boolean;
    höjd: number;
    onPress: () => void;
    /** Pillens bredd - kartskärmen håller stadsplattan fri från den. */
    onBredd?: (px: number) => void;
}) {
    const { width } = useWindowDimensions();
    const [trasiga, setTrasiga] = useState<ReadonlySet<string>>(() => new Set());
    const max = width >= BRED_SKÄRM ? 3 : 2;
    const synliga = bilder.filter(b => !trasiga.has(b.img)).slice(0, max);

    return (
        <Pressable
            onPress={onPress}
            onLayout={(e: LayoutChangeEvent) => onBredd?.(Math.ceil(e.nativeEvent.layout.width))}
            style={({ pressed }) => [
                styles.pill,
                { height: höjd, borderRadius: höjd / 2, paddingLeft: synliga.length > 0 ? 8 - RING : 14 },
                pressed && styles.tryckt,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Sök och filtrera"
        >
            {synliga.length > 0 ? (
                <View style={styles.stapel} accessible={false}>
                    {synliga.map((b, i) => (
                        <View
                            key={b.e.id}
                            style={[styles.ruta, i > 0 && styles.rutaÖverlapp, { zIndex: synliga.length - i }]}
                        >
                            <Image
                                source={{ uri: b.img }}
                                style={styles.bild}
                                contentFit="cover"
                                transition={200}
                                recyclingKey={b.e.id}
                                onError={() => setTrasiga(prev => new Set(prev).add(b.img))}
                            />
                        </View>
                    ))}
                </View>
            ) : null}
            <View style={styles.sök}>
                <Text style={styles.sökText}>Sök</Text>
                <View>
                    <FilterIkon storlek={18} färg={TEXT} />
                    {filterPå ? <View style={styles.prick} /> : null}
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8 - RING,
        paddingRight: 12,
        backgroundColor: 'rgba(255,255,255,0.95)',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    tryckt: { transform: [{ scale: 0.95 }] },
    stapel: { flexDirection: 'row', alignItems: 'center' },
    /** Ringen är en vit kant runt 28 px-bilden (webbens ring-2 ligger utanpå). */
    ruta: {
        width: RUTA + RING * 2,
        height: RUTA + RING * 2,
        borderRadius: 7 + RING,
        borderWidth: RING,
        borderColor: '#ffffff',
        backgroundColor: '#e2e8f0',
        overflow: 'hidden',
    },
    rutaÖverlapp: { marginLeft: -(ÖVERLAPP + RING * 2) },
    bild: { width: RUTA, height: RUTA, borderRadius: 7 },
    sök: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    sökText: { fontSize: 15, fontWeight: '700', color: TEXT },
    /** Webbens filterprick: 8 px, kartblå, vit kant, i symbolens hörn. */
    prick: {
        position: 'absolute',
        top: -4,
        right: -4,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#006AA7',
        borderWidth: 1,
        borderColor: '#ffffff',
    },
});
