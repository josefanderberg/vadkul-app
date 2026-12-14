/**
 * Sökpanelen - webbens FloatingNavbar-sök + SearchResults:
 *  - Kategoriraden överst, även utan söktext (kategorifiltret BOR i sökpanelen,
 *    ägarbeslut 16/9): 🔥 Populära först, FLER sist. Valet gäller kartan.
 *  - Utan söktext visas eventlistan DIREKT, med eller utan filter
 *    (josefanderberg/VADKUL#307, 30/11, Josef: "man ska inte behöver söka för
 *    att se något" - förr bara när ett filter var på, 18/10). Därför ingen
 *    autofokus: tangentbordet ska inte täcka listan (webbens sökark har aldrig
 *    autofokus). Listan får STICKY dagrubriker ("Idag", "Imorgon", "ons 30 sep")
 *    som paneler, börjar på KARTANS dag (?dag=) och har det NÄRMASTE först
 *    inom varje dag (Josef 20/10: "då ska det vara de som är närmst en den
 *    dagen som ska visas") - från ens position, annars från staden. Fritt
 *    textsök behåller rankningens ordning utan rubriker.
 *  - Kategoriord i texten ("konst växjö", "musik och teater") ERSÄTTER
 *    chipsen och 🔥 för sökningen (Josef 20/10: "då ska jag ju få upp allt
 *    med konst i växjö" - med 🔥 på blev det bara populär konst, oftast
 *    inget). Det blir en filterlista som ovan, med orten som mittpunkt; öppnas
 *    en träff får kartan samma kategorier så kortet inte står bortfiltrerat.
 *  - Stadsraden: orter som matchar texten - tryck lägger staden på kartan.
 *  - Träffarna: kontraktets rankning, samma kod som webben (lib/sok, 21/10):
 *    NÄROMRÅDET (25 km) först oavsett nivå, resten i avståndsordning
 *    (VADKUL#433, Josef 9/12: "lokalt borde prioriteras"), inom bandet
 *    titel → plats/arrangör → kategori - från sökets ort, ens position
 *    eller kartans stad. Avdelaren "Längre bort" står före första träffen
 *    utanför närområdet, överst när inget ligger nära (VADKUL#435, webbens
 *    FarAwayDivider). Träffen i kartblått, samma filter
 *    som kartan (kategori/🔥/källor - utom när kategoriord ersätter det) och
 *    bara event som inte varit.
 *  - "jazz i göteborg" söker i ortens län även om kartan står någon annanstans.
 *  - En träff öppnas PÅ KARTAN (lib/kartHopp, webbens listval "som ett
 *    kartklick"): panelen stängs, kortet får Nästa + listan under kortet och
 *    ← ☰ tar en tillbaka hit med samma sökord (webbens searchReturn).
 *  - SÖKORDET FÖLJER MED TILL KARTAN (josefanderberg/VADKUL#349, Josef 6/12:
 *    "om jag tar ner sökrutan för att klicka runt på de olika eventen med
 *    lucia, då försvinner ju sökningen"): när skärmen stängs - ✕, svep ner
 *    eller en öppnad träff - lämnas termen till filterkontexten. Kartan visar
 *    då bara träffarna och brickan "🔍 lucia ✕" står under plattan tills man
 *    trycker bort den. Skärmen öppnar med den kvarliggande termen. Ett
 *    stadsval tömmer den (webbens handlePickSearchCity).
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { useEvent } from '@/api/useEvent';
import { Ikon } from '@/components/Ikon';
import { KategoriRad } from '@/components/KategoriRad';
import { LangreBortAvdelare } from '@/components/LangreBortAvdelare';
import { ListRad } from '@/components/ListRad';
import { useFilter } from '@/lib/filterContext';
import { isEventPast } from '@/lib/harVarit';
import { matcharFilter } from '@/lib/kartFilter';
import { begärKartHopp } from '@/lib/kartHopp';
import { KATEGORIER } from '@/lib/kategorier';
import { useRegionVal } from '@/lib/regionContext';
import { distanceKm, nearestCity } from '@/lib/regionVal';
import {
    findCity,
    isFilterQuery,
    läsRutaParam,
    längreBortStart,
    närmastPerDag,
    normalizeSearchQuery,
    områdetPerDag,
    parseCategoryQuery,
    searchCities,
    sokEvent,
    sökOrigo,
    splitCityFromQuery,
    withinCitySearch,
} from '@/lib/sok';
import { useModalTopp } from '@/lib/useModalTopp';
import { useNu } from '@/lib/useNu';

export default function SokScreen() {
    const modalTopp = useModalTopp();
    const { plats, region, väljStad, minPos } = useRegionVal();
    const filter = useFilter();
    const nuMs = useNu();
    // ?q= = tillbaka från kortet (← ☰ "Tillbaka till sökningen"); ?dag= =
    // kartans dag (0 = idag) - filterlistan börjar där; ?ruta= = kartans
    // ruta - listan håller sig till det området (VADKUL#447).
    const { q: frånKortet, dag, ruta: rutaParam } = useLocalSearchParams<{ q?: string; dag?: string; ruta?: string }>();
    const ruta = useMemo(() => läsRutaParam(rutaParam), [rutaParam]);
    const [fråga, setFråga] = useState(frånKortet ?? filter.sökord);
    // Termen som lämnas till kartan när skärmen stängs (#349). Hålls i en ref
    // så stängningen - vilken väg den än tar - läser den senaste.
    const tillKartanRef = useRef(fråga);
    useEffect(() => { tillKartanRef.current = fråga; }, [fråga]);
    const { sättSökord } = filter;
    useEffect(() => () => sättSökord(tillKartanRef.current), [sättSökord]);
    const frånDag = Math.max(0, Number(dag) || 0);

    const q = normalizeSearchQuery(fråga);
    // Orten tolkas med kontraktets 291 orter ("konst alvesta") - flödet är
    // per län, så närmaste stads län hämtas först.
    // Memot gör orten oföränderlig för React-kompilatorn (den skickas vidare).
    const { city: sökOrt, text: sökText } = useMemo(() => splitCityFromQuery(q), [q]);
    const sökKategorier = useMemo(() => parseCategoryQuery(sökText), [sökText]);
    const kategoriSök = sökKategorier.size > 0;
    // Filterlista (dagsektioner, närmast först) = inget fritt sökord: bara
    // chips, bara kategoriord och/eller bara en ort ("i växjö").
    // Utan sökord är det alltid filterlistan (#307) - hela flödet om inget
    // filter är på.
    const filterLista = q ? isFilterQuery(sökOrt, sökText, sökKategorier) : true;
    const feed = useEvent(sökOrt ? nearestCity(sökOrt.lat, sökOrt.lng).region : region);

    const underlag = useMemo(() => {
        const nu = Date.now();
        // Kategoriorden ersätter chipsen och 🔥 - opt-in-källorna gäller som förut.
        const f = kategoriSök
            ? { kategorier: sökKategorier, populärt: false, källa: null, optIn: filter.optIn }
            : filter;
        return (feed.data ?? []).filter(e => matcharFilter(e, f) && !isEventPast(e, nu));
    }, [feed.data, filter, kategoriSök, sökKategorier]);
    const nära = useMemo(() => sökOrigo(minPos, ruta, plats), [minPos, ruta, plats]);
    const träffar = useMemo(
        () => (filterLista ? [] : sokEvent(underlag, fråga, 50, nära, ruta)),
        [filterLista, underlag, fråga, nära, ruta],
    );
    // Avdelaren "Längre bort" (#435): bara i textsökets rankade lista.
    const längreBort = useMemo(
        () => (filterLista ? -1 : längreBortStart(träffar, fråga, nära)),
        [filterLista, träffar, fråga, nära],
    );
    const sektioner = useMemo(() => {
        if (filterLista) {
            // Ort i söket = ortcirkeln; annars området man är i eller
            // tittar på, resten av länet bara om där inget finns (#447).
            return sökOrt
                ? närmastPerDag(underlag.filter(e => withinCitySearch(e, sökOrt)), sökOrt, frånDag)
                : områdetPerDag(underlag, nära, ruta, frånDag);
        }
        // Textsöket får EN rubriklös sektion - rankningens ordning ska inte
        // brytas av daggrupper.
        return träffar.length > 0 ? [{ titel: '', data: träffar }] : [];
    }, [filterLista, sökOrt, underlag, nära, ruta, frånDag, träffar]);
    const städer = searchCities(fråga);
    const markera = sökText || q;

    const öppna = (e: AppFeedEvent) => {
        begärKartHopp({
            event: e,
            // Bara när sökets ort ÄR en stad - annars väljer kartHopp själv.
            stadSlug: sökOrt ? findCity(sökOrt.name)?.slug ?? null : null,
            kategorier: kategoriSök ? sökKategorier : null,
            retur: {
                etikett: 'Tillbaka till sökningen',
                href: { pathname: '/sok', params: { q: fråga, dag: String(frånDag), ...(rutaParam ? { ruta: rutaParam } : {}) } },
            },
        });
        router.dismissTo('/');
    };

    const visaStad = (slug: string) => {
        const c = städer.find(s => s.slug === slug);
        if (!c) return;
        // Ortsnamnet var sökningen - kartan flyger dit utan sökfilter.
        tillKartanRef.current = '';
        väljStad(c);
        router.back();
    };

    return (
        <View style={[styles.root, { paddingTop: modalTopp }]}>
            <View style={styles.huvud}>
                <Text style={styles.rubrik}>Sök</Text>
                <Pressable onPress={() => router.back()} hitSlop={12} style={styles.stangKnapp} accessibilityLabel="Stäng">
                    <Text style={styles.stangText}>✕</Text>
                </Pressable>
            </View>
            <TextInput
                style={styles.falt}
                placeholder={`Event eller ort - t.ex. "jazz i ${plats.name}"`}
                placeholderTextColor="#94a3b8"
                value={fråga}
                onChangeText={setFråga}
                autoCorrect={false}
                autoCapitalize="none"
                clearButtonMode="while-editing"
                returnKeyType="search"
            />
            <View>
                <KategoriRad events={feed.data ?? []} />
            </View>
            {kategoriSök && filter.aktivt ? (
                // Chipsen kan lysa (🔥) fast listan inte följer dem - säg varför.
                <Text style={styles.ordFöre}>
                    Visar allt inom {[...sökKategorier].map(k => KATEGORIER[k].kort).join(' och ')} - sökordet går före filtret.
                </Text>
            ) : null}
            <SectionList
                sections={sektioner}
                keyExtractor={e => e.id}
                stickySectionHeadersEnabled
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                renderSectionHeader={({ section }) => section.titel ? (
                    <View style={styles.dagRubrik}>
                        <Text style={styles.dagRubrikText}>{section.titel}</Text>
                    </View>
                ) : null}
                ListHeaderComponent={
                    städer.length > 0 && !sökOrt ? (
                        <View style={styles.städer}>
                            {städer.map(c => (
                                <Pressable
                                    key={c.slug}
                                    style={({ pressed }) => [styles.stadRad, pressed && styles.tryckt]}
                                    onPress={() => visaStad(c.slug)}
                                >
                                    <View style={styles.stadNamnRad}>
                                        <Ikon namn="plats" storlek={14} färg="#0c4a6e" />
                                        <Text style={styles.stadNamn}>{c.name}</Text>
                                    </View>
                                    <Text style={styles.stadLänk}>Visa på kartan ›</Text>
                                </Pressable>
                            ))}
                        </View>
                    ) : null
                }
                ListEmptyComponent={
                    feed.isLoading ? (
                        <Text style={styles.tomt}>Hämtar event …</Text>
                    ) : !q ? (
                        <Text style={styles.tomt}>
                            {filter.aktivt ? 'Inga kommande event matchar filtret just nu.' : 'Inga kommande event här just nu.'}
                        </Text>
                    ) : (
                        <Text style={styles.tomt}>
                            Inga träffar på "{fråga.trim()}"{filter.aktivt && !kategoriSök ? ' med filtret som är på' : ''}.
                        </Text>
                    )
                }
                // Listans rader = SAMMA rad som alla listor (ListRad, VADKUL
                // #451, Josef 11/12: "alla listor med event kan egentligen se
                // likadana ut"): bilden 144 pt till vänster (symbolen när den
                // saknas), titeln med symbolen på upp till tre rader och infon
                // "06:00 · arrangör" (#400) och avstånd och pris, med 8 pt band
                // mellan raderna - som webbens sökark.
                // Textsöket har EN sektion, så index är träffens plats i
                // rankningen - samma index som längreBortStart.
                renderItem={({ item, index }) => (
                    <Fragment>
                        {index === längreBort ? <LangreBortAvdelare först={index === 0} /> : null}
                        <ListRad
                            event={item}
                            fråga={markera}
                            km={minPos ? distanceKm(minPos.lat, minPos.lng, item.lat, item.lng) : null}
                            nuMs={nuMs}
                            visaBild={false}
                            sökRad
                            // Textsöket har ingen dagrubrik - tiden bär dagen (#400).
                            daterad={!filterLista}
                            band={index > 0 && index !== längreBort}
                            onPress={() => öppna(item)}
                        />
                    </Fragment>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#f8fafc', paddingTop: 24 },
    huvud: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
    stangKnapp: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#e2e8f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stangText: { fontSize: 13, fontWeight: '700', color: '#475569' },
    rubrik: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
    falt: {
        marginHorizontal: 16,
        marginTop: 16,
        backgroundColor: '#ffffff',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: '#0f172a',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    städer: { paddingBottom: 6 },
    stadRad: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#e0f2fe',
        marginHorizontal: 16,
        marginVertical: 3,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 11,
    },
    stadNamnRad: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    stadNamn: { fontSize: 15, fontWeight: '700', color: '#0c4a6e' },
    stadLänk: { fontSize: 13, fontWeight: '700', color: '#0369a1' },
    tryckt: { opacity: 0.7 },
    // Sticky dagpanelen: heltäckande band i sidbakgrunden så raderna inte
    // skymtar bakom, med mörk pill som själva rubriken.
    dagRubrik: { backgroundColor: '#f8fafc', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
    dagRubrikText: {
        alignSelf: 'flex-start',
        backgroundColor: '#0f172a',
        color: '#ffffff',
        fontSize: 12,
        fontWeight: '800',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 5,
        overflow: 'hidden',
    },
    ordFöre: { marginHorizontal: 16, marginTop: 4, marginBottom: 2, fontSize: 13, color: '#64748b' },
    tomt: { textAlign: 'center', color: '#64748b', marginTop: 32, paddingHorizontal: 24, fontSize: 14 },
});
