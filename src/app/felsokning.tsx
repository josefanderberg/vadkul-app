/**
 * Felsökningspanelen (josefanderberg/VADKUL#454, dold - fem tryck på
 * versionsraden i Profil). Brytare som stänger av en del av kartan i taget
 * och mätarrutan på kartan (lib/felsokning, components/MatarRuta). Allt är på
 * igen när appen startas om.
 */
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { BRYTARE, på, sättMätare, växlaBrytare, återställFelsökning } from '@/lib/felsokning';
import { useFelsökning } from '@/lib/useFelsokning';
import { useModalTopp } from '@/lib/useModalTopp';

export default function Felsokning() {
    const f = useFelsökning();
    const topp = useModalTopp();
    return (
        <View style={[styles.rot, { paddingTop: topp }]}>
            <View style={styles.huvud}>
                <Text style={styles.titel}>Felsökning av kartan</Text>
                <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Stäng">
                    <Text style={styles.stäng}>Klar</Text>
                </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.innehåll}>
                <Text style={styles.hjälp}>
                    Slå av en del i taget, gå tillbaka till kartan och zooma ut och in. Mätaren visar bildrutor per sekund:
                    60 är jämnt, under 30 hackar. Allt blir som vanligt igen när appen startas om.
                </Text>
                <View style={styles.kort}>
                    <View style={styles.rad}>
                        <View style={styles.radText}>
                            <Text style={styles.namn}>Visa mätare</Text>
                            <Text style={styles.förklaring}>Bildrutor, minne och vad kartan håller</Text>
                        </View>
                        <Switch value={f.mätare} onValueChange={sättMätare} />
                    </View>
                </View>
                <View style={styles.kort}>
                    {BRYTARE.map(b => (
                        <View key={b.nyckel} style={styles.rad}>
                            <View style={styles.radText}>
                                <Text style={styles.namn}>{b.namn}</Text>
                                <Text style={styles.förklaring}>{b.förklaring}</Text>
                            </View>
                            <Switch value={på(f, b.nyckel)} onValueChange={() => växlaBrytare(b.nyckel)} />
                        </View>
                    ))}
                </View>
                <Pressable onPress={återställFelsökning} style={({ pressed }) => [styles.knapp, pressed && styles.tryckt]}>
                    <Text style={styles.knappText}>Återställ</Text>
                </Pressable>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    rot: { flex: 1, backgroundColor: '#f1f5f9' },
    huvud: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
    titel: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
    stäng: { fontSize: 16, fontWeight: '700', color: '#2563eb' },
    innehåll: { padding: 16, gap: 12 },
    hjälp: { fontSize: 13, color: '#475569', lineHeight: 18 },
    kort: { backgroundColor: '#ffffff', borderRadius: 12, paddingHorizontal: 12 },
    rad: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e2e8f0' },
    radText: { flex: 1 },
    namn: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
    förklaring: { fontSize: 12, color: '#64748b' },
    knapp: { backgroundColor: '#0f172a', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
    knappText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
    tryckt: { opacity: 0.7 },
});
