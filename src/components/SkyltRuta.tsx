/**
 * Rutan som visar vad en platsskylt är när man trycker på den (VADKUL#225,
 * hit i #234): platstypen ("Badplats") och platsens namn när kaklen har ett.
 * Josef 13/11: "det kan väl komma upp vad det är om man klickar på en skylt
 * okså. gärna namnet på badplatsen eller naturreservatet. de som har namn".
 *
 * Webbens motsvarighet är MapLibres popup (components/v2/v2MapPoiSignPopup):
 * en vit ruta ovanför skylten som följer med kartan. Här är den en vanlig vy
 * OVANPÅ kartan, lagd på skyltens skärmpunkt. Kartskärmen ropar `följ()` när
 * kartan rör sig, och rutan frågar då kartan var skylten står nu - i den här
 * lilla komponenten, så kartskärmen inte ritas om under en panorering.
 * Nästa tryck på kartan stänger rutan (eller öppnar nästa skylt), som på
 * webben. Bara rutan själv tar emot tryck: Hitta hit i den öppnar kartappen
 * med vägbeskrivning dit (josefanderberg/VADKUL#306, kontraktets
 * directions). Allt runt omkring släpper igenom trycken till kartan.
 *
 * LOGGSKYLTARNA (josefanderberg/VADKUL#333, webbens loggskyltkort): märkta
 * Annons, med ställets eget namn, adress och hemsida. Husskylten säger bara
 * att platsen är ledig - appen säljer inget (lib/kartLoggskyltar).
 */
import { useCallback, useImperativeHandle, useRef, useState, type Ref, type RefObject } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MapRef } from '@maplibre/maplibre-react-native';
import { directionsProviderForOs, directionsUrl, hasExactPosition, POI_SIGN_HIT } from '@vadkul/kontrakt';
import { Ikon } from '@/components/Ikon';
import type { SkyltKandidat } from '@/lib/kartSkyltar';
import { LOGGSKYLT_HIT, loggskyltRutaText, type LoggskyltKandidat } from '@/lib/kartLoggskyltar';

export interface SkyltRutaRef {
    /** Visa rutan för skylten, vars fot står på skärmpunkten (x, y). */
    visa(skylt: SkyltKandidat | LoggskyltKandidat, fot: { x: number; y: number }): void;
    stäng(): void;
    /** Kartan har rört sig: lägg rutan där skylten står nu. */
    följ(): void;
}

type Öppen = (SkyltKandidat | LoggskyltKandidat) & { x: number; y: number };

/** Rutans största bredd, som webbens popup (maxWidth 220px). */
const BREDD = 220;

