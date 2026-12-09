/**
 * En eventrad - samma rad i kortets listor (mörk), sök, stadssidor och
 * sparade (ljus): bild (eller emoji-ruta), titel, plats + tid (med
 * systemsymboler, inte emojier - components/Ikon), kategorimärke. Sökningen skickar `fråga` så träffen står i fetstil (webbens
 * highlightSegments). Passerade event dimmas i stället för att försvinna
 * där listan ändå visar dem (sparade).
 *
 * `visaPris` (stadssidan, som webbens EventInfoRow): biljettsymbol + pris
 * efter tiden när källan angav ett. Josef 29/10: "på stadssidorna ser man
 * inte ifall eventen kostar något".
 *
 * `boostad` (Josef 4/11): guldstjärnan i bildrutans övre vänstra hörn -
 * webbens BoostStar i väljarlistan (EventCardGroupList) och EventListRow.
 */
import { SymbolIkon } from '@/components/SymbolIkon';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { BoostStjärna } from '@/components/BoostStjarna';
import { Ikon } from '@/components/Ikon';
import { formatEventTid } from '@/lib/eventTid';
import { formatKm } from '@/lib/flerEvent';
import { kategoriFor } from '@/lib/kategorier';
import { normaliseraPris } from '@/lib/skapaEvent';
import { highlightSegments } from '@/lib/sok';
import { isTicketmasterEvent } from '@/lib/ticketmaster';

export function EventRad({
    event: e,
    onPress,
    tema = 'ljus',
    fråga,
    km,
    dimmad = false,
    harVarit = false,
    visaPris = false,
    boostad = false,
    höger,
}: {
    event: AppFeedEvent;
    onPress: () => void;
    tema?: 'ljus' | 'mörk';
    /** Normaliserad söktext - träffen i titeln i fetstil. */
    fråga?: string;
    /** Avstånd (från dig) att visa före platsen. */
    km?: number | null;
    dimmad?: boolean;
    /** "· har varit" efter tiden (väljarlistans historik, webbens infoRow). */
    harVarit?: boolean;
    /** Priset efter tiden (stadssidans rader). */
    visaPris?: boolean;
    /** Aktivt boostat (lib/boost) - stjärnan i bildrutans hörn. */
    boostad?: boolean;
    /** Extra kontroll längst till höger (t.ex. hjärtat i sparade). */
    höger?: React.ReactNode;
}) {
    const k = kategoriFor(String(e.category));
    const emoji = e.emoji || k.emoji;
    const mörk = tema === 'mörk';
    const s = mörk ? mörkStil : ljusStil;
    const ikonFärg = mörk ? '#94a3b8' : '#475569';
    const plats = [km != null ? formatKm(km) : null, e.locationName].filter(Boolean).join(' · ');
    const pris = visaPris ? normaliseraPris(e.price) : null;
    return (
        <Pressable style={({ pressed }) => [s.rad, pressed && bas.tryckt, dimmad && bas.dimmad]} onPress={onPress}>
            {e.img ? (
                <Image source={{ uri: e.img }} style={bas.bild} contentFit="cover" transition={100} recyclingKey={e.id} />
            ) : (
                <View style={[bas.bild, s.bildTom]}>
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={26} textStyle={bas.bildEmoji} />
                </View>
            )}
            {boostad ? <BoostStjärna liten style={bas.stjärna} /> : null}
            <View style={bas.text}>
                <Text style={s.titel} numberOfLines={2}>
                    <SymbolIkon emoji={emoji} category={String(e.category)} storlek={15} />{' '}
                    {fråga
                        ? highlightSegments(e.title, fråga).map((seg, i) => (
                            <Text key={i} style={seg.hit ? bas.träff : undefined}>{seg.text}</Text>
                        ))
                        : e.title}
                </Text>
                {plats ? (
                    <View style={bas.metaRad}>
                        <Ikon namn="plats" storlek={11} färg={ikonFärg} />
                        <Text style={[s.meta, bas.metaText]} numberOfLines={1}>{plats}</Text>
                    </View>
                ) : null}
                <View style={bas.metaRad}>
                    <Ikon namn="tid" storlek={11} färg={ikonFärg} />
                    <Text style={[s.meta, bas.metaText]} numberOfLines={1}>
                        {formatEventTid(e.time, e.hasSpecificTime)}
                        {harVarit ? ' · har varit' : ''}
                    </Text>
                    {/* Populära: lågan som symbol, inte 🔥 (VADKUL#439). */}
                    {e.pop ? <Ikon namn="eld" storlek={11} färg="#ea580c" style={bas.eld} /> : null}
                    {pris ? (
                        <>
                            <Ikon namn="pris" storlek={11} färg={ikonFärg} style={bas.prisIkon} />
                            <Text style={[s.meta, bas.prisText]} numberOfLines={1}>{pris}</Text>
                        </>
                    ) : null}
                </View>
            </View>
            {höger ?? (
                <View style={[bas.märke, { backgroundColor: isTicketmasterEvent(e) ? '#f0b42933' : `${k.hex}33` }]}>
                    <Text style={[bas.märkeText, { color: isTicketmasterEvent(e) ? '#f0b429' : k.hex }]}>
                        {k.kort.toUpperCase()}
                    </Text>
                </View>
            )}
        </Pressable>
    );
}

const bas = StyleSheet.create({
    tryckt: { opacity: 0.75 },
    dimmad: { opacity: 0.5 },
    bild: { width: 56, height: 56, borderRadius: 10 },
    bildEmoji: { fontSize: 24 },
    /** Boost-stjärnan i bildrutans övre vänstra hörn (raden har padding 8). */
    stjärna: { position: 'absolute', top: 4, left: 4 },
    text: { flex: 1 },
    metaRad: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    metaText: { marginTop: 0, flexShrink: 1 },
    prisIkon: { marginLeft: 6 },
    eld: { marginLeft: 2 },
    /** Priset krymper sist - det är kort ("160 kr", "Gratis"), tiden får ge sig. */
    prisText: { marginTop: 0, flexShrink: 0, maxWidth: 120 },
    träff: { fontWeight: '900' },
    märke: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 },
    märkeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
});

const mörkStil = StyleSheet.create({
    rad: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#22252d',
        marginHorizontal: 16,
        marginVertical: 4,
        borderRadius: 14,
        padding: 8,
    },
    bildTom: { backgroundColor: '#17191f', alignItems: 'center', justifyContent: 'center' },
    titel: { fontSize: 14, fontWeight: '700', color: '#f1f5f9' },
    meta: { marginTop: 2, fontSize: 12, fontWeight: '600', color: '#94a3b8' },
});

const ljusStil = StyleSheet.create({
    rad: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#ffffff',
        marginHorizontal: 16,
        marginVertical: 4,
        borderRadius: 14,
        padding: 8,
    },
    bildTom: { backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    titel: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
    meta: { marginTop: 2, fontSize: 13, color: '#475569' },
});
