/**
 * Text med KONTUR, som kartans titlar (webbens text-halo, KartBrickor
 * ETIKETT_STIL): React Native kan inte rita en kontur runt text, och en
 * textskugga blir för svag mot kartan på telefonen (josefanderberg/VADKUL#446,
 * Josef 9/12: "dålig kant eller kontrast på mobilen"). Texten ritas därför i
 * åtta förskjutna kopior i konturens färg bakom den riktiga texten. Kopiorna
 * har samma bredd och stil, så de bryts på samma ställen.
 */
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

const RIKTNINGAR: readonly (readonly [number, number])[] = [
    [-1, -1], [0, -1], [1, -1],
    [-1, 0], [1, 0],
    [-1, 1], [0, 1], [1, 1],
];

export function KonturText({
    children,
    style,
    numberOfLines,
    kontur = 'rgba(30,41,59,0.92)',
    bredd = 1.4,
}: {
    children: string;
    style: StyleProp<TextStyle>;
    numberOfLines?: number;
    /** Konturens färg (webbens halo: slate med hög täckning). */
    kontur?: string;
    /** Konturens bredd i pt. */
    bredd?: number;
}) {
    return (
        <View>
            {RIKTNINGAR.map(([dx, dy], i) => (
                <Text
                    key={i}
                    aria-hidden
                    accessible={false}
                    numberOfLines={numberOfLines}
                    style={[style, styles.kopia, { color: kontur, left: dx * bredd, top: dy * bredd }]}
                >
                    {children}
                </Text>
            ))}
            <Text numberOfLines={numberOfLines} style={style}>{children}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    kopia: { position: 'absolute', width: '100%', textShadowRadius: 0 },
});
