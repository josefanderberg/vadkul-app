/**
 * Brickorna under dagplattan när ett filter är på (kart-ui 16/9 + 24/9):
 * "Sport ✕", "Populära ✕", "Svenska kyrkan ✕" med sin symbol före (aldrig
 * emoji, VADKUL#371/#439) - tryck släpper just det valet. Syns ALLTID när filtret är på, så inget osynligt filter blir kvar.
 *
 * SÖKNINGEN står först (josefanderberg/VADKUL#349, webbens bricka under
 * stadsplattan): sökikonen + ordet + ✕. Termen ligger kvar när sökskärmen
 * stängs så man kan klicka runt bland träffarna på kartan; trycket släpper
 * den.
 */
import { SymbolIkon } from '@/components/SymbolIkon';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ikon, type IkonNamn } from '@/components/Ikon';
import { useFilter } from '@/lib/filterContext';
import { KÄLLOR } from '@/lib/kartFilter';
import { kategoriFor } from '@/lib/kategorier';

export function FilterBricka() {
    const f = useFilter();
    const sökord = f.sökord.trim();
    if (!f.aktivt && !sökord) return null;
    const källa = f.källa ? KÄLLOR.find(k => k.key === f.källa) : null;
    return (
        <View style={styles.rad} pointerEvents="box-none">
            {sökord ? <SökBricka ord={sökord} onPress={() => f.sättSökord('')} /> : null}
            {f.populärt ? <Bricka ikon={{ namn: 'eld', färg: '#ea580c' }} text="Populära" onPress={f.växlaPopulärt} /> : null}
            {/* EN bricka per vald kategori (flervalet 6/10) - varje ✕ släpper
                sin. Sparade filter kräver alltid synliga brickor (15/9). */}
            {[...f.kategorier].map(k => {
                const kat = kategoriFor(k);
                return <Bricka key={k} symbol={{ emoji: kat.emoji, category: k }} text={kat.label} onPress={() => f.växlaKategori(k)} />;
            })}
            {källa ? <Bricka symbol={{ emoji: källa.emoji }} text={källa.label} onPress={() => f.växlaKälla(källa.key)} /> : null}
        </View>
    );
}

/** `symbol`: kategorins eller källans ikon före texten (VADKUL#371).
 *  `ikon`: en systemsymbol före texten - Populäras låga (VADKUL#439). */
function Bricka({ text, onPress, symbol, ikon }: {
    text: string;
    onPress: () => void;
    symbol?: { emoji: string; category?: string };
    ikon?: { namn: IkonNamn; färg: string };
}) {
    return (
        <Pressable onPress={onPress} style={({ pressed }) => [styles.bricka, (symbol || ikon) && styles.symbolBricka, pressed && styles.tryckt]}
            accessibilityLabel={`Släpp filtret ${text}`}>
            {symbol ? <SymbolIkon emoji={symbol.emoji} category={symbol.category} storlek={15} färg={symbol.category ? undefined : '#0f172a'} textStyle={styles.text} /> : null}
            {ikon ? <Ikon namn={ikon.namn} storlek={14} färg={ikon.färg} /> : null}
            <Text style={styles.text}>{text} ✕</Text>
        </Pressable>
    );
}

function SökBricka({ ord, onPress }: { ord: string; onPress: () => void }) {
    return (
        <Pressable onPress={onPress} style={({ pressed }) => [styles.bricka, styles.sökBricka, pressed && styles.tryckt]}
            accessibilityLabel={`Släpp sökningen ${ord}`}>
            <Ikon namn="sok" storlek={13} färg="#006AA7" />
            <Text style={[styles.text, styles.sökText]} numberOfLines={1}>{ord}</Text>
            <Text style={styles.text}>✕</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    rad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 8 },
    bricka: {
        backgroundColor: '#ffffff',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    sökBricka: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 240 },
    symbolBricka: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    sökText: { flexShrink: 1 },
    tryckt: { opacity: 0.75 },
    text: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
});
