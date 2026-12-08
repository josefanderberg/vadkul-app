/**
 * Guiden på kartan (josefanderberg/VADKUL#384, Josef 8/12 2026: "visar var
 * användaren ska klicka för att hitta allt. det kan vara med text men också
 * med ljud. typ som vi har i herotagz"). Port av herotagz SpaceTourOverlay:
 *  - allt tonas ner utom knappen steget pratar om, och en gul ram pulserar
 *    runt den,
 *  - rutan med molnet (appikonen) och texten står på andra halvan av skärmen
 *    (lib/guide rutanNere),
 *  - rösten läser texten efter en kort paus (lib/guideRost), högtalaren
 *    stänger av den och valet sparas,
 *  - NÄSTA går vidare, Hoppa över och Androids tillbaka stänger.
 *
 * Kartskärmen monterar guiden bara medan den är öppen. Den mäter alla knappar
 * när den öppnas (lib/guideMal); en knapp som inte syns hoppas över.
 * Trycken under guiden går inte igenom, inte heller i hålet: guiden visar,
 * den låter inte en råka trycka iväg sig från kartan mitt i.
 *
 * Hålet ritas som en vy med en jättetjock ram (ramen ÄR nertoningen och
 * insidan är hålet, rundat som knappen) - appen har ingen SVG-modul och en
 * ny native-modul går inte ut som OTA.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
    AccessibilityInfo,
    Animated,
    BackHandler,
    Easing,
    Image,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ikon } from '@/components/Ikon';
import { spåra } from '@/data/matning';
import { GUIDE_MÅL, guideStegFör, hålRunt, rutanNere, type GuideSteg, type Rekt } from '@/lib/guide';
import { mätMål, mätVy } from '@/lib/guideMal';
import { harRöst, prenumerera, spela, stoppa, talarNu } from '@/lib/guideRost';
import { NYCKEL, useLagrad } from '@/lib/lagring';
import { useMinskadRörelse } from '@/lib/useMinskadRorelse';

const MOLN = require('../../assets/guide/moln.png');

/** Pausen före repliken, så förra hinner tystna och hålet hinner flytta (herotagz: 1 s). */
const RÖST_PAUS_MS = 600;
const DIM = 'rgba(15,23,42,0.62)';
/** Steget utan knapp tonar ner kartan lite, så brickorna syns. */
const DIM_LÄTT = 'rgba(15,23,42,0.3)';
const GUL = '#f0b429';
const BLÅ = '#006AA7';