export function SkyltRuta({ ref, kartaRef }: { ref: Ref<SkyltRutaRef>; kartaRef: RefObject<MapRef | null> }) {
    const [öppen, setÖppen] = useState<Öppen | null>(null);
    const öppenRef = useRef<Öppen | null>(null);
    const mäterRef = useRef(false);
    const igenRef = useRef(false);

    const sätt = useCallback((ny: Öppen | null) => {
        öppenRef.current = ny;
        setÖppen(ny);
    }, []);

    // En mätning åt gången: kartan skickar rörelsehändelser tätare än svaren
    // hinner tillbaka. Kom det en rörelse under mätningen mäts det en gång till.
    const följ = useCallback(() => {
        if (mäterRef.current) {
            igenRef.current = true;
            return;
        }
        const karta = kartaRef.current;
        if (!öppenRef.current || !karta) return;
        mäterRef.current = true;
        void (async () => {
            try {
                do {
                    igenRef.current = false;
                    const nu = öppenRef.current;
                    if (!nu) break;
                    const [x, y] = await karta.project(nu.lngLat);
                    // Bara om samma skylt fortfarande visas.
                    if (öppenRef.current === nu) sätt({ ...nu, x, y });
                } while (igenRef.current);
            } catch {
                // Kartan inte klar - rutan står kvar där den stod.
            } finally {
                mäterRef.current = false;
            }
        })();
    }, [kartaRef, sätt]);

    useImperativeHandle(ref, () => ({
        visa: (skylt, fot) => sätt({ ...skylt, x: fot.x, y: fot.y }),
        stäng: () => { if (öppenRef.current) sätt(null); },
        följ,
    }), [sätt, följ]);

    if (!öppen) return null;
    // Skyltarna står på platsens egen OSM-punkt - positionen är alltid exakt.
    // En loggskylt står där stället själv satt den.
    const logg = 'loggskylt' in öppen ? öppen.loggskylt : null;
    const mål = { lat: öppen.lngLat[1], lng: öppen.lngLat[0] };
    const hittaHit = !logg?.hus && hasExactPosition(mål) ? directionsUrl(mål, directionsProviderForOs(Platform.OS)) : null;
    const loggText = logg ? loggskyltRutaText(logg) : null;
    // Tavlan är högre än en platta: rutan står ovanför den.
    const ovanför = logg ? LOGGSKYLT_HIT.above : POI_SIGN_HIT.above;
    return (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {/* Ankaret slutar strax ovanför plattan (webbens offset): rutan
                står i dess nederkant, mitt över skylten. */}
            <View
                pointerEvents="box-none"
                style={[styles.ankare, {
                    left: öppen.x - BREDD / 2,
                    height: Math.max(0, öppen.y - ovanför),
                }]}
            >
                <View style={styles.ruta} accessibilityRole="text">
                    {loggText ? (
                        <>
                            <Text style={styles.märke} numberOfLines={1}>{loggText.märke}</Text>
                            <Text style={styles.namn} numberOfLines={2}>{loggText.namn}</Text>
                            {loggText.rad ? <Text style={styles.rad} numberOfLines={2}>{loggText.rad}</Text> : null}
                            {logg?.sajt ? (
                                <Pressable
                                    onPress={() => { if (logg.sajt) Linking.openURL(logg.sajt).catch(() => {}); }}
                                    accessibilityRole="link"
                                    accessibilityLabel={`Hemsidan för ${logg.namn}`}
                                    hitSlop={8}
                                >
                                    <Text style={styles.sajt} numberOfLines={1}>{värd(logg.sajt)}</Text>
                                </Pressable>
                            ) : null}
                        </>
                    ) : 'info' in öppen ? (
                        <>
                            <Text style={öppen.info.name ? styles.typ : styles.namn} numberOfLines={1}>{öppen.info.type}</Text>
                            {öppen.info.name ? <Text style={styles.namn} numberOfLines={2}>{öppen.info.name}</Text> : null}
                        </>
                    ) : null}
                    {hittaHit ? (
                        <Pressable
                            onPress={() => { Linking.openURL(hittaHit).catch(() => {}); }}
                            accessibilityRole="link"
                            accessibilityLabel="Vägbeskrivning i kartappen"
                            hitSlop={8}
                            style={({ pressed }) => [styles.hittaHit, pressed && styles.hittaHitTryckt]}
                        >
                            <Ikon namn="vag" storlek={10} färg="#006AA7" />
                            <Text style={styles.hittaHitText}>HITTA HIT</Text>
                        </Pressable>
                    ) : null}
                </View>
                <View style={styles.spets} />
            </View>
        </View>
    );
}

/** Hemsidans värd utan www, som länktext. */
function värd(url: string): string {
    try {
        return new URL(url).host.replace(/^www\./, '');
    } catch {
        return url;
    }
}

const styles = StyleSheet.create({
    ankare: {
        position: 'absolute',
        top: 0,
        width: BREDD,
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    ruta: {
        maxWidth: BREDD,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        shadowColor: '#0f172a',
        shadowOpacity: 0.25,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
    },
    typ: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
        color: '#64748b',
        textAlign: 'center',
    },
    /** Annonsmärket (webbens annonsmärke): stället har betalat för skylten. */
    märke: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: '#94a3b8',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: '#cbd5e1',
        borderRadius: 4,
        paddingHorizontal: 4,
        marginBottom: 3,
        overflow: 'hidden',
    },
    rad: {
        marginTop: 2,
        fontSize: 12,
        fontWeight: '500',
        color: '#475569',
        textAlign: 'center',
    },
    sajt: {
        marginTop: 4,
        fontSize: 12,
        fontWeight: '700',
        color: '#006AA7',
        textDecorationLine: 'underline',
    },
    namn: {
        fontSize: 14,
        fontWeight: '700',
        color: '#0f172a',
        textAlign: 'center',
    },
    /** Webbens Hitta hit i skyltpopupen. */
    hittaHit: {
        marginTop: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: '#bae6fd',
        backgroundColor: '#f0f9ff',
    },
    hittaHitTryckt: { backgroundColor: '#e0f2fe' },
    hittaHitText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.6, color: '#006AA7' },
    // Popupens spets: en liten vit trekant som pekar ner mot skylten.
    spets: {
        width: 0,
        height: 0,
        borderLeftWidth: 7,
        borderRightWidth: 7,
        borderTopWidth: 8,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: '#ffffff',
        marginTop: -1,
    },
});
