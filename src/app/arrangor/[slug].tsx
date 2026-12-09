/**
 * Arrangörssidan - appens motsvarighet till webbens /arrangor/<slug>
 * (ägarbeslut 29/9): arrangörens kommande event i HELA landet, dag för dag,
 * med hemorterna och webbplatsen överst. Sedan 28/10 väljs eventen ur
 * appflödet (lib/arrangorFlode) - webbens /api/arrangor som sidan frågade
 * förr finns inte, och varje arrangör blev "Okänd arrangör". Nås via
 * universella länkar, "Alla event från {namn}" och värdnamnet i eventkortet
 * (de skickar med namn + domän) och stadssidans arrangörschips.
 *
 * Ett tryck på ett event öppnar det PÅ KARTAN (lib/kartHopp), som stadssidan:
 * kortet får Nästa och listan under sig, och ← tar en tillbaka hit till
 * samma ställe i listan (lib/listRetur, Josef 5/11 2026).
 */
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { CITIES, type AppFeedEvent } from '@vadkul/kontrakt';
import { REGIONER, useAppFeeds } from '@/api/appFeed';
import { ListRad } from '@/components/ListRad';
import { ListUtfällning } from '@/components/ListUtfallning';
import { nästaUtfällda } from '@/lib/listUtfallning';
import { useNu } from '@/lib/useNu';
import { Ikon } from '@/components/Ikon';
import { arrangörUrFlöde } from '@/lib/arrangorFlode';
import { begärKartHopp } from '@/lib/kartHopp';
import { läsListLäge, raderAttRendera, returParametrar } from '@/lib/listRetur';
import { isEventPast } from '@/lib/harVarit';
import { useRegionVal } from '@/lib/regionContext';
import { distanceKm } from '@/lib/regionVal';
import { grupperaPerDag } from '@/lib/stadsUtbud';
import { useListRetur } from '@/lib/useListRetur';

/** Hur många dagar framåt listan visar - arrangörer har ofta glesa program. */
const DAGAR = 60;

