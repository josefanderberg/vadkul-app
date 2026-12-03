/**
 * Det lilla "1v+"-märket efter dagen (josefanderberg/VADKUL#342) - port av
 * webbens apps/web/src/components/v2/WeeksAheadBadge.tsx (#311). Ändras
 * webben ska kopian följa.
 *
 * Sitter UPPHÖJT efter texten (som en exponent) och är absolut placerat, så
 * det aldrig trycker undan siffran till höger i dagväljaren eller breddar
 * dagen i plattan - föräldern ger plats med sin egen luft. Tonar och växer in
 * på nytt när värdet byter (1v+ -> 2v+), så man märker gränsen. Monokromt
 * som resten: mörkt på den vita valda raden, ljust på den mörka plattan.
 * Bara Animated, ingen ny native-modul (OTA-säkert).
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { veckorFramEtikett } from '@/lib/veckorFram';

export function VeckoMarke({ dagOffset, aktiv }: {
    dagOffset: number;
    /** På den vita valda raden: mörkt märke med vit text. */
    aktiv: boolean;
}) {
    const etikett = veckorFramEtikett(dagOffset);
    if (!etikett) return null;
    return <Marke key={etikett} etikett={etikett} aktiv={aktiv} />;
}

function Marke({ etikett, aktiv }: { etikett: string; aktiv: boolean }) {
    // Webbens animate-in fade-in zoom-in-50 duration-300.
    const in_ = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const a = Animated.timing(in_, { toValue: 1, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true });
        a.start();
        return () => a.stop();
    }, [in_]);
    return (
        <Animated.View
            style={[
                styles.marke,
                aktiv ? styles.markeAktiv : styles.markeLjus,
                { opacity: in_, transform: [{ scale: in_.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Text style={[styles.text, aktiv ? styles.textAktiv : styles.textLjus]}>{etikett}</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    /** Webbens absolute left-full -top-1.5 ml-1 rounded-full px-1 py-px. */
    marke: {
        position: 'absolute',
        left: '100%',
        top: -6,
        marginLeft: 4,
        borderRadius: 999,
        paddingHorizontal: 4,
        paddingVertical: 1,
    },
    markeAktiv: { backgroundColor: '#0f172a' },
    markeLjus: { backgroundColor: 'rgba(255,255,255,0.2)' },
    text: { fontSize: 9, lineHeight: 11, fontWeight: '900', letterSpacing: 0 },
    textAktiv: { color: '#ffffff' },
    textLjus: { color: 'rgba(255,255,255,0.9)' },
});
