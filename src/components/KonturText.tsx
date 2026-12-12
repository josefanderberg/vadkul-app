/**
 * Text med KONTUR, som kartans titlar (webbens text-halo, KartBrickor
 * ETIKETT_STIL): React Native kan inte rita en kontur runt text, och en
 * textskugga blir för svag mot kartan på telefonen (josefanderberg/VADKUL#446,
 * Josef 9/12: "dålig kant eller kontrast på mobilen"). Texten ritas därför i
 * åtta förskjutna kopior i konturens färg bakom den riktiga texten. Kopiorna
 * har samma bredd och stil, så de bryts på samma ställen.
 *
 * FAST BREDD (VADKUL#454, Josef 12/12: "De konstiga skuggorna är kvar"):
 * kopiornas `width: '100%'` räknades mot den TILLGÄNGLIGA bredden (etikettens
 * 160 pt), inte mot den vita textens - en kort titel som "Vocal Xmas" fick
 * sina mörka kopior centrerade i hela etiketten, ~40 pt till höger om texten.
 * Med `bredd` läggs texten och alla kopior ut i exakt samma bredd (ett tal,
 * ingen procent).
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
    tjocklek = 1.4,
    bredd,
}: {
    children: string;
    style: StyleProp<TextStyle>;
    numberOfLines?: number;
    /** Konturens färg (webbens halo: slate med hög täckning). */
    kontur?: string;
    /** Konturens tjocklek i pt. */
    tjocklek?: number;
    /** Textens fasta bredd i pt - texten och kopiorna läggs ut i den. Utan
     *  den får kopiorna den vita textens bredd i procent, vilket bara stämmer
     *  när texten fyller sin plats. */
    bredd?: number;
}) {
    const fast = bredd != null ? { width: bredd } : null;
    return (
        <View style={fast}>
            {RIKTNINGAR.map(([dx, dy], i) => (
                <Text
                    key={i}
                    aria-hidden
                    accessible={false}
                    numberOfLines={numberOfLines}
                    style={[style, styles.kopia, fast, { color: kontur, left: dx * tjocklek, top: dy * tjocklek }]}
                >
                    {children}
                </Text>
            ))}
            <Text numberOfLines={numberOfLines} style={[style, fast]}>{children}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    kopia: { position: 'absolute', width: '100%', textShadowRadius: 0 },
});
