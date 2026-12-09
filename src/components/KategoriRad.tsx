/**
 * Kategoriraden - webbens CategoryChipRow (sökpanelen sedan 16/9): Populära
 * FÖRST (ägarbeslut 24/9, ersatte hörnknappen), sedan kategorierna med event
 * (flest först, Övrigt sist, den valda även på noll) och FLER längst till
 * höger som fäller ut Svenska kyrkan/PRO/Korpen. Raden rullar i sidled.
 * Siffrorna = "vad visas om jag trycker här" (lib/kartFilter).
 */
import { SymbolIkon } from '@/components/SymbolIkon';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ikon } from '@/components/Ikon';
import { EVENT_CATEGORY_KEYS, type AppFeedEvent, type EventCategoryType } from '@vadkul/kontrakt';
import {
    planeraKategoriChips,
    räknaKategorier,
    räknaKällor,
    räknaPopulära,
    synligaKällor,
} from '@/lib/kartFilter';
import { useFilter } from '@/lib/filterContext';
import { kategoriFor } from '@/lib/kategorier';

export function KategoriRad({ events }: { events: readonly AppFeedEvent[] }) {
    const f = useFilter();
    const [flerÖppen, setFlerÖppen] = useState(f.källa !== null);

    const chips = planeraKategoriChips(EVENT_CATEGORY_KEYS, räknaKategorier(events, f), f.kategorier);
    const antalPop = räknaPopulära(events, f);
    const källAntal = räknaKällor(events);
    const källor = synligaKällor(källAntal, f.källa);

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.rad}
        >
            <Chip vald={f.populärt} onPress={f.växlaPopulärt} eld text={`Populära · ${antalPop}`} />
            {chips.map(c => {
                const k = kategoriFor(c.key);
                return (
                    <Chip
                        key={c.key}
                        vald={f.kategorier.has(c.key as EventCategoryType)}
                        onPress={() => f.växlaKategori(c.key as EventCategoryType)}
                        symbol={{ emoji: k.emoji, category: c.key }}
                        text={`${k.label} · ${c.count}`}
                    />
                );
            })}
            {källor.length > 0 ? (
                <Chip vald={flerÖppen || f.källa !== null} onPress={() => setFlerÖppen(o => !o)} text={flerÖppen ? 'FLER ‹' : 'FLER ›'} />
            ) : null}
            {flerÖppen
                ? källor.map(k => (
                    <Chip
                        key={k.key}
                        vald={f.källa === k.key}
                        onPress={() => f.växlaKälla(k.key)}
                        symbol={{ emoji: k.emoji }}
                        text={`${k.label} · ${källAntal.get(k.key) ?? 0}`}
                    />
                ))
                : null}
        </ScrollView>
    );
}

/** `symbol`: kategorins eller källans ikon före texten (VADKUL#371) - i
 *  kategorins färg, vit i ett valt chip. `eld`: Populäras låga (webbens
 *  Flamma) som systemsymbol, inte 🔥 (VADKUL#439). */
function Chip({ text, vald, onPress, symbol, eld = false }: {
    text: string;
    vald: boolean;
    onPress: () => void;
    symbol?: { emoji: string; category?: string };
    eld?: boolean;
}) {
    return (
        <Pressable onPress={onPress} style={({ pressed }) => [styles.chip, vald && styles.chipVald, pressed && styles.tryckt]}>
            {eld ? <Ikon namn="eld" storlek={14} färg={vald ? '#fb923c' : '#ea580c'} /> : null}
            {symbol ? (
                <SymbolIkon
                    emoji={symbol.emoji}
                    category={symbol.category}
                    storlek={15}
                    färg={vald ? '#ffffff' : symbol.category ? undefined : '#0f172a'}
                    textStyle={[styles.chipText, vald && styles.chipTextVald]}
                />
            ) : null}
            <Text style={[styles.chipText, vald && styles.chipTextVald]}>{text}</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    rad: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderRadius: 999,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    chipVald: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
    tryckt: { opacity: 0.75 },
    chipText: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
    chipTextVald: { color: '#ffffff' },
});
