/**
 * SÖKPILLEN UPPE TILL HÖGER (josefanderberg/VADKUL#312, port av webbens
 * apps/web/src/components/v2/SearchPill.tsx från VADKUL#310). Ägarbeslut
 * 1/12, Josef: "så man fattar att det är både sök och filter ... kanske bara
 * stå sök vänster om den symbolen som är nu. minimalistisk". Ersätter den
 * runda filterknappen: EN vit pill "Sök" + filtersymbolen, som öppnar
 * sökskärmen som förut. Kartans filter syns som en BLÅ PRICK på symbolen
 * (webbens 6/10-recept - den blåfyllda knappen är borta med cirkeln).
 *
 * BILDSTAPELN ÄR RIVEN (samma kväll, Josef: "ta bort de 3 bilderna som står
 * jämte sök. vi behöver inte ha några 3 bilder som ändras där"). Lägg inte
 * tillbaka den.
 */
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { FilterIkon } from './FilterIkon';
import { guideMål } from '@/lib/guideMal';

const TEXT = '#334155';

export function SokPill({
    filterPå,
    höjd,
    onPress,
    onBredd,
}: {
    filterPå: boolean;
    höjd: number;
    onPress: () => void;
    /** Pillens bredd - kartskärmen håller stadsplattan fri från den. */
    onBredd?: (px: number) => void;
}) {
    return (
        <Pressable
            ref={guideMål('sök')}
            onPress={onPress}
            onLayout={(e: LayoutChangeEvent) => onBredd?.(Math.ceil(e.nativeEvent.layout.width))}
            style={({ pressed }) => [styles.pill, { height: höjd, borderRadius: höjd / 2 }, pressed && styles.tryckt]}
            accessibilityRole="button"
            accessibilityLabel="Sök och filtrera"
        >
            <Text style={styles.sökText}>Sök</Text>
            <View>
                <FilterIkon storlek={18} färg={TEXT} />
                {filterPå ? <View style={styles.prick} /> : null}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingLeft: 14,
        paddingRight: 12,
        backgroundColor: 'rgba(255,255,255,0.95)',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    tryckt: { transform: [{ scale: 0.95 }] },
    sökText: { fontSize: 15, fontWeight: '700', color: TEXT },
    /** Webbens filterprick: 8 px, kartblå, vit kant, i symbolens hörn. */
    prick: {
        position: 'absolute',
        top: -4,
        right: -4,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#006AA7',
        borderWidth: 1,
        borderColor: '#ffffff',
    },
});
