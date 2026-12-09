/**
 * DEN VALDA BRICKAN STOR MED BILD (josefanderberg/VADKUL#418, Josef 9/12:
 * "Även valda med bild"). Port av webbens valda DOM-markör (.pin-photo,
 * .pin-cat och badge-count i apps/web/src/components/v2/V2Map.tsx, bilden i
 * v2MapSelectedInfo.ts): eventets bild fyller droppen, kategorimärket står nere
 * till vänster och "+N" uppe till höger. Måtten bor i lib/valdBild (testade).
 *
 * En vanlig vy på kartan (MapLibre RN Marker) ovanpå den valda GL-brickan,
 * med spetsen på samma punkt: appens brickor är förbakade bilder, och ett
 * foto kan inte ritas in i dem utan en native-modul. Utan användbar bild ritas
 * ingenting - då står den valda GL-brickan kvar som förut. Droppen står i sin
 * stora storlek direkt (webbens #405) med kategorins färg och symbol medan
 * bilden laddar; miniatyren är platshållare (webbens #402).
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SymbolIkon } from './SymbolIkon';
import { kategoriFor } from '@/lib/kategorier';
import {
    VALD_ANTAL, VALD_ANTAL_H, VALD_BILD_LÅDA, VALD_BILD_S, VALD_MÄRKE, VALD_MÄRKE_D, VALD_SPETS_LYFT,
    iLådan, valdAntalText, valdBildKällor,
} from '@/lib/valdBild';

const S = VALD_BILD_S;
const B = VALD_BILD_LÅDA;
const R = S / 2;
// Den vridna fyrkanten: tre runda hörn och spetsen (nere till höger före
// vridningen = rakt ner efter 45°), som webbens roundRect [r, r, 0, r].
const DROPPE = {
    position: 'absolute' as const,
    left: (B - S) / 2,
    top: (B - S) / 2,
    width: S,
    height: S,
    borderTopLeftRadius: R,
    borderTopRightRadius: R,
    borderBottomLeftRadius: R,
    borderBottomRightRadius: 0,
    transform: [{ rotate: '45deg' }],
};
// Bilden vrids tillbaka och täcker hela fyrkantens diagonal (webbens 142 %).
const BILD_SIDA = S * Math.SQRT2;
const BILD_KANT = (S - BILD_SIDA) / 2;

export function ValdBild({
    lngLat,
    img,
    category,
    emoji,
    kvar,
    onPress,
}: {
    /** Den valda brickans koordinat (spetsen). */
    lngLat: LngLat;
    /** Eventets omslag (AppFeedEvent.img). */
    img?: string | null;
    category: string;
    emoji?: string | null;
    /** "+N" att bläddra till på platsen; 0 = ingen siffra. */
    kvar: number;
    /** Trycket på droppen - samma som ett tryck på den valda brickan. */
    onPress?: () => void;
}) {
    const källor = useMemo(() => valdBildKällor(img), [img]);
    if (!källor) return null;
    const färg = kategoriFor(category).hex;
    const märke = iLådan(VALD_MÄRKE);
    const antal = iLådan(VALD_ANTAL);
    const antalText = valdAntalText(kvar);
    return (
        <Marker
            id="vald-bild"
            lngLat={lngLat}
            anchor="bottom"
            offset={[0, -VALD_SPETS_LYFT]}
            onPress={onPress}
        >
            <View style={styles.låda} accessibilityLabel="Valt event">
                <View style={[DROPPE, styles.kropp, { backgroundColor: färg }]}>
                    {/* Symbolen syns medan bilden laddar (och om den inte går att hämta). */}
                    <View style={styles.symbol}>
                        <SymbolIkon emoji={emoji} category={category} storlek={S * 0.42} färg="#ffffff" />
                    </View>
                    <Image
                        source={{ uri: källor.bild }}
                        placeholder={källor.platshållare ? { uri: källor.platshållare } : undefined}
                        contentFit="cover"
                        transition={150}
                        style={styles.bild}
                        accessible={false}
                    />
                </View>
                {/* Ramen ovanpå bilden, i kategorins färg (webbens vald-ring). */}
                <View pointerEvents="none" style={[DROPPE, styles.ram, { borderColor: färg }]} />
                <View pointerEvents="none" style={[styles.märke, { left: märke.left - VALD_MÄRKE_D / 2, top: märke.top - VALD_MÄRKE_D / 2, backgroundColor: färg }]}>
                    <SymbolIkon emoji={emoji} category={category} storlek={VALD_MÄRKE_D * 0.6} färg="#ffffff" />
                </View>
                {antalText ? (
                    <View pointerEvents="none" style={[styles.antal, { left: antal.left - VALD_ANTAL_H / 2, top: antal.top - VALD_ANTAL_H / 2 }]}>
                        <Text style={styles.antalText}>{antalText}</Text>
                    </View>
                ) : null}
            </View>
        </Marker>
    );
}

const styles = StyleSheet.create({
    låda: { width: B, height: B },
    kropp: { overflow: 'hidden' },
    symbol: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: S,
        height: S,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: '-45deg' }],
    },
    bild: {
        position: 'absolute',
        left: BILD_KANT,
        top: BILD_KANT,
        width: BILD_SIDA,
        height: BILD_SIDA,
        transform: [{ rotate: '-45deg' }],
    },
    ram: {
        borderWidth: 3,
        backgroundColor: 'transparent',
        shadowColor: '#000000',
        shadowOpacity: 0.35,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
    },
    märke: {
        position: 'absolute',
        width: VALD_MÄRKE_D,
        height: VALD_MÄRKE_D,
        borderRadius: VALD_MÄRKE_D / 2,
        borderWidth: 2,
        borderColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    antal: {
        position: 'absolute',
        minWidth: VALD_ANTAL_H,
        height: VALD_ANTAL_H,
        paddingHorizontal: 6,
        borderRadius: VALD_ANTAL_H / 2,
        backgroundColor: '#ffffff',
        borderWidth: 1.5,
        borderColor: 'rgba(15,23,42,0.25)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    antalText: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
});
