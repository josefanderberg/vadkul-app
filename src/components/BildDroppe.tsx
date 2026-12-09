/**
 * BILDDROPPEN: eventets bild fyller en bricka-droppe, kategorimärket står nere
 * till vänster och "+N" uppe till höger. Port av webbens valda DOM-markör
 * (.pin-photo, .pin-cat och badge-count i apps/web/src/components/v2/V2Map.tsx)
 * och webbens bildbrickor (photoTipCover i v2MapBricka.ts: bilden går hela
 * vägen ner till spetsen, #407). Delas av den valda (components/ValdBild,
 * VADKUL#418) och bildbrickorna (components/BildBricka, VADKUL#443); måtten
 * bor i lib/valdBild (droppMått, testade).
 *
 * Droppen står i sin storlek direkt med kategorins färg och symbol medan
 * bilden laddar (webbens #405); miniatyren är platshållare (webbens #402).
 */
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { SymbolIkon } from './SymbolIkon';
import { kategoriFor } from '@/lib/kategorier';
import { VALD_ANTAL_H, iLådanFör, valdAntalText, type DroppMått } from '@/lib/valdBild';

type Stilar = ReturnType<typeof skapaStilar>;
const STILAR = new Map<number, Stilar>();

function skapaStilar(m: DroppMått) {
    const S = m.s;
    const B = m.låda;
    const R = S / 2;
    // Bilden vrids tillbaka och täcker hela fyrkantens diagonal (webbens 142 %).
    const bildSida = S * Math.SQRT2;
    const bildKant = (S - bildSida) / 2;
    return StyleSheet.create({
        låda: { width: B, height: B },
        // Den vridna fyrkanten: tre runda hörn och spetsen (nere till höger
        // före vridningen = rakt ner efter 45°), som webbens roundRect [r, r, 0, r].
        droppe: {
            position: 'absolute',
            left: (B - S) / 2,
            top: (B - S) / 2,
            width: S,
            height: S,
            borderTopLeftRadius: R,
            borderTopRightRadius: R,
            borderBottomLeftRadius: R,
            borderBottomRightRadius: 0,
            transform: [{ rotate: '45deg' }],
        },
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
            left: bildKant,
            top: bildKant,
            width: bildSida,
            height: bildSida,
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
            width: m.märkeD,
            height: m.märkeD,
            borderRadius: m.märkeD / 2,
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
}

function stilarFör(m: DroppMått): Stilar {
    let s = STILAR.get(m.s);
    if (!s) {
        s = skapaStilar(m);
        STILAR.set(m.s, s);
    }
    return s;
}

export function BildDroppe({
    mått,
    bild,
    platshållare,
    category,
    emoji,
    antal,
    etikett,
    toning = 150,
}: {
    mått: DroppMått;
    /** Bilden (originalet) och miniatyren som platshållare (lib/valdBild.valdBildKällor). */
    bild: string;
    platshållare: string | null;
    category: string;
    emoji?: string | null;
    /** "+N"-siffran; 0 = ingen. */
    antal: number;
    etikett: string;
    /** Övertoningen när bilden byts (ms) - högens växling tonar längre (#445). */
    toning?: number;
}) {
    const st = stilarFör(mått);
    const färg = kategoriFor(category).hex;
    const märke = iLådanFör(mått, mått.märke);
    const antalPunkt = iLådanFör(mått, mått.antal);
    const antalText = valdAntalText(antal);
    return (
        <View style={st.låda} accessibilityLabel={etikett}>
            <View style={[st.droppe, st.kropp, { backgroundColor: färg }]}>
                {/* Symbolen syns medan bilden laddar (och om den inte går att hämta). */}
                <View style={st.symbol}>
                    <SymbolIkon emoji={emoji} category={category} storlek={mått.s * 0.42} färg="#ffffff" />
                </View>
                <Image
                    source={{ uri: bild }}
                    placeholder={platshållare ? { uri: platshållare } : undefined}
                    contentFit="cover"
                    transition={toning}
                    style={st.bild}
                    accessible={false}
                />
            </View>
            {/* Ramen ovanpå bilden, i kategorins färg (webbens vald-ring). */}
            <View pointerEvents="none" style={[st.droppe, st.ram, { borderColor: färg }]} />
            <View pointerEvents="none" style={[st.märke, { left: märke.left - mått.märkeD / 2, top: märke.top - mått.märkeD / 2, backgroundColor: färg }]}>
                <SymbolIkon emoji={emoji} category={category} storlek={mått.märkeD * 0.6} färg="#ffffff" />
            </View>
            {antalText ? (
                <View pointerEvents="none" style={[st.antal, { left: antalPunkt.left - VALD_ANTAL_H / 2, top: antalPunkt.top - VALD_ANTAL_H / 2 }]}>
                    <Text style={st.antalText}>{antalText}</Text>
                </View>
            ) : null}
        </View>
    );
}
