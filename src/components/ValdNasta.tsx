/**
 * NÄSTA PÅ DEN VALDA MULTIBRICKAN (josefanderberg/VADKUL#446, webbens
 * .pin-next i #431, Josef 9/12: "kan den inte vara en nästa knapp längst nere
 * åt höger på bildeventmarkören, så kan man gå genom listan därifrån"; och
 * "den ska vara lite mindre synlig och kanske lite åt höger så den inte
 * täcker bilden"). En liten, dämpad pil nere till höger, precis utanför den
 * valda droppens kant: nästa event i högen. Kortet öppet: valet byts i
 * kortet och kameran står still. Kortet stängt (den valda står kvar efter
 * ett kartklick): bara markören byter event.
 *
 * En egen MapLibre-Marker, så den finns både på den valda med bild
 * (components/ValdBild) och på den valda GL-brickan utan bild. Läget räknas
 * i lib/valdNasta (testad) ur droppens storlek.
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { Ikon } from './Ikon';
import { valdNästaLäge } from '@/lib/valdNasta';

export function ValdNästa({ lngLat, kropp, spetsLyft, onPress }: {
    lngLat: LngLat;
    /** Den valda droppens kropp i pt (med eller utan bild). */
    kropp: number;
    /** Spetsens höjd över koordinaten. */
    spetsLyft: number;
    onPress: () => void;
}) {
    const { dx, upp, storlek } = valdNästaLäge(kropp);
    return (
        <Marker id="vald-nasta" lngLat={lngLat} anchor="center" offset={[dx, -(spetsLyft + upp)]}>
            <Pressable
                onPress={onPress}
                hitSlop={8}
                accessibilityLabel="Nästa event på samma plats"
                style={({ pressed }) => [
                    styles.knapp,
                    { width: storlek, height: storlek, borderRadius: storlek / 2 },
                    pressed && styles.tryckt,
                ]}
            >
                <Ikon namn="höger" storlek={Math.round(storlek * 0.55)} färg="#ffffff" />
            </Pressable>
        </Marker>
    );
}

const styles = StyleSheet.create({
    /** Webbens .pin-next efter dämpningen: halvgenomskinligt blå, tunn ram. */
    knapp: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,106,167,0.7)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.8)',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 2,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    tryckt: { backgroundColor: '#006AA7' },
});
