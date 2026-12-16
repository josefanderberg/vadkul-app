/**
 * "Kartan visar" i profilen (josefanderberg/VADKUL#459, Josef 16/12 2026: "kan
 * du göra så man har alternativ för vilka skyltar som man visar, och om man
 * vill ha väder och moln. så man kan bestämma det själv i profilen."). Port av
 * webbens apps/web/src/components/v2/KartValSection.tsx: brytare för vädret
 * och molnen, och en utfällbar mapp med en brytare per skylttyp, med samma
 * vägmärke som kartan ritar (de bakade skyltbilderna).
 *
 * Reglerna bor i kontraktets kartVal (samma kod som webben); valet hålls och
 * sparas av lib/kartValContext.
 */
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import {
    allaSkyltar, POI_SIGN_KEYS, POI_SIGN_LABELS, poiSignImageId, skyltarSomSyns, vaxlaSkylt, type PoiSignKey,
} from '@vadkul/kontrakt';
import { useKartVal } from '@/lib/kartValContext';
import { SKYLT_BILDER } from '@/lib/skyltBilder.generated';
import { SKYLT_BILD } from '@/lib/skyltMatt.generated';
import { Ikon } from './Ikon';

const BLÅ = '#006aa7';
/** Vägmärket i listan: den bakade skylten (med stolpe) i ikonkolumnens höjd. */
const SKYLT_HÖJD = 24;
const SKYLT_BREDD = SKYLT_HÖJD * SKYLT_BILD.bredd / SKYLT_BILD.höjd;
const IKON_BREDD = 24;

function SkyltBild({ skylt }: { skylt: PoiSignKey }) {
    const källa = SKYLT_BILDER[poiSignImageId(skylt)];
    if (!källa) return <View style={styles.ikon} />;
    return (
        <View style={styles.ikon}>
            <Image source={källa} style={{ width: SKYLT_BREDD, height: SKYLT_HÖJD }} resizeMode="contain" />
        </View>
    );
}

export function KartValSektion() {
    const { val, ändra } = useKartVal();
    const [öppen, setÖppen] = useState(false);
    const allaSyns = val.doldaSkyltar.length === 0;
    const ingaSyns = val.doldaSkyltar.length === POI_SIGN_KEYS.length;

    return (
        <View style={styles.kort}>
            <View style={styles.rad}>
                <View style={styles.ikon}><Ikon namn="solOchMoln" storlek={18} färg={BLÅ} /></View>
                <View style={styles.fyll}>
                    <Text style={styles.radText}>Väder</Text>
                    <Text style={styles.hjälp}>Snö, regn och sol över kartan</Text>
                </View>
                <Switch value={val.vader} onValueChange={() => ändra({ ...val, vader: !val.vader })} />
            </View>
            <View style={[styles.rad, styles.delad]}>
                <View style={styles.ikon}><Ikon namn="moln" storlek={18} färg={BLÅ} /></View>
                <Text style={[styles.radText, styles.fyll]}>Moln</Text>
                <Switch value={val.moln} onValueChange={() => ändra({ ...val, moln: !val.moln })} />
            </View>
            <Pressable
                onPress={() => setÖppen(o => !o)}
                style={({ pressed }) => [styles.rad, styles.delad, pressed && styles.tryckt]}
                accessibilityRole="button"
                accessibilityState={{ expanded: öppen }}
            >
                <View style={styles.ikon}><Ikon namn="skylt" storlek={18} färg={BLÅ} /></View>
                <Text style={[styles.radText, styles.fyll]}>Skyltar</Text>
                <Text style={styles.radVärde}>{skyltarSomSyns(val)}</Text>
                <Text style={[styles.chevron, öppen && styles.chevronÖppen]}>›</Text>
            </Pressable>
            {öppen ? (
                <View style={[styles.mapp, styles.delad]}>
                    <View style={styles.alla}>
                        <Pressable
                            onPress={() => ändra(allaSkyltar(val, true))}
                            disabled={allaSyns}
                            accessibilityRole="button"
                            hitSlop={8}
                        >
                            <Text style={[styles.allaText, allaSyns && styles.allaAv]}>Visa alla</Text>
                        </Pressable>
                        <Pressable
                            onPress={() => ändra(allaSkyltar(val, false))}
                            disabled={ingaSyns}
                            accessibilityRole="button"
                            hitSlop={8}
                        >
                            <Text style={[styles.allaText, ingaSyns && styles.allaAv]}>Dölj alla</Text>
                        </Pressable>
                    </View>
                    {POI_SIGN_KEYS.map(skylt => (
                        <View key={skylt} style={styles.skyltRad}>
                            <SkyltBild skylt={skylt} />
                            <Text style={[styles.skyltText, styles.fyll]}>{POI_SIGN_LABELS[skylt]}</Text>
                            <Switch
                                value={!val.doldaSkyltar.includes(skylt)}
                                onValueChange={() => ändra(vaxlaSkylt(val, skylt))}
                            />
                        </View>
                    ))}
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    kort: { backgroundColor: '#ffffff', borderRadius: 16, marginHorizontal: 16, marginTop: 4, overflow: 'hidden' },
    rad: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
    delad: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e2e8f0' },
    ikon: { width: IKON_BREDD, alignItems: 'center', justifyContent: 'center' },
    fyll: { flex: 1, paddingRight: 12 },
    radText: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
    hjälp: { marginTop: 2, fontSize: 12, color: '#64748b' },
    radVärde: { fontSize: 12, fontWeight: '700', color: '#64748b' },
    chevron: { fontSize: 20, fontWeight: '600', color: '#94a3b8', lineHeight: 22 },
    chevronÖppen: { transform: [{ rotate: '90deg' }] },
    mapp: { backgroundColor: '#f8fafc', paddingBottom: 6 },
    alla: { flexDirection: 'row', justifyContent: 'flex-end', gap: 18, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 2 },
    allaText: { fontSize: 13, fontWeight: '700', color: BLÅ },
    allaAv: { color: '#94a3b8' },
    skyltRad: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 6 },
    skyltText: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
    tryckt: { opacity: 0.7 },
});
