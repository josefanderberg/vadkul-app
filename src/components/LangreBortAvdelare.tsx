/**
 * LÄNGRE BORT I SÖKETS TRÄFFLISTA (josefanderberg/VADKUL#435, följer webbens
 * #433, ägarbeslut 9/12 2026, Josef: "när man söker då vill man ju inte se
 * sådana som är så långt bort. eller inte först iallafall"). Port av webbens
 * FarAwayDivider i apps/web/src/components/v2/EventCard.tsx: närområdet
 * (25 km) står först och resten i avståndsordning (kontraktets
 * rankSearchResults), och avdelaren står där närområdet tar slut
 * (lib/sok.längreBortStart). Står den överst ligger inget nära, och då säger
 * den det. Samma formspråk som kortlistans zoomring (EventKort ringRad), men
 * utan kantlinje ovanför - inget har hänt, listan bara fortsätter längre bort.
 */
import { StyleSheet, Text, View } from 'react-native';
import { CITY_SEARCH_RADIUS_KM } from '@/lib/sok';
import { Ikon } from './Ikon';

const BLÅ = '#006AA7';

export function LangreBortAvdelare({ först }: { först: boolean }) {
    return (
        <View
            style={styles.rad}
            accessible
            accessibilityLabel={först
                ? `Inga träffar inom ${CITY_SEARCH_RADIUS_KM} km - de här ligger längre bort`
                : `Längre bort än ${CITY_SEARCH_RADIUS_KM} km`}
        >
            <View style={styles.linje} />
            <View style={styles.pill}>
                <View style={styles.rubrikRad}>
                    <Ikon namn="plats" storlek={13} färg="#ffffff" />
                    <Text style={styles.rubrik}>LÄNGRE BORT</Text>
                </View>
                <Text style={styles.avstånd}>
                    {först ? `INGET INOM ${CITY_SEARCH_RADIUS_KM} KM` : `MER ÄN ${CITY_SEARCH_RADIUS_KM} KM`}
                </Text>
            </View>
            <View style={styles.linje} />
        </View>
    );
}

const styles = StyleSheet.create({
    rad: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 12,
    },
    linje: { flex: 1, height: 3, borderRadius: 2, backgroundColor: BLÅ },
    pill: {
        alignItems: 'center',
        gap: 4,
        borderRadius: 16,
        backgroundColor: '#0f172a',
        paddingHorizontal: 16,
        paddingVertical: 8,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        elevation: 4,
    },
    rubrikRad: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    rubrik: { fontSize: 11, fontWeight: '900', letterSpacing: 1.4, color: '#ffffff' },
    avstånd: { fontSize: 12, fontWeight: '900', letterSpacing: 0.8, color: '#FECC02' },
});
