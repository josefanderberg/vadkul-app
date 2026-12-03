/**
 * Vädret över kartan (josefanderberg/VADKUL#308): snö och regn (Josef 30/11:
 * "kan du göra så du vet att det snöar på skärmen om det ska snöa då. eller
 * regna om det gör det") och solglöd (1/12: "om det blir riktigt solit så kan
 * vi väl göra en sån skön solkänsla på kartan") - port av webbens
 * apps/web/src/components/v2/MapPrecipitation.tsx. Ändras webben ska kopian
 * följa.
 *
 * Vädret är dagchipets (ortens SMHI-prognos för plattans dag), eller
 * dygnssvepets timme medan det spelar (lib/useVaderSvep). Vad symbolen
 * betyder, hur många partiklar styrkan ger, hur de rör sig och hur stark
 * solen är bor i kontraktets weatherPrecip - SAMMA kod som webben. Webben
 * ritar fallet med CSS-animationer; här spelar varje partikel sin bana
 * (lib/vaderPartiklar) med Animated på den native tråden - ingen JS per
 * bildruta. Solglöden är webbens egen CSS-gradient bakad till en bild
 * (scripts/baka-sol.mjs, assets/vader/sol.png), sträckt över skärmen och
 * tonad med solstyrkan.
 *
 * Lagret ligger ovanpå kartan och molnen, under allt krom, och tar aldrig
 * emot tryck. Med minskad rörelse döljs nederbörden (solen står kvar), som på
 * webben. När kartskärmen inte visas eller appen ligger i bakgrunden ritas
 * inga partiklar, så inget animeras bakom andra skärmar.
 */
import { memo, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Animated, AppState, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { precipitationForSymbol, precipParticles, sunGlowForSymbol, type PrecipParticle } from '@vadkul/kontrakt';
import { partikelBana } from '@/lib/vaderPartiklar';
import { useMinskadRörelse } from '@/lib/useMinskadRorelse';

const SOL = require('../../assets/vader/sol.png');
/** Webbens `.map-sun { transition: opacity 900ms ease }`. */
const SOL_TONING_MS = 900;

/**
 * En partikel: faller från ovanför skärmen till under den (webbens
 * map-precip-fall) och börjar om. Första varvet startar där kontraktets
 * fördröjning säger, sedan hela fall. Bara banan (fart, start) startar om
 * animationen - läget i sidled, storleken och tätheten följer props, så ett
 * styrkebyte under dygnssvepet inte rycker igång alla partiklar på nytt.
 */
const Partikel = memo(function Partikel({ p, höjd }: { p: PrecipParticle; höjd: number }) {
    const bana = partikelBana(p, höjd);
    const andel = useRef(new Animated.Value(bana.startAndel)).current;
    useEffect(() => {
        andel.setValue(bana.startAndel);
        let varv: Animated.CompositeAnimation | null = null;
        const första = Animated.timing(andel, {
            toValue: 1,
            duration: Math.max(1, Math.round((1 - bana.startAndel) * bana.varaktighetMs)),
            easing: Easing.linear,
            useNativeDriver: true,
        });
        första.start(({ finished }) => {
            if (!finished) return;
            andel.setValue(0);
            varv = Animated.loop(Animated.timing(andel, {
                toValue: 1,
                duration: bana.varaktighetMs,
                easing: Easing.linear,
                useNativeDriver: true,
            }));
            varv.start();
        });
        return () => {
            första.stop();
            varv?.stop();
        };
    }, [andel, bana.startAndel, bana.varaktighetMs]);

    const flinga = p.type === 'flake';
    return (
        <Animated.View
            style={[
                flinga ? styles.flinga : styles.droppe,
                {
                    left: `${p.left}%`,
                    width: flinga ? p.size : 2,
                    height: p.size,
                    borderRadius: flinga ? p.size / 2 : 1,
                    opacity: p.opacity,
                    transform: [
                        { translateX: andel.interpolate({ inputRange: [0, 1], outputRange: [0, p.sway] }) },
                        { translateY: andel.interpolate({ inputRange: [0, 1], outputRange: [bana.från, bana.till] }) },
                    ],
                },
            ]}
        />
    );
});

// Appens läge som extern källa (som components/KartMoln).
const prenumereraAppläge = (ändrat: () => void) => {
    const sub = AppState.addEventListener('change', ändrat);
    return () => sub.remove();
};
const appenFramme = () => AppState.currentState === 'active';

export function KartVader({ symbol, timeMs }: {
    /** SMHI-symbolen över kartan (dagchipets eller svepets), null = inget väder. */
    symbol: number | null;
    /** Tiden vädret gäller (sol bara dagtid), null = okänd och ingen sol. */
    timeMs: number | null;
}) {
    const minskad = useMinskadRörelse();
    const synlig = useIsFocused();
    const framme = useSyncExternalStore(prenumereraAppläge, appenFramme);
    const { height } = useWindowDimensions();

    const nederbörd = symbol == null ? null : precipitationForSymbol(symbol);
    const sort = nederbörd?.kind ?? null;
    const styrka = nederbörd?.intensity ?? null;
    const partiklar = useMemo(
        () => (sort && styrka ? precipParticles({ kind: sort, intensity: styrka }) : []),
        [sort, styrka],
    );

    // Solglöden står alltid på plats och tonar via opacity - så övergången
    // mellan timmar och dagar blir mjuk, som webbens transition.
    const glöd = timeMs == null ? 0 : sunGlowForSymbol(symbol, timeMs);
    const solOpacitet = useRef(new Animated.Value(glöd)).current;
    useEffect(() => {
        const toning = Animated.timing(solOpacitet, {
            toValue: glöd,
            duration: SOL_TONING_MS,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
        });
        toning.start();
        return () => toning.stop();
    }, [glöd, solOpacitet]);

    const ritaPartiklar = !minskad && synlig && framme && partiklar.length > 0;
    return (
        <View
            style={styles.lager}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Animated.Image source={SOL} style={[StyleSheet.absoluteFill, { opacity: solOpacitet }]} resizeMode="stretch" />
            {ritaPartiklar ? partiklar.map((p, i) => <Partikel key={`${p.type}-${i}`} p={p} höjd={height} />) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    lager: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' },
    /** Vit flinga med mörk kant, så den syns även över ljusa kartytor (webbens box-shadow). */
    flinga: {
        position: 'absolute',
        top: 0,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: 'rgba(15, 23, 42, 0.45)',
    },
    /** Smalt blått streck (webbens droppe; gradienten upptill är utelämnad). */
    droppe: {
        position: 'absolute',
        top: 0,
        backgroundColor: 'rgba(30, 64, 120, 0.95)',
    },
});
