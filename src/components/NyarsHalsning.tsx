/**
 * Nyårshälsningen (VADKUL#511, Josef 30/12 2026: "en bild med molnet med en
 * sådan nyårshatt och sådan blås grej ... visas i mitten direkt när man öppnar
 * appen om den varit stängd tidigare. Och den kan säga gott nytt år").
 *
 * Ligger i rotlayouten, som monteras en gång per kallstart: kommer man
 * tillbaka från bakgrunden visas den inte igen. När den visas avgör lib/nyar.
 * Ett tryck var som helst stänger, annars går den själv. Molnbilderna ritas av
 * huvudrepots docs/outreach/underlag/nyarsmoln-2026-12.cjs.
 *
 * Bara Animated + Image + View, ingen ny native-modul (OTA-säkert).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useGlobalSearchParams, usePathname } from 'expo-router';
import { nyårsBeslut, nyårsÅr } from '@/lib/nyar';
import { useRegionVal } from '@/lib/regionContext';
import { useMinskadRörelse } from '@/lib/useMinskadRorelse';

const HOPRULLAD = require('../../assets/nyar/moln-hoprullad.png');
const UTBLÅST = require('../../assets/nyar/moln-utblast.png');
/** Bildernas proportion (792 x 648). */
const BILD_KVOT = 648 / 792;

const VISAS_MS = 7000;
/** Blåsan: ut, in, ut och kvar. */
const BLÅS: [number, boolean][] = [[700, true], [1500, false], [1900, true]];
const FÄRGER = ['#fecc02', '#ffffff', '#7cc4f0', '#fecc02', '#5b9bd5'];
const ANTAL = 28;

export function NyårsHälsning() {
    const { introKlar } = useRegionVal();
    const påKartan = usePathname() === '/';
    const länk = useGlobalSearchParams<{ event?: string; privat?: string }>();
    const harLänk = !!(länk.event || länk.privat);
    // Året läses en gång, vid starten.
    const [år] = useState(() => nyårsÅr(new Date()));
    const [läge, setLäge] = useState<'vänta' | 'visa' | 'hoppa'>('vänta');

    // Beslutet tas en gång. Öppnar en notis en annan skärm medan hälsningen
    // står framme försvinner den och kommer inte tillbaka.
    const beslut = nyårsBeslut({ år, introKlar, påKartan, harLänk });
    if (läge !== 'hoppa' && beslut !== läge) setLäge(beslut);

    const stäng = useCallback(() => setLäge('hoppa'), []);
    if (läge !== 'visa' || år === null) return null;
    return <Hälsning år={år} stäng={stäng} />;
}

function Hälsning({ år, stäng }: { år: number; stäng: () => void }) {
    const { width, height } = useWindowDimensions();
    const minskad = useMinskadRörelse();
    const [ton] = useState(() => new Animated.Value(0));
    const [pop] = useState(() => new Animated.Value(0));
    const [utblåst, setUtblåst] = useState(false);
    const påVägUt = useRef(false);

    const gåUt = useCallback(() => {
        if (påVägUt.current) return;
        påVägUt.current = true;
        Animated.timing(ton, { toValue: 0, duration: 260, useNativeDriver: true }).start(stäng);
    }, [ton, stäng]);

    useEffect(() => {
        Animated.timing(ton, { toValue: 1, duration: 220, useNativeDriver: true }).start();
        Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
        const timers = BLÅS.map(([ms, ut]) => setTimeout(() => setUtblåst(ut), ms));
        timers.push(setTimeout(gåUt, VISAS_MS));
        return () => timers.forEach(clearTimeout);
    }, [ton, pop, gåUt]);

    const bredd = Math.min(340, width - 40);
    const mått = { width: bredd, height: bredd * BILD_KVOT };
    const ut = utblåst || minskad;
    return (
        <Animated.View style={[styles.duk, { opacity: ton }]} accessibilityViewIsModal>
            <Pressable
                style={styles.mitten}
                onPress={gåUt}
                accessibilityRole="button"
                accessibilityLabel={`Gott nytt år ${år}! Tack för att du är med.`}
                accessibilityHint="Stänger hälsningen"
            >
                <Animated.View
                    style={minskad ? null : {
                        transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
                    }}
                >
                    {/* Båda bilderna är framme hela tiden, så blåsan inte blinkar vid bytet. */}
                    <View style={mått}>
                        <Animated.Image source={HOPRULLAD} style={[styles.bild, mått, { opacity: ut ? 0 : 1 }]} />
                        <Animated.Image source={UTBLÅST} style={[styles.bild, mått, { opacity: ut ? 1 : 0 }]} />
                    </View>
                </Animated.View>
                <Text style={styles.rubrik}>Gott nytt år!</Text>
                <Text style={styles.text}>{`Tack för att du är med. Vi ses ute ${år}.`}</Text>
            </Pressable>
            {minskad ? null : <Konfetti bredd={width} höjd={height} />}
        </Animated.View>
    );
}

/** En skur konfetti som faller en gång. Allt går på en enda native-klocka. */
function Konfetti({ bredd, höjd }: { bredd: number; höjd: number }) {
    const [fall] = useState(() => new Animated.Value(0));
    useEffect(() => {
        const a = Animated.timing(fall, {
            toValue: 1, duration: 4200, delay: 500, easing: Easing.linear, useNativeDriver: true,
        });
        a.start();
        return () => a.stop();
    }, [fall]);
    // Spridningen är räknad, inte slumpad: samma skur varje gång.
    const bitar = useMemo(() => Array.from({ length: ANTAL }, (_, i) => ({
        x: ((i * 0.5698) % 1) * bredd,
        start: ((i * 0.7549) % 1) * 0.4,
        sida: (i % 2 ? 1 : -1) * (14 + (i % 5) * 7),
        varv: (i % 2 ? 1 : -1) * (360 + (i % 4) * 180),
        b: 7 + (i % 3) * 2,
        färg: FÄRGER[i % FÄRGER.length],
    })), [bredd]);
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {bitar.map((k, i) => {
                const spann = [k.start, k.start + 0.6];
                return (
                    <Animated.View
                        key={i}
                        style={{
                            position: 'absolute',
                            left: k.x,
                            top: -24,
                            width: k.b,
                            height: k.b * 1.6,
                            borderRadius: 2,
                            backgroundColor: k.färg,
                            transform: [
                                { translateY: fall.interpolate({ inputRange: spann, outputRange: [0, höjd + 48], extrapolate: 'clamp' }) },
                                { translateX: fall.interpolate({ inputRange: spann, outputRange: [0, k.sida], extrapolate: 'clamp' }) },
                                { rotate: fall.interpolate({ inputRange: spann, outputRange: ['0deg', `${k.varv}deg`], extrapolate: 'clamp' }) },
                            ],
                        }}
                    />
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    duk: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, elevation: 100, backgroundColor: 'rgba(0,74,122,0.9)' },
    mitten: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
    bild: { position: 'absolute', left: 0, top: 0, resizeMode: 'contain' },
    rubrik: { marginTop: 18, color: '#ffffff', fontSize: 38, fontWeight: '900', textAlign: 'center' },
    text: { marginTop: 8, color: 'rgba(255,255,255,0.92)', fontSize: 17, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
});