export default function ArrangörScreen() {
    const { slug, namn, doman, y, id } = useLocalSearchParams<{ slug: string; namn?: string; doman?: string; y?: string; id?: string }>();
    const [returLäge] = useState(() => läsListLäge({ y, id }));
    // Hela Sveriges flöde - samma query-nycklar som kartan, så det som redan
    // landat där delas (inget nytt nätanrop när man kommer från kortet).
    const flöden = useAppFeeds(REGIONER, true);
    const laddar = flöden.some(f => !f);
    const { väljStad, minPos } = useRegionVal();

    const a = useMemo(
        () => arrangörUrFlöde(slug, flöden.flatMap(f => f?.events ?? []), { namn, domän: doman }),
        [slug, flöden, namn, doman],
    );
    const kommande = useMemo(() => {
        const nu = Date.now();
        return (a?.events ?? []).filter(e => !isEventPast(e, nu));
    }, [a]);
    const sektioner = useMemo(() => grupperaPerDag(kommande, new Date(), DAGAR), [kommande]);
    const listRef = useRef<SectionList<AppFeedEvent>>(null);
    const listRetur = useListRetur(listRef, returLäge);
    const [förstaRader] = useState(() => raderAttRendera(sektioner, returLäge));

    const nuMs = useNu();
    const [utfälld, setUtfälld] = useState<string | null>(null);
    const öppna = (e: AppFeedEvent) => {
        begärKartHopp({
            event: e,
            retur: {
                etikett: `Tillbaka till ${a?.name ?? 'arrangören'}`,
                href: {
                    pathname: '/arrangor/[slug]',
                    params: {
                        slug,
                        ...(namn ? { namn } : {}),
                        ...(doman ? { doman } : {}),
                        ...returParametrar(listRetur.nuvarandeLäge(e.id)),
                    },
                },
            },
        });
        router.dismissTo('/');
    };

    const hemstad = a?.cities[0] ? CITIES.find(c => c.slug === a.cities[0].slug) ?? null : null;
    const visaPåKartan = () => {
        if (hemstad) väljStad(hemstad);
        router.dismissTo('/');
    };

    return (
        <View style={styles.root}>
            <View style={styles.huvud}>
                <View style={styles.huvudText}>
                    <Text style={styles.etikett}>ARRANGÖR</Text>
                    <Text style={styles.rubrik}>{a?.name ?? (laddar ? ' ' : 'Okänd arrangör')}</Text>
                    {a ? (
                        <Text style={styles.underRubrik}>
                            {kommande.length === 1 ? '1 kommande event' : `${kommande.length} kommande event`}
                            {a.cities.length ? ` · ${a.cities.map(c => c.name).join(', ')}` : ''}
                        </Text>
                    ) : null}
                </View>
                <Pressable onPress={() => router.back()} hitSlop={12} style={styles.stang} accessibilityLabel="Tillbaka">
                    <Text style={styles.stangText}>✕</Text>
                </Pressable>
            </View>
            {a ? (
                <View style={styles.knappRad}>
                    {hemstad ? (
                        <Pressable style={({ pressed }) => [styles.kartKnapp, pressed && styles.tryckt]} onPress={visaPåKartan}>
                            <Ikon namn="karta" storlek={14} färg="#ffffff" />
                            <Text style={styles.kartKnappText}>Visa {hemstad.name} på kartan</Text>
                        </Pressable>
                    ) : null}
                    {a.domains[0] ? (
                        <Pressable
                            style={({ pressed }) => [styles.webbKnapp, pressed && styles.tryckt]}
                            onPress={() => WebBrowser.openBrowserAsync(`https://${a.domains[0]}`)}
                        >
                            <Text style={styles.webbText}>Webbplats</Text>
                        </Pressable>
                    ) : null}
                </View>
            ) : null}
            {laddar && kommande.length === 0 ? (
                <ActivityIndicator style={styles.laddar} color="#006AA7" />
            ) : (
                <SectionList
                    ref={listRef}
                    sections={sektioner}
                    scrollEventThrottle={32}
                    onScroll={ev => listRetur.följY(ev.nativeEvent.contentOffset.y)}
                    initialNumToRender={förstaRader}
                    onContentSizeChange={listRetur.vidStorlek}
                    onScrollBeginDrag={listRetur.vidDrag}
                    keyExtractor={e => e.id}
                    stickySectionHeadersEnabled
                    ListEmptyComponent={
                        <Text style={styles.tomt}>
                            {a ? `${a.name} har inga kommande event just nu.` : 'Arrangören har inga kommande event på VADKUL.'}
                        </Text>
                    }
                    renderSectionHeader={({ section }) => <Text style={styles.dagRubrik}>{section.label}</Text>}
                    // Arrangörssidans rader i listans nya stil (VADKUL#444,
                    // webbens #442), med utfällningen på plats.
                    renderItem={({ item, index }) => (
                        <ListRad
                            event={item}
                            km={minPos ? distanceKm(minPos.lat, minPos.lng, item.lat, item.lng) : null}
                            nuMs={nuMs}
                            visaBild
                            radkort
                            band={index > 0}
                            utfälld={utfälld === item.id}
                            utfällning={<ListUtfällning event={item} onÖppna={() => öppna(item)} />}
                            onPress={() => setUtfälld(u => nästaUtfällda(u, item.id))}
                        />
                    )}
                    contentContainerStyle={styles.lista}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#f8fafc', paddingTop: 64 },
    huvud: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16 },
    huvudText: { flex: 1 },
    etikett: { fontSize: 11, fontWeight: '900', color: '#64748b', letterSpacing: 1 },
    rubrik: { marginTop: 2, fontSize: 24, fontWeight: '800', color: '#0f172a' },
    underRubrik: { marginTop: 2, fontSize: 13, color: '#475569' },
    stang: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#e2e8f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stangText: { fontSize: 13, fontWeight: '700', color: '#475569' },
    knappRad: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 14 },
    kartKnapp: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6, borderRadius: 999, backgroundColor: '#0f172a', paddingVertical: 11, alignItems: 'center' },
    kartKnappText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
    webbKnapp: { borderRadius: 999, backgroundColor: '#e2e8f0', paddingVertical: 11, paddingHorizontal: 16, alignItems: 'center' },
    webbText: { color: '#0f172a', fontSize: 14, fontWeight: '700' },
    tryckt: { opacity: 0.75 },
    laddar: { marginTop: 40 },
    lista: { paddingBottom: 48 },
    tomt: { textAlign: 'center', color: '#64748b', marginTop: 32, paddingHorizontal: 24, fontSize: 14 },
    dagRubrik: {
        backgroundColor: '#f8fafc',
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 6,
        fontSize: 13,
        fontWeight: '800',
        color: '#334155',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
});
