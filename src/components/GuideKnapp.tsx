/**
 * ?-knappen som visar guiden igen (josefanderberg/VADKUL#384, Josef 8/12 2026:
 * "ha den knappen längst ner åt höger över den andra infoknappen om kartan").
 * Rakt ovanför kartans ⓘ när det ryms bredvid dagväljaren, annars bredvid ⓘ
 * - lägena och varför står i lib/guideKnapp. Liten och vit som profilen, så
 * den inte tävlar med + och dagväljaren.
 */
import { Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ikon } from '@/components/Ikon';
import { guideMål } from '@/lib/guideMal';
import { GUIDE_KNAPP, guideKnappLäge } from '@/lib/guideKnapp';

export function GuideKnapp({ onPress }: { onPress: () => void }) {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const { right, bottom } = guideKnappLäge({
        bredd: width,
        bottenInsats: insets.bottom,
        plattform: Platform.OS === 'android' ? 'android' : 'ios',
    });
    return (
        <Pressable
            ref={guideMål('guideKnapp')}
            onPress={onPress}
            hitSlop={8}
            style={({ pressed }) => [styles.knapp, { right, bottom }, pressed && styles.tryckt]}
            accessibilityRole="button"
            accessibilityLabel="Visa guiden"
        >
            <Ikon namn="fråga" storlek={15} färg="#0f172a" />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    knapp: {
        position: 'absolute',
        width: GUIDE_KNAPP,
        height: GUIDE_KNAPP,
        borderRadius: GUIDE_KNAPP / 2,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    tryckt: { opacity: 0.8 },
});
