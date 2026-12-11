/**
 * DAGPILLEN OVANFÖR DET UPPDRAGNA KORTET (josefanderberg/VADKUL#444, webbens
 * CardDayPill i apps/web/src/components/v2/EventCard.tsx, #440). Dagväljaren
 * i botten i fickformat, i kortets navrad bredvid Nästa: pilarna stegar en
 * dag, reglaget i mitten växlar dag och vecka. Mörk platta med vit markering
 * som väljaren, 38 pt hög som Nästa. Det valda segmentet säger VILKEN dag
 * eller vecka (Idag, Lördag, 14-20 dec), det andra bara vart det leder (Dag,
 * Vecka). Bakåtpilen dämpas på idag i stället för att försvinna, så pillen
 * inte hoppar i sidled. Etiketterna i lib/dagPill (testade).
 *
 * FAST BREDD (josefanderberg/VADKUL#450, Josef 11/12: "kan vi inte ha den så
 * den är lika bred hela tiden. för det är svårt att klicka på nästa när den
 * hoppar och bli bredare varje nästa dag"): pillen är alltid 230 pt, så
 * framåtpilen står still när man stegar (Idag, Imorgon, Torsdag, 20 dec) och
 * när man växlar dag och vecka. Det valda segmentet tar den lediga bredden
 * och centrerar etiketten. Webben har 224 px; appen behöver 230 pt för sitt
 * större bokstavsavstånd (0,8 mot webbens 0,5): de längsta etiketterna är
 * Imorgon (59 pt) och veckor över ett månadsskifte som "28 juni-4 juli"
 * (95 pt), med 8 pt luft i segmenten. Blir raden smalare ger pillen
 * fortfarande efter (flexShrink, etiketten kortas), men bredden följer då
 * raden, inte etiketten.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ikon } from './Ikon';
import { dagPillEtikett, veckaPillEtikett } from '@/lib/dagPill';

export interface DagVal {
    offset: number;
    längd: 1 | 7;
    maxOffset: number;
    onOffset: (offset: number) => void;
    onLängd: (längd: 1 | 7) => void;
}

export function DagPill({ val }: { val: DagVal }) {
    const { offset, längd, maxOffset, onOffset, onLängd } = val;
    const vecka = längd === 7;
    const kanBakåt = offset > 0;
    const kanFramåt = offset < maxOffset;
    return (
        <View style={styles.pill} accessibilityRole="toolbar" accessibilityLabel="Dag och vecka">
            <Pressable
                onPress={() => onOffset(Math.max(0, offset - 1))}
                disabled={!kanBakåt}
                hitSlop={4}
                accessibilityLabel="En dag bakåt"
                style={({ pressed }) => [styles.pil, !kanBakåt && styles.släckt, pressed && styles.tryckt]}
            >
                <Ikon namn="vänster" storlek={14} färg="rgba(255,255,255,0.85)" />
            </Pressable>
            <Pressable
                onPress={() => onLängd(1)}
                accessibilityState={{ selected: !vecka }}
                accessibilityLabel="Visa bara dagen"
                style={[styles.segment, !vecka && styles.segmentValt]}
            >
                <Text style={[styles.text, !vecka && styles.textValt]} numberOfLines={1}>
                    {!vecka ? dagPillEtikett(offset) : 'Dag'}
                </Text>
            </Pressable>
            <Pressable
                onPress={() => onLängd(7)}
                accessibilityState={{ selected: vecka }}
                accessibilityLabel="Visa hela veckan"
                style={[styles.segment, vecka && styles.segmentValt]}
            >
                <Text style={[styles.text, vecka && styles.textValt]} numberOfLines={1}>
                    {vecka ? veckaPillEtikett(offset, 7) : 'Vecka'}
                </Text>
            </Pressable>
            <Pressable
                onPress={() => onOffset(Math.min(maxOffset, offset + 1))}
                disabled={!kanFramåt}
                hitSlop={4}
                accessibilityLabel="En dag framåt"
                style={({ pressed }) => [styles.pil, !kanFramåt && styles.släckt, pressed && styles.tryckt]}
            >
                <Ikon namn="höger" storlek={14} färg="rgba(255,255,255,0.85)" />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    /** Webbens h-[38px] p-1 rounded-full bg-slate-900/85 border-white/10. */
    pill: {
        width: 230,
        flexShrink: 1,
        minWidth: 0,
        height: 38,
        padding: 4,
        borderRadius: 19,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        backgroundColor: 'rgba(15,23,42,0.85)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    pil: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    släckt: { opacity: 0.3 },
    tryckt: { backgroundColor: 'rgba(255,255,255,0.2)' },
    segment: { flexShrink: 1, minWidth: 0, height: 30, borderRadius: 15, paddingHorizontal: 8, justifyContent: 'center' },
    /** Det valda segmentet tar pillens lediga bredd (#450). */
    segmentValt: { flexGrow: 1, backgroundColor: '#ffffff' },
    text: { fontSize: 10, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase', textAlign: 'center', color: 'rgba(255,255,255,0.55)' },
    textValt: { color: '#0f172a' },
});