export function Guide({ källa, onStäng }: {
    /** Startade guiden själv efter introt, eller trycktes ?-knappen. Bara för mätningen. */
    källa: 'intro' | 'knapp';
    onStäng: () => void;
}) {
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const minskad = useMinskadRörelse();
    const rotRef = useRef<View>(null);
    const [steg, setSteg] = useState<GuideSteg[] | null>(null);
    const [i, setI] = useState(0);
    // Stegets knapp i guidens koordinater; `mättFör` = steget mätningen gäller.
    const [mål, setMål] = useState<Rekt | null>(null);
    const [mättFör, setMättFör] = useState<string | null>(null);
    const [röstPå, setRöstPå, röstLaddad] = useLagrad(NYCKEL.guideRöst, true);
    const talar = useSyncExternalStore(prenumerera, talarNu);

    const nu = steg?.[i] ?? null;
    const sista = steg !== null && i === steg.length - 1;
    const mätt = nu !== null && mättFör === nu.id;

    // 1. Vilka steg som går att visa: alla knappar mäts när guiden öppnas.
    useEffect(() => {
        let aktiv = true;
        Promise.all(GUIDE_MÅL.map(async id => ({ id, r: await mätMål(id) }))).then(mätta => {
            if (!aktiv) return;
            setSteg(guideStegFör(new Set(mätta.filter(m => m.r).map(m => m.id))));
            spåra('guide_start', { kalla: källa });
        });
        return () => {
            aktiv = false;
            stoppa();
        };
        // Mäts en gång per öppning; källan ändras inte medan guiden är öppen.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 2. Stegets knapp mäts när steget visas: kartskärmen kan ha flyttat den.
    useEffect(() => {
        if (!nu) return;
        let aktiv = true;
        Promise.all([mätVy(rotRef.current), nu.mål ? mätMål(nu.mål) : Promise.resolve(null)]).then(([rot, r]) => {
            if (!aktiv) return;
            setMål(r && rot ? { x: r.x - rot.x, y: r.y - rot.y, w: r.w, h: r.h } : r);
            setMättFör(nu.id);
            AccessibilityInfo.announceForAccessibility(nu.text);
        });
        return () => { aktiv = false; };
    }, [nu]);

    // 3. Rösten, när hålet står på plats. Byts steget eller stängs rösten av
    //    tystnar den direkt.
    useEffect(() => {
        if (!nu || !mätt || !röstLaddad || !röstPå) return;
        const t = setTimeout(() => spela(nu.text), RÖST_PAUS_MS);
        return () => {
            clearTimeout(t);
            stoppa();
        };
    }, [nu, mätt, röstLaddad, röstPå]);

    const avsluta = (hur: 'klar' | 'hoppade') => {
        stoppa();
        spåra(hur === 'klar' ? 'guide_klar' : 'guide_hoppa', { kalla: källa, steg: nu?.id ?? '', nummer: i + 1 });
        onStäng();
    };

    // Androids tillbaka stänger guiden i stället för att lämna kartan.
    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            stoppa();
            onStäng();
            return true;
        });
        return () => sub.remove();
    }, [onStäng]);

    const nästa = () => {
        if (!steg) return;
        if (sista) {
            avsluta('klar');
            return;
        }
        stoppa();
        setI(i + 1);
    };

    // ── Rörelserna: guiden tonas in, ramen pulserar, molnet gungar när det pratar.
    const [tona] = useState(() => new Animated.Value(0));
    useEffect(() => {
        Animated.timing(tona, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    }, [tona]);

    const [puls] = useState(() => new Animated.Value(0));
    useEffect(() => {
        if (minskad) {
            puls.setValue(0);
            return;
        }
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(puls, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(puls, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [puls, minskad]);

    const [gung] = useState(() => new Animated.Value(0));
    useEffect(() => {
        if (!talar || minskad) {
            gung.setValue(0);
            return;
        }
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(gung, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(gung, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [gung, talar, minskad]);

    // Hålet står kvar på förra knappen tills nästa är mätt, så det flyttar sig
    // i stället för att stängas och öppnas mellan stegen. Rutan väntar på mätningen.
    const hål = mål ? hålRunt(mål, width, height) : null;
    // Alla knappar guiden pekar på är runda eller piller: hålet får samma rundning.
    const radie = hål ? Math.min(hål.w, hål.h) / 2 : 0;
    // Ramen måste nå skärmens alla kanter var hålet än står.
    const ram = Math.max(width, height);
    const nere = rutanNere(mål, height);
    const röstFinns = nu !== null && harRöst(nu.text);

    return (
        <Animated.View
            ref={rotRef}
            style={[StyleSheet.absoluteFill, { opacity: tona }]}
            onStartShouldSetResponder={() => true}
            accessibilityViewIsModal
        >
            {hål ? (
                <>
                    <View
                        pointerEvents="none"
                        style={{
                            position: 'absolute',
                            left: hål.x - ram,
                            top: hål.y - ram,
                            width: hål.w + 2 * ram,
                            height: hål.h + 2 * ram,
                            borderWidth: ram,
                            borderRadius: radie + ram,
                            borderColor: DIM,
                        }}
                    />
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.ram,
                            {
                                left: hål.x,
                                top: hål.y,
                                width: hål.w,
                                height: hål.h,
                                borderRadius: radie,
                                opacity: puls.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }),
                                transform: [{ scale: puls.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
                            },
                        ]}
                    />
                </>
            ) : (
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: nu && !nu.mål ? DIM_LÄTT : DIM }]} />
            )}

            {nu && mätt ? (
                <View
                    pointerEvents="box-none"
                    style={[styles.rutYta, nere ? { bottom: insets.bottom + 16 } : { top: insets.top + 16 }]}
                >
                    <View style={styles.ruta}>
                        <View style={styles.textRad}>
                            <Animated.View
                                style={[
                                    styles.ansikte,
                                    { transform: [{ scale: gung.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] },
                                ]}
                            >
                                <Image source={MOLN} style={styles.molnBild} accessible={false} />
                            </Animated.View>
                            <Text style={styles.text} accessibilityRole="text">{nu.text}</Text>
                        </View>
                        <View style={styles.knappRad}>
                            {röstFinns ? (
                                <Pressable
                                    onPress={() => setRöstPå(!röstPå)}
                                    hitSlop={8}
                                    style={styles.ljudKnapp}
                                    accessibilityRole="button"
                                    accessibilityLabel={röstPå ? 'Stäng av rösten' : 'Slå på rösten'}
                                >
                                    <Ikon namn={röstPå ? 'ljudPå' : 'ljudAv'} storlek={17} färg="#64748b" />
                                </Pressable>
                            ) : null}
                            <Text style={styles.räknare}>{`${i + 1} av ${steg?.length ?? 1}`}</Text>
                            <View style={styles.fyll} />
                            {!sista ? (
                                <Pressable onPress={() => avsluta('hoppade')} hitSlop={8} style={styles.hoppa} accessibilityRole="button">
                                    <Text style={styles.hoppaText}>Hoppa över</Text>
                                </Pressable>
                            ) : null}
                            <Pressable
                                onPress={nästa}
                                style={({ pressed }) => [styles.nästa, pressed && styles.tryckt]}
                                accessibilityRole="button"
                                accessibilityLabel={sista ? 'Klart' : 'Nästa'}
                            >
                                <Text style={styles.nästaText}>{sista ? 'KLART' : 'NÄSTA'}</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            ) : null}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    ram: {
        position: 'absolute',
        borderWidth: 3,
        borderColor: GUL,
    },
    rutYta: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
    ruta: {
        width: '100%',
        maxWidth: 480,
        backgroundColor: '#ffffff',
        borderRadius: 22,
        padding: 14,
        gap: 10,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
        elevation: 12,
    },
    textRad: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    ansikte: {
        width: 56,
        height: 56,
        borderRadius: 28,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: '#ffffff',
        backgroundColor: BLÅ,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
    },
    molnBild: { width: '100%', height: '100%' },
    text: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '700', color: '#0f172a' },
    knappRad: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    ljudKnapp: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' },
    räknare: { fontSize: 12, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5 },
    fyll: { flex: 1 },
    hoppa: { paddingHorizontal: 6, paddingVertical: 8 },
    hoppaText: { fontSize: 13, fontWeight: '700', color: '#64748b' },
    nästa: {
        backgroundColor: BLÅ,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: GUL,
        paddingHorizontal: 18,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tryckt: { opacity: 0.85 },
    nästaText: { fontSize: 14, fontWeight: '900', color: '#ffffff', letterSpacing: 1 },
});
