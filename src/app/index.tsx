/**
 * Kartan - appens hem, med webbens kromlayout, filter och kortnavigering:
 * profil + skapa (mörkblå med guldring) uppe till vänster, mörka dag/stads-
 * plattan i mitten (länken till stadssidan, med filterbrickorna under), sök
 * uppe till höger, dag/vecka-kontrollen fast i botten.
 *
 * Kart-ui-arv från huvudrepot som gäller HÄR:
 *  - ingen intro-kamera: kartan öppnar i startstaden och står still; stadsbyte
 *    gör ETT hopp. Kameran rör sig ALDRIG av kortnavigering (Nästa/Bakåt/lista).
 *  - allt som räknas "här" mäter KARTANS RUTA: plattans siffror, tom-prompten,
 *    auto-hoppet till Imorgon och ↺-hemmadagen (lib/vy, lib/harVarit).
 *  - kyrkan/PRO/Korpen göms tills de väljs (lib/kartFilter) - utom på
 *    kartan från zoom 13 (VADKUL#253 och #386, webbens #240): där ritas de som
 *    om de vore ikryssade, men listan och siffrorna visar dem inte.
 *  - en bricka per plats med antal; tryck på en grupp öppnar väljarlistan i
 *    kortet.
 *  - hela Sverige laddas (api/useEvent); bara ~50 platser kring kartans mitt
 *    är brickor, resten prickar - urvalet följer med när man panorerar
 *    (lib/kartUrval, webbens reveal). Passerade platser är dämpade prickar.
 *  - MOLNEN (VADKUL#233): vita moln över det som är glest, klart väder där
 *    eventen finns - webbens molnlager med samma kod (components/KartMoln).
 *    Ett tryck eller långtryck skingrar molnen där och tänder de fem närmaste
 *    brickorna (molnhålet, VADKUL#261); det valda eventet håller molnen undan.
 *  - TITLARNA står där webben ställer dem - under, vid sidan, över, snett -
 *    och aldrig bakom en tänd bricka (components/KartBrickor, VADKUL#261).
 *    Utzoomat sprids de tända brickorna över vyn, det populäraste i varje
 *    ruta (lib/kartUrval, webbens #200).
 *  - Platsskyltarna (VADKUL#234): webbens vägmärken för bad, museer,
 *    naturreservat m.m. när man zoomat in nära (lib/kartSkyltar). Ett tryck
 *    på en skylt visar vad den är (components/SkyltRuta).
 *  - VÄDRET I PLATTAN (VADKUL#237): SMHI-vädret för plattans ort i dagchipet,
 *    som webben (#202). Medan en ny ort laddas står förra ortens väder kvar
 *    nedtonat - dagchipet byter aldrig bredd under laddningen (#221).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, GeoJSONSource, Images, Layer, Map } from '@maplibre/maplibre-react-native';
import type { CameraRef, Expression, FilterSpecification, LngLat, MapRef, StyleSpecification, ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import { cloudThicknessForSymbol, pickPoiSignHit, pitchForZoom, POI_SIGN_LAYER_IDS, prickRadie, prickRing } from '@vadkul/kontrakt';
import type { AppFeedEvent, CloudPoint, Loggskylt } from '@vadkul/kontrakt';
import { hittaAnvändarEvent, useEvent } from '@/api/useEvent';
import { fetchEventSomFlöde } from '@/api/eventDetalj';
import { DagValjare } from '@/components/DagValjare';
import { EventKort, type KortNav } from '@/components/EventKort';
import { FilterBricka } from '@/components/FilterBricka';
import { SokPill } from '@/components/SokPill';
import { ETIKETT_STIL, KartBrickor } from '@/components/KartBrickor';
import { KartMoln, type KartMolnRef } from '@/components/KartMoln';
import { KartVader } from '@/components/KartVader';
import { PlattVader } from '@/components/PlattVader';
import { VeckoMarke } from '@/components/VeckoMarke';
import { Ikon } from '@/components/Ikon';
import { SkyltRuta, type SkyltRutaRef } from '@/components/SkyltRuta';
import { hämtaÖnskningar, taBortÖnskan } from '@/data/onskningar';
import { lyssnaPåNotisTryck } from '@/data/push';
import { prenumereraStjärnmärkta } from '@/data/stjarnor';
import { synligVarjeDag } from '@/lib/boost';
import { useBoostar } from '@/lib/useBoostar';
import { BRICKA_IMAGES } from '@/lib/brickBilder.generated';
import { HINDER_IMAGES } from '@/lib/hinderBilder';
import { CHIP_FASTA } from '@/lib/chipBilder.generated';
import { useChipBilder } from '@/lib/useChipBilder';
import { BRICKA_ICON_SIZE, VALD_SKALA } from '@/lib/brickor';
import { dygnetsStart, eventIPeriod, horisontOffset, periodLabel } from '@/lib/dagar';
import { useFilter } from '@/lib/filterContext';
import { useKartVal } from '@/lib/kartValContext';
import { autoDag, isEventPast, nyttBesök, shouldAutoBumpDay } from '@/lib/harVarit';
import { kvarAttBläddra, bläddraTill, byggBrickor, byggÖnskningar, eventPerId, INGEN_BLÄDDRING, medDagensBästa, valdPlats, type Bläddring, type BrickProps } from '@/lib/kartlager';
import { delaUnderlag, samla } from '@/lib/inzoomPlatser';
import { useBildInslapp } from '@/lib/useBildInslapp';
import { useKlockaNärSynlig, useSammaLista } from '@/lib/useStillaUnderlag';
import { byggPrickar, levandePerId, medSida, medSidaEn, prickFilter, prickNyckel, väljBrickor, väljHål } from '@/lib/kartUrval';
import { useKonto } from '@/lib/kontoContext';
import { gåMed, hämtaPrivatEvent } from '@/data/privataEvent';
import { läsInbjudan } from '@/lib/privatEvent';
import { kartansUrval, KÄLLOR, matcharFilter, medInzoomKällor, OPT_IN_KARTA_MIN_ZOOM, optInPåKartan } from '@/lib/kartFilter';
import { kartansSökträffar } from '@/lib/kartSok';
import { kartBanner, zoomInMitt, ZOOM_IN_MÅL, type KartBanner } from '@/lib/kartBanner';
import { hoppDag, hoppPanorering, hoppStad, prenumereraKartHopp, taKartHopp, type HoppRetur, type KartHopp } from '@/lib/kartHopp';
import { kartPrompt, type PromptÅtgärd } from '@/lib/kartPrompt';
import { LUTNING_GEST_MS, LUTNING_UTJÄMNING_MS, lutningsSteg, stoppMedLutning } from '@/lib/kartLutning';
import { DUBBELTRYCK_HOPP_MS, dubbeltryckHopp, dubbeltryckKlart, dubbeltryckPågår, dubbeltryckSläppt, INGET_DUBBELTRYCK, tryckSlut, tryckStart } from '@/lib/dubbeltryck';
import { harSkyltar, medSkyltVal, SKYLT_MIN_ZOOM, skyltFrågeruta, skyltKandidater } from '@/lib/kartSkyltar';
import {
    LOGGSKYLT_HIT, LOGGSKYLT_LAYER_IDS, LOGGSKYLT_TRYCK_MIN_ZOOM, LOGGSKYLTAR_URL, läsLoggskyltar, loggskyltBilder, loggskyltFrågeruta,
    loggskyltTräffar, medLoggskyltar,
} from '@/lib/kartLoggskyltar';
import { kategoriFor } from '@/lib/kategorier';
import { närmastUtanför, utzoomning, ZOOM_UT_GOLV } from '@/lib/listZoom';
import { useRegionVal } from '@/lib/regionContext';
import { kartansOrt, rutansMitt, ORT_MIN_ZOOM } from '@/lib/kartOrt';
import { visaTillbaka, tillbakaZoom } from '@/lib/tillbakaTillMig';
import { avståndPt, FÖRFILTER_PT, PRICK_RADIE, träffadBricka, träffadPrick, type Kandidat } from '@/lib/kartTryck';
import { etikettTextPt, KROPP_PAD, KROPP_S, träffadEtikett } from '@/lib/etikettLagen';
import { ValdBild } from '@/components/ValdBild';
import { ValdNästa } from '@/components/ValdNasta';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PASSA_SIDA, PASSA_TOPP, valdFlytt } from '@/lib/valdPassa';
import { nästaIHögen } from '@/lib/valdNasta';
import { VALD_BILD_LÅDA, VALD_BILD_S, VALD_SPETS_LYFT, valdBildKällor } from '@/lib/valdBild';
import { droppRuta, etikettMått, INGA_LÄGEN, sammaLägen, väljEtikettLägen, type EtikettVal } from '@/lib/bildEtikettLage';
import { BildBricka } from '@/components/BildBricka';
import { BARA_POPULÄRA, BILDHÖG_RADIE, bilderVidZoom, dagensBästa, högPerBricka, väljBildPlatser, type ÖppnaPåDagen } from '@/lib/bildBrickor';
import { nearestCityPoint } from '@/lib/orter';
import { distanceKm, nearestCity } from '@/lib/regionVal';
import { SKYLT_BILDER } from '@/lib/skyltBilder.generated';
import { rutaTillParam } from '@/lib/sok';
import { plattansLästext, plattansVäderOrt, type Punkt } from '@/lib/stadsVader';
import { useSparade } from '@/lib/sparadeContext';
import { stadsbyteFlyger, type KartStadsläge } from '@/lib/startstad';
import { useEmojiBrickor } from '@/lib/useEmojiBrickor';
import { kartTal, läsFelsökning, noteraRörelse, på } from '@/lib/felsokning';
import { useFelsökning } from '@/lib/useFelsokning';
import { MatarRuta } from '@/components/MatarRuta';
import { useHålByte } from '@/lib/useHalByte';
import { useNu } from '@/lib/useNu';
import { useMolnighet } from '@/lib/useMolnighet';
import { useStadsVader } from '@/lib/useStadsVader';
import { useVaderSvep } from '@/lib/useVaderSvep';
import { veckorFramEtikett } from '@/lib/veckorFram';
import { BOOTSTRAP_STYLE, fetchThemeParkStyle, STREETS_STYLE_URL, type StyleJson } from '@/lib/themeParkStyle';
import { dagbytesVal, dagOffset, endaKvar, iBild, KORT_TÄCKER, nästaIBild, nästaPeriodMedEvent, sammaPlats, type Ruta } from '@/lib/vy';

// Titlarna når längre från spetsen än kroppen: sidolägena och över (VADKUL#417).
const TITEL_FÖRFILTER_PT = 240;

/** Kortets tillstånd: valt event, eller väljarlistan (event null) över gruppen. */
interface Kort {
    event: AppFeedEvent | null;
    grupp: AppFeedEvent[];
    /** Valt ur väljarlistan - tillbakapilen finns så länge man står kvar i gruppen. */
    frånLista: boolean;
    /** Kom kortet via ett hopp från söket/stadssidan: ← ☰ tillbaka dit, så
     *  länge man står kvar på just det eventet (webbens searchReturn). */
    retur?: (HoppRetur & { eventId: string }) | null;
}

interface HistorikPost {
    kort: Kort;
    offset: number;
}

/** Kartans fasta bilder (brickorna, krockytorna, skyltarna, Gratis och
 *  bildplatsen) i ett eget register som aldrig ändras (VADKUL#454,
 *  lib/bildDelar) - förut skickades de om med varje ny brickbild. */
/** Längst stilen väntar på loggskyltarnas lista (VADKUL#333). */
const LOGGSKYLT_VÄNTA_MS = 1500;
const FASTA_KARTBILDER = { ...BRICKA_IMAGES, ...HINDER_IMAGES, ...SKYLT_BILDER, ...CHIP_FASTA };
const PRICK_RADIE_UTTRYCK = prickRadie() as unknown as Expression;
const PRICK_RING_UTTRYCK = prickRing() as unknown as Expression;
/** Prickarnas stil - samma objekt vid varje rendering, så källorna inte
 *  ritas om med kartskärmen (VADKUL#454). */
const PRICK_STIL = {
    circleRadius: PRICK_RADIE_UTTRYCK,
    circleColor: ['get', 'farg'] as unknown as Expression,
    circleStrokeColor: '#ffffff',
    circleStrokeWidth: PRICK_RING_UTTRYCK,
    circleOpacity: ['case', ['get', 'past'], 0.5, 1] as unknown as Expression,
    circleStrokeOpacity: ['case', ['get', 'past'], 0.45, 0.9] as unknown as Expression,
};
/** Inzoom-lägets del innan det räknats fram (inga platser). */
const INGA_PLATSER: GeoJSON.FeatureCollection<GeoJSON.Point, BrickProps> = { type: 'FeatureCollection', features: [] };

export default function KartScreen() {
    // `city` bär flödet (länet), `plats` är var kameran står - med en vald
    // startort (VADKUL#275, alla 291 orter) är det orten, annars staden.
    const { city, plats, region, fromGps, manuell, gpsValt, klar, introKlar, väljStad, minPos } = useRegionVal();
    const feed = useEvent(region);
    const maxOffset = horisontOffset(feed.horisontDagar);
    const filter = useFilter();
    const { ärSparad } = useSparade();
    const nuMs = useNu();
    // Dold felsökning av kartan (VADKUL#454, lib/felsokning): brytare och mätare.
    const felsök = useFelsökning();
    const insets = useSafeAreaInsets();

    const [offset, setOffset] = useState(0);
    const [längd, setLängd] = useState<1 | 7>(1);
    const [ruta, setRuta] = useState<Ruta | null>(null);
    const [zoom, setZoom] = useState<number | null>(null);
    // KAMERANS MITT när kartan stannat (VADKUL#454, Josef 12/12: "om de är
    // under 50% av skärmen, så minimeras de till prickar"). Kantramen räknas
    // genom kamerans perspektiv från skärmens mitt (#416), men urvalet fick
    // mitten av kartans OMSLUTANDE ruta - lutad sträcker den sig långt uppåt,
    // så den mitten låg norr om skärmens och allt i nedre halvan räknades
    // som utanför bilden.
    const [kameraMitt, setKameraMitt] = useState<{ lng: number; lat: number } | null>(null);

    // Första starten: introt ovanpå den stilla kartan (en gång per enhet).
    useEffect(() => {
        if (introKlar === false) router.push('/intro');
    }, [introKlar]);

    // ── Underlaget: filter → period → ruta ────────────────────────────────
    // SÖKNINGEN SOM KARTFILTER (josefanderberg/VADKUL#349, webbens
    // searchFilteredEvents, lib/kartSok): termen från sökskärmen ligger kvar
    // när skärmen stängs - då ÄR underlaget träffarna, och brickan under
    // plattan (FilterBricka) släpper dem. Som på webben gäller sökningen ALLA
    // dagar från idag: dagen styr inte kartan, Nästa stegar bara bland
    // träffarna i bild, och prompten, bannrarna och auto-hoppet till Imorgon
    // tiger (webbens promptContextQuiet/autoDayBump under en sökning).
    const sökträffar = useMemo(
        () => kartansSökträffar(feed.data ?? [], filter.sökord, filter),
        [feed.data, filter],
    );
    const sökAktiv = sökträffar !== null;
    const filtrerade = useMemo(
        () => sökträffar ?? (feed.data ?? []).filter(e => matcharFilter(e, filter)),
        [sökträffar, feed.data, filter],
    );
    // Pillens bredd (SokPill mäter sig själv) - toppkromets sidokolumner är
    // minst så breda, så stadsplattan aldrig hamnar under pillen.
    const [pillBredd, setPillBredd] = useState(KNAPP);
    // Toppkromets två sidokolumner är lika breda så plattan står mitt på
    // skärmen (VADKUL#344): den bredaste av profilknappen och sökpillen.
    const sidBredd = Math.max(KNAPP, pillBredd);
    // DYGNET SOM NYCKEL (PR #1:s dagbyte, 31/10): dagfiltren räknas mot
    // `idag` i stället för en egen new Date(), så "Idag" räknas om efter
    // midnatt och när appen väcks nästa dag (useNu) även om flödet, filtret
    // och rutan står still.
    const idagMs = dygnetsStart(nuMs);
    const idag = useMemo(() => new Date(idagMs), [idagMs]);
    // Boostade event (eventBoosts + egna featuredUntil): guldbricka + lyft
    // som stjärnan (4/11) - samma delade lyssnare som kortet (lib/useBoostar).
    // De KRINGGÅR dagklippet nedan (webbens isBoostShownEveryDay): boosten
    // köper synlighet alla dagar t.o.m. featuredUntil, så ett boostat
    // lördagsevent står på kartan redan i dag.
    const boostar = useBoostar();
    const visasIPerioden = useCallback(
        (e: AppFeedEvent) => (sökAktiv
            ? new Date(e.time).getTime() >= idagMs
            : eventIPeriod(e.time, offset, längd, idag) || synligVarjeDag(e, boostar, nuMs, idagMs)),
        [sökAktiv, offset, längd, idag, boostar, nuMs, idagMs],
    );
    // Samma lista så länge eventen är desamma (VADKUL#454, lib/
    // useStillaUnderlag): perioden filtreras om varje minut, men det som hänger
    // på listan - platserna, högarna, molnen - byggs bara om när den ändrats.
    const iPeriod = useSammaLista(useMemo(() => filtrerade.filter(visasIPerioden), [filtrerade, visasIPerioden]));
    // KYRKAN, PRO OCH KORPEN INZOOMAT (VADKUL#253, webbens #240, lib/
    // kartFilter): från zoom 13 (VADKUL#386) ritar kartan även de tre källorna, som
    // om de vore ikryssade. Bara kartans brickor och prickar, molnen och
    // platsens grupp (väljarlistan, +N) läser kartUnderlag/kartPeriod. Listan
    // i kortet, plattans siffror, prompten, bannrarna och Nästa går genom
    // filtrerade/iPeriod som förut. Utzoomat är det exakt filtrerade/iPeriod
    // (samma referens).
    // GRÄNSEN BYGGER INGET (VADKUL#454, Josef 11/12: "Det laggar fortfarande
    // för mycket på kartan på appen"): förut räknades underlaget om när zoomen
    // passerade 13, och då byggdes hela landets platser och prickar om vid
    // varje passage - in och ut. Nu räknas inzoom-läget fram oberoende av
    // zoomen, så snart kartan stannat en nivå före gränsen (sedan står det
    // kvar), och gränsen byter bara vilket läge som visas (lib/inzoomPlatser).
    const inzoom = optInPåKartan(zoom);
    const [inzoomVarm, setInzoomVarm] = useState(false);
    if (!inzoomVarm && zoom !== null && zoom >= OPT_IN_KARTA_MIN_ZOOM - 1) setInzoomVarm(true);
    const varm = inzoomVarm || inzoom;
    const inzoomFilter = useMemo(() => medInzoomKällor(filter), [filter]);
    // Under en sökning tar inzoom-källorna samma sökning (webbens
    // mapEventsFor på searchFilteredEvents) - kyrkan visar bara sina träffar.
    const överUnderlag = useMemo(
        () => (!varm
            ? null
            : sökAktiv
                ? kartansSökträffar(feed.data ?? [], filter.sökord, inzoomFilter) ?? filtrerade
                : kartansUrval(true, filtrerade, feed.data ?? [], e => matcharFilter(e, inzoomFilter))),
        [varm, sökAktiv, filtrerade, feed.data, filter.sökord, inzoomFilter],
    );
    // Det inzoom-läget lägger till. Perioden räknas om varje minut (useNu), så
    // bara tillägget filtreras då - inte hela flödet en gång till. Saknas
    // något av listans underlag i inzoom-läget (en sökning kan rangordna om)
    // räknas läget fram helt.
    const inzoomTillägg = useMemo(() => {
        if (överUnderlag === null || överUnderlag === filtrerade) return null;
        const iFiltrerade = new Set(filtrerade);
        const tillägg = överUnderlag.filter(e => !iFiltrerade.has(e));
        return { tillägg, helt: filtrerade.length + tillägg.length !== överUnderlag.length };
    }, [överUnderlag, filtrerade]);
    const överPeriod = useSammaLista(useMemo(() => {
        if (överUnderlag === null) return null;
        if (!inzoomTillägg) return iPeriod;
        if (inzoomTillägg.helt) return överUnderlag.filter(visasIPerioden);
        const extra = inzoomTillägg.tillägg.filter(visasIPerioden);
        return extra.length > 0 ? [...iPeriod, ...extra] : iPeriod;
    }, [överUnderlag, inzoomTillägg, iPeriod, visasIPerioden]));
    const kartUnderlag = inzoom && överUnderlag ? överUnderlag : filtrerade;
    const kartPeriod = inzoom && överPeriod ? överPeriod : iPeriod;
    /** Platsens grupp en annan dag än den visade (listraden, Nästa-dagbytet):
     *  som kartans bricka räknar den, alltså med källorna inzoomat. */
    const kartansDag = (o: number, l: number) => kartUnderlag.filter(e => eventIPeriod(e.time, o, l));
    const iRutan = useMemo(
        () => (ruta ? filtrerade.filter(e => iBild(e.lat, e.lng, ruta)) : []),
        [filtrerade, ruta],
    );
    const räkna = (o: number, l: number) => iRutan.filter(e => eventIPeriod(e.time, o, l, idag));
    const antalDag = ruta && feed.data ? räkna(offset, 1).length : null;
    const antalVecka = ruta && feed.data ? räkna(offset, 7).length : null;
    const idagIRutan = useMemo(() => iRutan.filter(e => eventIPeriod(e.time, 0, 1, idag)), [iRutan, idag]);
    const imorgonIRutan = useMemo(() => iRutan.filter(e => eventIPeriod(e.time, 1, 1, idag)), [iRutan, idag]);
    const hemmadag = !sökAktiv && shouldAutoBumpDay(idagIRutan, imorgonIRutan, nuMs) ? 1 : 0;

    // ── Stilen: bootstrap-plattan tills nöjesfältet hämtats, Voyager vid fel.
    // Den här kartan laddar skyltbilderna (FASTA_KARTBILDER) och ber därför
    // om platsskyltarna i stilen.
    const [mapStyle, setMapStyle] = useState<StyleJson | string>(BOOTSTRAP_STYLE);
    // LOGGSKYLTARNA (VADKUL#333, lib/kartLoggskyltar): webbens lista hämtas
    // samtidigt som stilen och läggs i den, så att stilen inte laddas om när
    // listan kommer. Dröjer listan väntar stilen inte längre än
    // LOGGSKYLT_VÄNTA_MS - då kommer skyltarna med en omladdning efteråt.
    const [loggskyltar, setLoggskyltar] = useState<Loggskylt[]>([]);
    useEffect(() => {
        let aktiv = true;
        const lista = fetch(LOGGSKYLTAR_URL)
            .then(r => (r.ok ? r.json() : null))
            .then(json => läsLoggskyltar(json, Date.now()))
            .catch(() => [] as Loggskylt[]);
        const kortVänta = new Promise<null>(res => setTimeout(() => res(null), LOGGSKYLT_VÄNTA_MS));
        fetchThemeParkStyle({ skyltar: true, hus3d: true })
            .then(async s => {
                const tidig = await Promise.race([lista, kortVänta]);
                if (!aktiv) return;
                if (tidig) setLoggskyltar(tidig);
                setMapStyle(s);
            })
            .catch(() => { if (aktiv) setMapStyle(STREETS_STYLE_URL); });
        void lista.then(l => { if (aktiv && l.length) setLoggskyltar(prev => (prev.length ? prev : l)); });
        return () => { aktiv = false; };
    }, []);
    const loggBilder = useMemo(() => loggskyltBilder(loggskyltar), [loggskyltar]);
    // KARTVALET I PROFILEN (josefanderberg/VADKUL#459, webbens
    // useKartVal/v2MapSkyltVal): skylttyperna man slagit av göms, och moln
    // och väder kan slås av. Skyltvalet läggs i stilen (lib/kartSkyltar
    // medSkyltVal) - samma stil tillbaka när inget är avslaget.
    const { val: kartVal, laddad: kartValLaddad } = useKartVal();
    const kartStil = useMemo(
        () => medSkyltVal(medLoggskyltar(mapStyle, loggskyltar), kartVal.doldaSkyltar),
        [mapStyle, loggskyltar, kartVal.doldaSkyltar],
    );

    // ── Kameran: stadsbytet gör ETT hopp, via ref (kontrollerade Camera-props
    // hade slagits med användarens panorering). Startstaden ligger redan i
    // initialViewState.
    const mapRef = useRef<MapRef>(null);
    const cameraRef = useRef<CameraRef>(null);
    // ── Lutningen (lib/kartLutning, VADKUL#296): kartan lutar sig med zoomen
    // som på webben. Egna kamerahopp skickar med målzoomens lutning.
    const pitchRef = useRef(0);
    const lutadeRef = useRef(0);
    const rättarRef = useRef(false);
    const stoppTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Dubbeltrycket (lib/dubbeltryck, VADKUL#338): kartmotorns egen zoom-
    // animation får inte brytas av lutningssteget. Rotvyn räknar trycken.
    const dubbeltryckRef = useRef(INGET_DUBBELTRYCK);
    /** Dubbeltryckets eget hopp: kameran vid andra tryckets start och punkten
     *  under fingret (räknas om asynkront), så zoom och lutning kan tonas
     *  tillsammans när kartmotorns animation börjar. */
    const dubbeltryckHoppRef = useRef<{ upptäckt: number; zoom: number; mitt: LngLat; tryck: LngLat } | null>(null);
    const zoomRef = useRef(11);
    const mittRef = useRef<LngLat>([plats.lng, plats.lat]);
    const kameraMål = (målZoom: number) => stoppMedLutning(målZoom, pitchRef.current, Platform.OS);
    useEffect(() => () => { if (stoppTimerRef.current) clearTimeout(stoppTimerRef.current); }, []);
    const förstaRef = useRef(true);
    /** Platsen (namnet) vars landning ännu inte fått sitt auto-hopp. */
    const landningRef = useRef<string | null>(plats.name);
    /** Satt när ett hopp (lib/kartHopp) bytte stad: kameran flyger till
     *  EVENTET i stället för stadens mitt. */
    const stadsHoppRef = useRef<AppFeedEvent | null>(null);
    /** Mitt i ett stadshopp är MÅLET sanningen för plattans ortsnamn
     *  (webbens liveCityName) och för vädret i dagchipet (webbens
     *  plattaWeatherPoint) - kartans mitt beskriver ännu förra stället.
     *  Släpps när kartan stannat. */
    const [hoppMål, setHoppMål] = useState<(Punkt & { name: string }) | null>(null);
    /** Stadsläget vid förra körningen - GPS-svaret jämförs mot det. "Återgå
     *  till min plats" (gpsValt) är ett eget val: då flyger kameran även när
     *  GPS:en landar i staden som redan visas (startvalet 31/10). */
    const förraStadRef = useRef<KartStadsläge>({ plats: plats.name, fromGps, manuell: manuell || gpsValt });
    useEffect(() => {
        if (!klar) return;
        const förra = förraStadRef.current;
        const ny: KartStadsläge = { plats: plats.name, fromGps, manuell: manuell || gpsValt };
        förraStadRef.current = ny;
        if (förstaRef.current) {
            förstaRef.current = false;
            return;
        }
        const hopp = stadsHoppRef.current;
        if (hopp) {
            // Dagen är eventets - inget auto-hopp till Imorgon vid landningen.
            stadsHoppRef.current = null;
            landningRef.current = null;
            setHoppMål(nearestCityPoint(hopp.lat, hopp.lng));
            cameraRef.current?.flyTo({ center: [hopp.lng, hopp.lat], ...kameraMål(11), duration: 1500 });
            return;
        }
        // GPS-svaret landade i staden kartan redan står i (startstaden):
        // inget hopp och ingen ny landning - man kan redan ha panorerat
        // (PR #1:s kamerafix, 31/10, lib/startstad).
        if (!stadsbyteFlyger(förra, ny)) return;
        landningRef.current = plats.name;
        setHoppMål(plats);
        cameraRef.current?.flyTo({ center: [plats.lng, plats.lat], ...kameraMål(11), duration: 1500 });
    }, [klar, plats, fromGps, manuell, gpsValt]);

    // Molnlagret (components/KartMoln) följer kartans kamera: första vyn här,
    // sedan kartans rörelsehändelser.
    const molnRef = useRef<KartMolnRef>(null);
    // Rutan som visar vad en tryckt platsskylt är (components/SkyltRuta).
    const skyltRef = useRef<SkyltRutaRef>(null);
    // Kamerans mitt på skärmen mäts med kartans egen projektion när kartan
    // står still: iOS lägger mitten mellan statusraden och hemstrecket, inte
    // mitt i vyn, och molnen ska stå där kartan står (lib/molnMotor.sättMitt).
    const mätMolnMitt = useCallback((mitt: LngLat) => {
        mapRef.current?.project(mitt)
            .then(([x, y]) => molnRef.current?.mitt(x, y))
            .catch(() => { /* kartan inte klar */ });
    }, []);
    const läsRuta = useCallback(() => {
        mapRef.current?.getViewState()
            .then(v => {
                setRuta(v.bounds);
                setZoom(v.zoom);
                setKameraMitt({ lng: v.center[0], lat: v.center[1] });
                molnRef.current?.stannat(v);
                mätMolnMitt(v.center);
            })
            .catch(() => { /* kartan inte klar */ });
    }, [mätMolnMitt]);

    // ── Kortet: val, väljarlista, Nästa/Bakåt ─────────────────────────────
    const [kort, setKort] = useState<Kort | null>(null);
    // DEN VALDA STÅR KVAR VID KARTKLICK (VADKUL#446, webbens #431, Josef 9/12:
    // "om jag klickar på kartan så kan väl fortfarande den man valt vara en
    // stor bildeventmarkör. Ifall man bara vill se den"): ett tryck på tom
    // karta stänger kortet men eventet hålls kvar och ritas som den valda.
    // Kameran rör sig inte. Nästa tryck på tom karta tar bort det, ett tryck
    // på det öppnar kortet igen. Ett nytt val, söket eller att eventet faller
    // ur kartan (dagbyte, filter) tar också bort det. ✕ och svep stänger som
    // förut - bara kartklicket håller kvar.
    const [kvar, setKvar] = useState<AppFeedEvent | null>(null);
    const ankareRef = useRef<AppFeedEvent | null>(null);
    const [besökta, setBesökta] = useState<Set<string>>(new Set());
    const [historik, setHistorik] = useState<HistorikPost[]>([]);

    // ── Auto-hoppet till Imorgon (webbens utils/autoDayBump, kartans ruta) ─
    // Prövas en gång per landning, när rutan står över staden och flödet
    // finns, och en gång per NYTT BESÖK (VADKUL#515): webben laddas om, men
    // appen ligger kvar i bakgrunden - öppnas den på kvällen är det samma
    // skärm som i eftermiddags. Ett nytt dygn prövas också, så att gårdagens
    // hopp till Imorgon inte står kvar en dag fram. Vid ett nytt besök gäller
    // rutan som den står, inte stadens mitt. Regeln: lib/harVarit autoDag.
    const nyttBesökRef = useRef(false);
    const autoHoppadRef = useRef(false);
    const [besök, setBesök] = useState(0);
    useEffect(() => {
        let bortaSedan: number | null = null;
        const sub = AppState.addEventListener('change', s => {
            if (s === 'background') bortaSedan = Date.now();
            else if (s === 'active') {
                if (nyttBesök(bortaSedan, Date.now())) {
                    nyttBesökRef.current = true;
                    setBesök(n => n + 1);
                }
                bortaSedan = null;
            }
        });
        return () => sub.remove();
    }, []);
    const prövatDygnRef = useRef(idagMs);
    useEffect(() => {
        if (prövatDygnRef.current !== idagMs) {
            prövatDygnRef.current = idagMs;
            nyttBesökRef.current = true;
        }
        // Lämnar man Imorgon själv är hoppet inte längre vårt.
        if (offset !== 1) autoHoppadRef.current = false;
        if (!ruta || !feed.data) return;
        const landat = landningRef.current === plats.name && iBild(plats.lat, plats.lng, ruta);
        if (!landat && !nyttBesökRef.current) return;
        if (landat) landningRef.current = null;
        nyttBesökRef.current = false;
        // Aldrig över ett öppet kort, veckovyn eller en sökning.
        if (kort || längd !== 1 || sökAktiv) return;
        const dag = autoDag(offset, autoHoppadRef.current, hemmadag);
        if (dag === offset) return;
        autoHoppadRef.current = dag === 1;
        setOffset(dag);
    }, [plats, ruta, feed.data, offset, längd, hemmadag, idagMs, besök, kort, sökAktiv]);

    const öppna = (e: AppFeedEvent, underlag: readonly AppFeedEvent[]) => {
        setKvar(null);
        const grupp = sammaPlats(underlag, e);
        // Bara ett event kvar i högen (resten har varit): öppna det direkt, som
        // valt ur listan så ← ☰ når de som varit (VADKUL#509, webbens #505).
        const enda = endaKvar(grupp, Date.now());
        ankareRef.current = enda ?? (grupp.length > 1 ? null : e);
        setBesökta(new Set());
        setHistorik([]);
        if (enda) {
            setKort({ event: enda, grupp, frånLista: true });
            return;
        }
        setKort(grupp.length > 1 ? { event: null, grupp, frånLista: false } : { event: e, grupp, frånLista: false });
    };

    // HELA DEN VALDA SYNS (VADKUL#446, webbens #409, lib/valdPassa): efter ett
    // tryck flyttas kartan bara så mycket som behövs, på samma zoom, så att
    // den stora valda och titeln ryms under toppraden, innanför sidorna och
    // ovanför kortet. Flytten räknas mot kamerans egen mitt på skärmen (iOS
    // lägger den inte mitt i vyn, se mätMolnMitt). Nästa och dagbytet rör
    // fortfarande inte kameran.
    const passaInValda = (e: AppFeedEvent) => {
        const karta = mapRef.current;
        if (!karta) return;
        void (async () => {
            try {
                const [x, y] = await karta.project([e.lng, e.lat]);
                const yta = {
                    vänster: PASSA_SIDA,
                    topp: insets.top + PASSA_TOPP,
                    höger: fönster.width - PASSA_SIDA,
                    botten: fönster.height * (1 - KORT_TÄCKER),
                };
                const { dx, dy } = valdFlytt({ x, y: y - VALD_SPETS_LYFT }, yta);
                if (!dx && !dy) return;
                const [cx, cy] = await karta.project(mittRef.current);
                const mål = await karta.unproject([cx - dx, cy - dy]);
                cameraRef.current?.easeTo({ center: mål, duration: 450 });
            } catch { /* kartan inte klar */ }
        })();
    };

    const trycktBricka = (id: string) => {
        const e = kartPeriod.find(x => x.id === id);
        if (!e) return;
        öppna(e, kartPeriod);
        passaInValda(e);
    };


    const väljIGrupp = (e: AppFeedEvent) => {
        if (!ankareRef.current) ankareRef.current = e;
        // Returen (stadssidan/arrangören) följer med inom samma plats, så ←
        // fortfarande leder tillbaka till listan man kom från.
        setKort(k => ({ event: e, grupp: k?.grupp ?? [e], frånLista: k ? k.event === null || k.frånLista : false, retur: k?.retur ?? null }));
    };

    const stängKort = () => {
        setKort(null);
        setHistorik([]);
        ankareRef.current = null;
    };

    // ── Djuplänken ?event= (webbens djuplänk; universella länkar /e/<slug>
    // och notiserna landar här via src/app/e). Eventet öppnas DIREKT, på sin
    // dag, och kameran flyger dit - valet är redan gjort. Finns det inte i det
    // laddade flödet (annat län, användarskapat) hämtas det via /api/event.
    // ?inb=1&fran=<uid> = Bjud med-inbjudan: bannern i svarsraden tills man
    // stänger den eller väljer ett annat event.
    const länk = useLocalSearchParams<{ event?: string; inb?: string; fran?: string }>();
    const [inbjudan, setInbjudan] = useState<{ eventId: string; fran: string | null } | null>(null);
    useEffect(() => {
        const id = länk.event;
        if (!id) return;
        let aktiv = true;
        (async () => {
            const e = (feed.data ?? []).find(x => x.id === id)
                ?? hittaAnvändarEvent(id)
                ?? await fetchEventSomFlöde(id).catch(() => null);
            if (!aktiv) return;
            router.setParams({ event: undefined, inb: undefined, fran: undefined });
            if (!e) return;
            setLängd(1);
            setOffset(Math.max(0, Math.min(maxOffset, dagOffset(e.time))));
            cameraRef.current?.flyTo({ center: [e.lng, e.lat], ...kameraMål(14), duration: 900 });
            ankareRef.current = e;
            setBesökta(new Set());
            setHistorik([]);
            setKort({ event: e, grupp: [e], frånLista: false });
            setInbjudan(länk.inb ? { eventId: e.id, fran: länk.fran ?? null } : null);
        })();
        return () => { aktiv = false; };
        // Bara när länken byts - flödet läses i stunden.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [länk.event]);
    useEffect(() => {
        if (inbjudan && kort?.event?.id !== inbjudan.eventId) setInbjudan(null);
    }, [kort, inbjudan]);

    // ── PRIVAT INBJUDAN (josefanderberg/VADKUL#461): vadkul.se/?privat=<id>&k=<kod>
    // (universella länken från delningen och från notisen "Du är bjuden!").
    // Utloggad: inloggningen först, inbjudan väntar tills kontot finns. Gå med
    // (data/privataEvent.gåMed, samma regler som webben) och öppna eventet.
    const privatLänk = useLocalSearchParams<{ privat?: string; k?: string }>();
    const { användare: inbjudenKonto } = useKonto();
    const väntandeInbjudanRef = useRef<{ docId: string; kod: string } | null>(null);
    useEffect(() => {
        if (privatLänk.privat || privatLänk.k) {
            const ny = läsInbjudan(privatLänk.privat, privatLänk.k);
            router.setParams({ privat: undefined, k: undefined });
            if (ny) väntandeInbjudanRef.current = ny;
        }
        const inb = väntandeInbjudanRef.current;
        if (!inb || inbjudenKonto === undefined) return;
        if (!inbjudenKonto) {
            router.push('/konto?lage=logga-in');
            return;
        }
        väntandeInbjudanRef.current = null;
        const uid = inbjudenKonto.uid;
        // Ingen avbrytning: parameterbytet ovan kör effekten igen direkt,
        // och kartskärmen avmonteras aldrig (stackens botten).
        void (async () => {
            const svar = await gåMed(inb.docId, inb.kod, uid);
            const e = svar === 'nekad' ? null : await hämtaPrivatEvent(inb.docId);
            if (!e) {
                Alert.alert('Inbjudan gäller inte längre', 'Eventet har redan varit, eller så har värden bytt länk. Be om en ny.');
                return;
            }
            if (svar === 'gick-med') Alert.alert('Du är med på gästlistan', e.title);
            setLängd(1);
            setOffset(Math.max(0, Math.min(maxOffset, dagOffset(e.time))));
            cameraRef.current?.flyTo({ center: [e.lng, e.lat], ...kameraMål(14), duration: 900 });
            ankareRef.current = e;
            setBesökta(new Set());
            setHistorik([]);
            setKort({ event: e, grupp: [e], frånLista: false });
        })();
        // Kör när länken kommer in eller kontot blivit klart.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [privatLänk.privat, privatLänk.k, inbjudenKonto]);

    // Tryck på en push-notis (appen stängd eller i bakgrunden): påminnelsen
    // går till /e/<slug> (som en delad länk), helgtipset till stadssidan.
    // Kartan är alltid stackens botten, så navigatorn är redo när den här
    // effekten körs - därför bor lyssnaren här och inte i rotlayouten.
    useEffect(() => lyssnaPåNotisTryck(mål => router.push(mål as Parameters<typeof router.push>[0])), []);

    // ── Hoppet från söket, profilen och stadssidan (lib/kartHopp, webbens
    // jumpToEvent): skärmen stänger sig och eventet väljs HÄR, på sin dag,
    // som vid ett kartklick - kortet får Nästa och listan under kortet.
    // Kameran står still om brickan syns ovanför kortet, annars panorerar den
    // dit på samma zoom (webbens recenterOnSelected). Kom hoppet från en
    // stadssida (eller sökets ort), eller ligger eventet i ett annat län,
    // byter kartan stad och flyger till eventet.
    /** Hoppet lade kortet på en dag där eventet inte finns (passerat event ur
     *  profilens historik) - periodbytet får inte stänga det kortet. */
    const hoppPeriodRef = useRef(false);
    const utförHopp = (h: KartHopp) => {
        const e = h.event;
        const iFlödet = (feed.data ?? []).some(x => x.id === e.id);
        const målStad = hoppStad(e, { iFlödet, stad: city, stadSlug: h.stadSlug });
        const d = hoppDag(e, new Date(), maxOffset);
        hoppPeriodRef.current = (d !== offset || längd !== 1) && !eventIPeriod(e.time, d, 1);
        setLängd(1);
        setOffset(d);
        // Sökets kategoriord byter kartans filter i samma steg - gruppen
        // räknas med det NYA filtret (staten hinner inte slå igenom här).
        let urval = filtrerade;
        if (h.kategorier) {
            filter.sättUrval(h.kategorier);
            const nytt = { kategorier: h.kategorier, populärt: false, källa: null, optIn: filter.optIn };
            urval = (feed.data ?? []).filter(x => matcharFilter(x, nytt));
        }
        const period = urval.filter(x => eventIPeriod(x.time, d, 1));
        ankareRef.current = e;
        setBesökta(new Set());
        setHistorik([]);
        setKort({
            event: e,
            grupp: iFlödet ? sammaPlats(period, e) : [e],
            frånLista: false,
            retur: h.retur ? { ...h.retur, eventId: e.id } : null,
        });
        if (målStad) {
            stadsHoppRef.current = e;
            väljStad(målStad);
            return;
        }
        const mitt = ruta ? hoppPanorering(e, ruta) : [e.lng, e.lat] as [number, number];
        if (mitt) cameraRef.current?.easeTo({ center: mitt, duration: 500 });
    };
    const utförHoppRef = useRef(utförHopp);
    useEffect(() => { utförHoppRef.current = utförHopp; });
    useEffect(() => {
        if (!klar) return;
        const ta = () => {
            const h = taKartHopp();
            if (h) utförHoppRef.current(h);
        };
        ta();
        return prenumereraKartHopp(ta);
    }, [klar]);

    // Nästa: närmaste obesökta i bild (ovanför kortet, inte passerat), sedan
    // nästa dag med event i bild - inget nytt varv, kameran står still.
    // Nästa bläddrar bland listans event (iPeriod): kyrkan, PRO och Korpen
    // inzoomat finns bara på kartan, som på webben (VADKUL#253).
    const poolIBild = useMemo(
        () => (ruta ? iPeriod.filter(e => iBild(e.lat, e.lng, ruta, KORT_TÄCKER) && !isEventPast(e, nuMs)) : []),
        [iPeriod, ruta, nuMs],
    );
    // VÄLJARLISTAN RÄKNAS SOM ETT VALT EVENT (Josef 23/10: "om jag klickar
    // på ett multievent så ska den ju öppnas så ska jag ju se den nästa
    // knappen uppe åt höger"): står kortet på högen (event null) utgår Nästa
    // från gruppens första event - hela högen ligger på samma plats, så
    // nästaIBild märker alla dem som besökta och går till närmaste andra
    // bricka. Bakåt tar en tillbaka till listan (historiken sparar kortet).
    const aktuellt = kort ? kort.event ?? kort.grupp[0] ?? null : null;
    const nästaHär = aktuellt && ruta
        ? nästaIBild(ankareRef.current ?? aktuellt, aktuellt, poolIBild, besökta).nästa
        : null;
    const nästaDag = useMemo(() => {
        // Under en sökning finns inga dagar att stega i (webbens
        // nextTourDayOffset) - träffarna i bild är hela poolen.
        if (!ruta || sökAktiv) return null;
        const dagar = filtrerade
            .filter(e => iBild(e.lat, e.lng, ruta, KORT_TÄCKER) && !isEventPast(e, nuMs))
            .map(e => dagOffset(e.time));
        return nästaPeriodMedEvent(dagar, offset, längd);
    }, [filtrerade, ruta, nuMs, offset, längd, sökAktiv]);

    const push = () => { if (kort) setHistorik(h => [...h, { kort, offset }]); };

    // Förhandsvisningarna i navraden (webbens Nästa/Föregående-knappar visar
    // vart man går): föregående = historikens topp, antal = gruppens längd.
    const bakåtKort = historik.length > 0 ? historik[historik.length - 1].kort : null;
    const nav: KortNav | undefined = aktuellt
        ? {
            nästaEtikett: nästaHär ? 'NÄSTA' : nästaDag !== null ? periodLabel(nästaDag, längd).toUpperCase() : null,
            nästaEvent: nästaHär,
            nästaAntal: nästaHär ? sammaPlats(kartPeriod, nästaHär).length : 0,
            bakåtEvent: bakåtKort ? bakåtKort.event ?? bakåtKort.grupp[0] ?? null : null,
            bakåtAntal: bakåtKort?.grupp.length ?? 0,
            onNästa: () => {
                if (!aktuellt || !ruta) return;
                // Från väljarlistan finns inget ankare än (det sätts när man
                // väljer ur högen) - högens plats blir ankaret, som ett
                // kartklick på en enkel bricka.
                if (!ankareRef.current) ankareRef.current = aktuellt;
                const steg = nästaIBild(ankareRef.current, aktuellt, poolIBild, besökta);
                push();
                if (steg.nästa) {
                    setBesökta(steg.besökta);
                    setKort({ event: steg.nästa, grupp: sammaPlats(kartPeriod, steg.nästa), frånLista: false });
                    return;
                }
                if (nästaDag === null) return;
                // Dagbytets nyval: närmast kartans mitt bland eventen i bild.
                const period = filtrerade.filter(e => eventIPeriod(e.time, nästaDag, längd));
                const kandidater = period.filter(e => iBild(e.lat, e.lng, ruta, KORT_TÄCKER) && !isEventPast(e, nuMs));
                const mitt = { lat: (ruta[1] + ruta[3]) / 2, lng: (ruta[0] + ruta[2]) / 2 };
                const val = kandidater.reduce<AppFeedEvent | null>((bäst, e) =>
                    !bäst || distanceKm(mitt.lat, mitt.lng, e.lat, e.lng) < distanceKm(mitt.lat, mitt.lng, bäst.lat, bäst.lng)
                        ? e : bäst, null);
                if (!val) return;
                setOffset(nästaDag);
                ankareRef.current = val;
                setBesökta(new Set());
                setKort({ event: val, grupp: sammaPlats(kartansDag(nästaDag, längd), val), frånLista: false });
            },
            onBakåt: historik.length > 0
                ? () => {
                    const sista = historik[historik.length - 1];
                    setHistorik(h => h.slice(0, -1));
                    setOffset(sista.offset);
                    setKort(sista.kort);
                }
                // Kortet kom från stadssidan, arrangörssidan eller söket och
                // historiken är slut: ← tar en tillbaka dit, till samma
                // ställe i listan (Josef 5/11, lib/listRetur).
                : kort?.retur
                    ? () => router.push(kort.retur!.href)
                    : null,
            bakåtEtikett: historik.length === 0 ? kort?.retur?.etikett : undefined,
        }
        : undefined;

    // Rad i kortets lista: byt event (och dag, om det ligger utanför perioden).
    const väljUrLista = (e: AppFeedEvent) => {
        push();
        const d = dagOffset(e.time);
        const nyOffset = eventIPeriod(e.time, offset, längd) ? offset : Math.max(0, d);
        if (nyOffset !== offset) setOffset(nyOffset);
        ankareRef.current = e;
        setBesökta(new Set());
        setKort({ event: e, grupp: sammaPlats(kartansDag(nyOffset, längd), e), frånLista: false });
    };

    // DAGBYTET BYTER KORTETS EVENT, STÄNGER INTE (VADKUL#455, Josef 13/12:
    // "när jag byter dag, då försvinner den eventkortet [...] den ska ju bara
    // byta och inte stänga ner"). Webbens dagbytes-effekt (#440): står det
    // valda kvar i den nya perioden (dag -> vecka, boostat) behålls det,
    // annars följer kortet med till eventet i bild närmast kartans mitt
    // (lib/vy.dagbytesVal). Kameran står still. ← tar en tillbaka till
    // eventet och dagen man stod på. Bara en tom period stänger kortet.
    // Gäller dagpillen ovanför kortet och dagväljaren i botten.
    const förraOffsetRef = useRef(offset);
    useEffect(() => {
        const förraOffset = förraOffsetRef.current;
        förraOffsetRef.current = offset;
        if (hoppPeriodRef.current) {
            hoppPeriodRef.current = false;
            return;
        }
        // Under en sökning står alla träffar på kartan oavsett dag (#349).
        if (sökAktiv || !kort) return;
        const valt = kort.event ?? kort.grupp[0] ?? null;
        if (!valt) return;
        // Ett boostat event står på kartan alla dagar (synligVarjeDag).
        if (eventIPeriod(valt.time, offset, längd) || synligVarjeDag(valt, boostar, nuMs, idagMs)) return;
        const mitt = kameraMitt ?? (ruta ? rutansMitt(ruta) : null);
        const nytt = dagbytesVal(iPeriod, mitt, ruta, e => isEventPast(e, nuMs));
        if (!nytt) {
            stängKort();
            return;
        }
        setHistorik(h => [...h, { kort, offset: förraOffset }]);
        ankareRef.current = nytt;
        setBesökta(new Set());
        setKort({ event: nytt, grupp: sammaPlats(kartPeriod, nytt), frånLista: false });
        // bara vid periodbyte
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [offset, längd]);

    // ── Brickorna ─────────────────────────────────────────────────────────
    // Stjärnmärkta event (eventStars): guldbricka + representantlyft - delar
    // prenumeration med eventkortet (EN Firestore-lyssnare i data/stjarnor).
    const [stjärnmärkta, setStjärnmärkta] = useState<ReadonlySet<string>>(new Set());
    useEffect(() => prenumereraStjärnmärkta(setStjärnmärkta), []);
    const valtId = kort ? kort.event?.id ?? kort.grupp[0]?.id ?? null : kvar?.id ?? null;
    // Platserna byggs UTAN valet (Josef 11/11, VADKUL#187): ett byte av event
    // fick annars hela brickkällan att ritas om (alla brickor blinkade) och
    // multibrickorna att börja om på första bilden. Den valda platsen är en
    // egen bricka som kartan ritar överst (lib/kartlager.valdPlats).
    // ÖPPNA PÅ DAGEN (webbens #389/#393, lib/bildBrickor): de populära och de
    // högst rankade i kartans bild. De får klockslaget som chip under titeln
    // (#446, lib/brickRad) och bild från stadszoom (#443). ÄVEN IDAG sedan
    // VADKUL#449 (Josef 11/12: "det funkar ju inte nu när man är på idag ...
    // Men sen visas inte den extra infon tid och pris på apparna"): det som
    // pågår eller börjar inom 2 h har kvar sin "om 45 min", passerade räknas
    // inte (nuMs räknar om urvalet). Mängden byggs om bara när id:na byts
    // (strängnyckel).
    // PLATSERNA BEROR INTE PÅ RUTAN (VADKUL#454, Josef 11/12: "Appen laggar
    // asmycket så fort man zoomar ut och in"): med urvalet i byggBrickor
    // byggdes HELA landets platser om vid varje stopp. Platserna byggs med
    // bara de populära öppna, och de bästa i bild läggs på de tända brickorna
    // (brickor, hål) med medDagensBästa - högst fem event.
    const dagensBästaNyckel = useMemo(
        () => dagensBästa(kartPeriod, ruta, undefined, e => isEventPast(e, nuMs)).join('\n'),
        [kartPeriod, ruta, nuMs],
    );
    const öppnaPåDagen = useMemo<ÖppnaPåDagen>(
        () => new Set(dagensBästaNyckel.split('\n').filter(Boolean)),
        [dagensBästaNyckel],
    );
    // Båda lägena på en gång (VADKUL#454, lib/inzoomPlatser): gränsen vid zoom
    // 13 byter bara referens. De gemensamma platserna följer klockan, och av
    // de platser källorna ändrar bara det visade lägets del - den andra står
    // still tills gränsen passeras (lib/useStillaUnderlag), så minuten kostar
    // som förut. Uppslaget per id täcker båda lägenas event.
    const delning = useMemo(() => delaUnderlag(iPeriod, överPeriod), [iPeriod, överPeriod]);
    const visarÖver = inzoom && delning.överBerörda !== null;
    const underNu = useKlockaNärSynlig(nuMs, !visarÖver);
    const överNu = useKlockaNärSynlig(nuMs, visarÖver);
    const gemensamma = useMemo(
        () => byggBrickor(delning.orörda, { nowMs: nuMs, ärSparad, stjärnor: stjärnmärkta, boostar, öppna: BARA_POPULÄRA }),
        [delning, nuMs, ärSparad, stjärnmärkta, boostar],
    );
    const underDel = useMemo(
        () => byggBrickor(delning.underBerörda, { nowMs: underNu, ärSparad, stjärnor: stjärnmärkta, boostar, öppna: BARA_POPULÄRA }),
        [delning, underNu, ärSparad, stjärnmärkta, boostar],
    );
    const överDel = useMemo(
        () => (delning.överBerörda
            ? byggBrickor(delning.överBerörda, { nowMs: överNu, ärSparad, stjärnor: stjärnmärkta, boostar, öppna: BARA_POPULÄRA })
            : null),
        [delning, överNu, ärSparad, stjärnmärkta, boostar],
    );
    const platser = useMemo(
        () => (visarÖver && överDel ? samla(gemensamma, överDel) : samla(gemensamma, underDel)),
        [visarÖver, gemensamma, underDel, överDel],
    );
    const perId = useMemo(
        () => eventPerId(överPeriod && överPeriod !== iPeriod ? [...iPeriod, ...överPeriod] : iPeriod),
        [iPeriod, överPeriod],
    );
    // +N RÄKNAR NER (VADKUL#190, webbens visitedOrderRef): ordningen man valt
    // eventen på den valda platsen. Härleds ur valet under renderingen
    // (Reacts "justera state när indata ändras"; bläddraTill ger samma objekt
    // när inget ändrats), så pagern, listan, Bakåt och djuplänken räknas lika.
    // Bara den valda platsens egen lilla källa får ny siffra - brickkällan
    // rörs inte (#187).
    const [bläddring, setBläddring] = useState<Bläddring>(INGEN_BLÄDDRING);
    const nyBläddring = bläddraTill(bläddring, aktuellt);
    if (nyBläddring !== bläddring) setBläddring(nyBläddring);
    const vald = useMemo(
        () => valdPlats(kartPeriod, valtId, { nowMs: nuMs, ärSparad, stjärnor: stjärnmärkta, boostar, öppna: öppnaPåDagen }, bläddring.ordning),
        [kartPeriod, valtId, nuMs, ärSparad, stjärnmärkta, boostar, bläddring.ordning, öppnaPåDagen],
    );
    // BRICKOR KRING MITTEN, PRICKAR ANNARS (Josef 19/10, lib/kartUrval -
    // webbens reveal-urval): de ~50 platserna närmast kartans mitt är
    // brickor, resten av landet billiga prickar. Brickorna räknas om när
    // kartan stannat (onRegionDidChange sätter ruta/zoom), så urvalet följer
    // med när man panorerar. Prick-källan beror bara på platserna och skickas
    // inte om vid panorering - de som är brickor döljs med filtret.
    const urvalsMitt = useMemo(() => kameraMitt ?? (ruta ? rutansMitt(ruta) : null), [kameraMitt, ruta]);
    // Kartan fyller skärmen: fönstret ÄR vyn (webbens canvas-mått). Utzoomat
    // sprids urvalet över den, det populäraste i varje ruta (VADKUL#261).
    const fönster = useWindowDimensions();
    const vy = useMemo(() => ({ width: fönster.width, height: fönster.height }), [fönster.width, fönster.height]);
    // Kantramen räknas genom kartans lutning (VADKUL#416): kurvans värde för
    // zoomen, samma lutning som kartan landar i när den stannat.
    const brickor = useMemo(
        () => medDagensBästa(väljBrickor(platser, urvalsMitt, zoom ?? 11, vy, pitchForZoom(zoom ?? 11)), öppnaPåDagen, perId, nuMs),
        [platser, urvalsMitt, zoom, vy, öppnaPåDagen, perId, nuMs],
    );
    // MOLNHÅLET (VADKUL#233, webbens #195): ett tryck eller långtryck på
    // kartan skingrar molnen där och tänder de tio platserna närmast trycket
    // (VADKUL#315, var fem i #261) - ovanpå urvalet kring mitten, i egna
    // småkällor så brickkällan inte rörs av trycket. Hålet ligger kvar tills
    // nästa tryck och finns på alla zoomar. Radien räknas på zoomen vid
    // trycket, så hålet står still när man sedan zoomar (webbens #309).
    const [tryckPunkt, setTryckPunkt] = useState<(CloudPoint & { zoom: number }) | null>(null);
    // Hålets och den valdas titlar växer också mot mitten (VADKUL#262).
    const hål = useMemo(
        () => medDagensBästa(medSida(
            väljHål(platser, tryckPunkt, tryckPunkt?.zoom ?? zoom ?? 11, new Set(brickor.features.map(f => f.properties.id))),
            urvalsMitt, zoom ?? 11, vy,
        ), öppnaPåDagen, perId, nuMs),
        [platser, tryckPunkt, zoom, brickor, urvalsMitt, vy, öppnaPåDagen, perId, nuMs],
    );
    // EN OCH EN (VADKUL#315, Josef 1/12: "de försvinner en och en snabbt på
    // det förra stället och de 10 närmsta där man är nu. så ploppar de upp 1
    // och en snabbt också"): ett nytt tryck byter förra hålets brickor mot de
    // nya i steg (lib/useHalByte). Brickorna ritas i hålets småkällor
    // (hålPlatser), titlarna och krockytorna ur `hål` - titlarna tonas in när
    // bytet är klart.
    const hålIds = useMemo(() => hål.features.map(f => f.properties.id), [hål]);
    const hålByte = useHålByte(hålIds, tryckPunkt);
    const platsPerId = useMemo(() => levandePerId(platser), [platser]);
    const hålPlatser = useMemo(
        () => hålByte.platser.map(k => (k ? platsPerId.get(k) ?? null : null)),
        [hålByte.platser, platsPerId],
    );
    // Allt som är med i ett pågående byte (förra hålet + det nya), annars
    // hålet: prickfiltret och molnen ändras då bara vid bytets början och slut.
    const hålInblandade = useMemo(
        () => hålByte.inblandade.flatMap(k => platsPerId.get(k) ?? []),
        [hålByte.inblandade, platsPerId],
    );
    const valdBricka = useMemo(
        () => (vald ? medSidaEn(vald.bricka, urvalsMitt, zoom ?? 11, vy) : null),
        [vald, urvalsMitt, zoom, vy],
    );
    // DEN VALDA STOR MED BILD (VADKUL#418, components/ValdBild): eventet bakom
    // den valda brickan - dess omslag fyller droppen ovanpå GL-brickan.
    const valtEvent = useMemo(
        () => (valtId ? kartPeriod.find(e => e.id === valtId) ?? null : null),
        [kartPeriod, valtId],
    );
    // Den kvarhållna faller bort när eventet inte längre finns på kartan
    // (Reacts "justera state när indata ändras", som bläddringen ovan).
    if (kvar && !kartPeriod.some(e => e.id === kvar.id)) setKvar(null);
    // NÄSTA PÅ DEN VALDA MULTIBRICKAN (#446, webbens #431 .pin-next): nästa
    // event i högen. Kortet öppet: valet byts i kortet (kameran står still).
    // Kortet stängt: bara markören byter event.
    const valdHög = useMemo(
        () => (kort ? kort.grupp : kvar ? sammaPlats(kartPeriod, kvar) : []),
        [kort, kvar, kartPeriod],
    );
    const harNästaPåMarkören = valdHög.length > 1 && !!valtId;
    const stegaPåMarkören = () => {
        const nästa = nästaIHögen(valdHög, valtId);
        if (!nästa) return;
        if (kort) väljIGrupp(nästa);
        else setKvar(nästa);
    };
    // BILDBRICKORNA (VADKUL#443, lib/bildBrickor - webbens #383/#389/#393/
    // #404/#411): från stadszoom visar de tända brickor vars event pågår
    // eller börjar inom 2 h eventets bild, och de populära och de bästa i
    // kartans bild (upp till fem, även idag sedan #449). Bilden är en vy
    // ovanpå GL-brickan (components/BildBricka), krockytorna ritas i
    // KartBrickor. Brickkällan rörs inte (#187).
    const bilderPå = bilderVidZoom(zoom);
    // Bildbrickorna finns bara från zoom 13 (BILDBRICKA_MIN_ZOOM), alltså
    // alltid i inzoom-läget: högarna byggs på det och rörs inte av gränsen.
    const högFör = useMemo(() => högPerBricka(överPeriod ?? iPeriod), [överPeriod, iPeriod]);
    const bildbrickorPå = på(felsök, 'bildbrickor');
    const bildPlatser = useMemo(() => {
        if (!bilderPå || !bildbrickorPå) return [];
        const tända = [...brickor.features, ...hål.features].map(f => ({
            id: f.properties.id,
            lngLat: f.geometry.coordinates as [number, number],
            antal: f.properties.antal,
        }));
        // Bildbrickor som täcker varandra slås ihop till en hög (#445,
        // webbens #399): radien är droppens bredd, räknat vid zoomen.
        return väljBildPlatser(tända, högFör, nuMs, öppnaPåDagen, {
            valdId: vald?.basId ?? null,
            mitt: urvalsMitt,
            harVarit: e => isEventPast(e, nuMs),
            zoom,
            radie: BILDHÖG_RADIE,
        });
    }, [bilderPå, bildbrickorPå, brickor, hål, högFör, nuMs, öppnaPåDagen, vald, urvalsMitt, zoom]);
    // EN I TAGET (VADKUL#454, Josef 12/12: "Det laggar när jag zoomar ut och
    // in"): vid stadszoom monterades alla bildbrickor i samma bildruta. Nu
    // står de som står kvar och de nya kommer med BILD_INSLÄPP_MS emellan
    // (lib/useBildInslapp). Lägena och krockytorna räknas på hela mängden.
    const synligaBildPlatser = useBildInslapp(bildPlatser);
    // VAR BILDBRICKORNAS ETIKETTER STÅR (#446, webbens #406, lib/bildEtikettLage):
    // under, över, höger eller vänster - där det får plats bland de andra
    // bildbrickorna, brickorna och den valda, och det förra läget så länge
    // det är fritt. Räknas i skärmpunkter med kartans projektion när kartan
    // stannat (ruta) eller bildbrickorna ändrats.
    const [bildLägen, setBildLägen] = useState<ReadonlyMap<string, EtikettVal>>(INGA_LÄGEN);
    useEffect(() => {
        const karta = mapRef.current;
        if (!karta || bildPlatser.length === 0) return;
        let aktiv = true;
        const bildIds = new Set(bildPlatser.map(p => p.nyckel));
        void (async () => {
            try {
                const punkt = async (ll: LngLat) => {
                    const [x, y] = await karta.project(ll);
                    return { x, y };
                };
                // Etikettens uppskattade mått för högens titlar (VADKUL#454) -
                // krockrutan är texten, inte hela etikettens ruta.
                const platserP = await Promise.all(bildPlatser.map(async p => ({
                    nyckel: p.nyckel,
                    p: await punkt(p.lngLat as LngLat),
                    mått: etikettMått(p.events, nuMs, öppnaPåDagen),
                })));
                const brickP = await Promise.all(brickor.features
                    .filter(f => !bildIds.has(f.properties.id))
                    .map(f => punkt(f.geometry.coordinates as LngLat)));
                const hinder = brickP.map(q => droppRuta(q, KROPP_S * Math.SQRT2, KROPP_PAD));
                if (vald) {
                    const q = await punkt(vald.bricka.geometry.coordinates as LngLat);
                    const låda = valdBildKällor(valtEvent?.img) ? VALD_BILD_LÅDA : KROPP_S * VALD_SKALA * Math.SQRT2;
                    hinder.push(droppRuta(q, låda, VALD_SPETS_LYFT));
                }
                const yta = { x0: 0, y0: insets.top + PASSA_TOPP, x1: fönster.width, y1: fönster.height };
                if (aktiv) {
                    setBildLägen(förra => {
                        const nya = väljEtikettLägen(platserP, hinder, yta, förra);
                        return sammaLägen(förra, nya) ? förra : nya;
                    });
                }
            } catch { /* kartan inte klar - lägena står kvar */ }
        })();
        return () => { aktiv = false; };
    }, [bildPlatser, brickor, vald, valtEvent, ruta, insets.top, fönster.width, fönster.height, nuMs, öppnaPåDagen]);
    const bildHinder = useMemo(() => {
        const ids = new Set(bildPlatser.map(p => p.nyckel));
        return {
            type: 'FeatureCollection' as const,
            features: [...brickor.features, ...hål.features].filter((f, i, alla) =>
                ids.has(f.properties.id) && alla.findIndex(g => g.properties.id === f.properties.id) === i),
        };
    }, [bildPlatser, brickor, hål]);
    // Platserna byggs om varje minut (nuMs) - prickarna bara när något
    // synligt ändrats (lib/kartUrval.prickNyckel).
    // TRE PRICKKÄLLOR (VADKUL#454): de gemensamma platserna på alla zoomar,
    // och de platser kyrkan, PRO och Korpen ändrar i två källor som kartan
    // själv tänder och släcker vid zoom 13 (lagrens maxzoom/minzoom) - inget
    // skickas om till den native kartan när gränsen passeras. Datan går som
    // färdig STRÄNG (som brickorna i KartBrickor): GeoJSONSource gör annars
    // JSON.stringify på hela landets prickar vid varje rendering.
    const prickNyckelGemensam = useMemo(() => prickNyckel(gemensamma), [gemensamma]);
    const prickNyckelUnder = useMemo(() => prickNyckel(underDel), [underDel]);
    const prickNyckelÖver = useMemo(() => prickNyckel(överDel ?? INGA_PLATSER), [överDel]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const prickarGemensam = useMemo(() => JSON.stringify(byggPrickar(gemensamma)), [prickNyckelGemensam]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const prickarUnder = useMemo(() => JSON.stringify(byggPrickar(underDel)), [prickNyckelUnder]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const prickarÖver = useMemo(() => JSON.stringify(byggPrickar(överDel ?? INGA_PLATSER)), [prickNyckelÖver]);
    // Prickarna i det visade läget - trycket prövar dem (träffPåKartan). Byggs
    // som källorna bara när något synligt ändrats.
    const prickNyckelVisad = visarÖver ? prickNyckelÖver : prickNyckelUnder;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const prickar = useMemo(() => byggPrickar(platser), [prickNyckelGemensam, prickNyckelVisad, visarÖver]);
    // Den valda platsen kan ligga utanför urvalet (en prick): pricken göms då
    // under den valda brickan. Bara DET id:t följer valet, så ett byte inom
    // urvalet rör inte prickfiltret.
    const valdUtanför = vald && !brickor.features.some(f => f.properties.id === vald.basId) ? vald.basId : null;
    const brickIds = useMemo(() => {
        const ids = new Set(brickor.features.map(f => f.properties.id));
        for (const f of hålInblandade) ids.add(f.properties.id);
        if (valdUtanför) ids.add(valdUtanför);
        return ids;
    }, [brickor, hålInblandade, valdUtanför]);
    // Molnen tunnas ut över de tända brickorna (lib/moln): på webben ligger
    // brickorna ovanpå molnen, här ligger molnlagret ovanpå kartans brickor.
    const molnFria = useMemo(
        () => [...brickor.features, ...hålInblandade].map(f => ({ lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })),
        [brickor, hålInblandade],
    );
    // Det valda eventet håller molnen undan (webbens setFocus).
    const fokusEvent = kort ? kort.event ?? kort.grupp[0] ?? null : null;
    const fokusLat = fokusEvent?.lat;
    const fokusLng = fokusEvent?.lng;
    const molnFokus = useMemo(
        () => (fokusLat && fokusLng ? { lat: fokusLat, lng: fokusLng } : null),
        [fokusLat, fokusLng],
    );
    // EVENTETS EGEN EMOJI på brickan (lib/emojiBricka, Josef 1/11): bilderna
    // sätts ihop i bakgrunden - den valda först, sedan resten i bild, sist de
    // valda varianterna så ett tryck inte visar kategorins emoji en stund.
    // Tills en bild är klar står kategorins bricka kvar.
    const önskadeBilder = useMemo(
        () => [
            vald?.bricka.properties.emojiBild ?? '',
            // Multibrickornas ramar (lib/brickCykel) efter brickans egen bild.
            ...brickor.features.flatMap(f => [f.properties.emojiBild, ...(f.properties.ramar ?? []).map(r => r.emojiBild)]),
            ...hålInblandade.map(f => f.properties.emojiBild),
        ].filter(Boolean),
        [brickor, hålInblandade, vald],
    );
    const förladdadeBilder = useMemo(
        () => brickor.features.map(f => f.properties.valdEmojiBild).filter(Boolean),
        [brickor],
    );
    const emojiBrickor = useEmojiBrickor(önskadeBilder, förladdadeBilder);
    // Chipen i titlarnas tidsrad (#446): Gratis och bildplatsen som vanliga
    // bilder, tidschipen och klockslagen utklippta ur sina ark (lib/useChipBilder)
    // - båda arken direkt, klockslagen behövs även idag (VADKUL#449).
    const chipBilder = useChipBilder();
    // Felsökningens tal (VADKUL#454, components/MatarRuta): vad kartan håller
    // jämfört med vad den visar. Skrivs bara när mätaren visas.
    useEffect(() => {
        if (!felsök.mätare) return;
        kartTal.set('event', feed.data?.length ?? 0);
        kartTal.set('period', kartPeriod.length);
        kartTal.set('platser', platser.features.length);
        kartTal.set('brickor', brickor.features.length + hål.features.length);
        kartTal.set('bildbrickor', bildPlatser.length);
        kartTal.set('bilder', Object.keys(FASTA_KARTBILDER).length + Object.keys(chipBilder).length
            + emojiBrickor.delar.reduce((n, d) => n + Object.keys(d).length, 0));
    }, [felsök.mätare, feed.data, kartPeriod, platser, brickor, hål, bildPlatser, chipBilder, emojiBrickor.delar]);
    const dolda = useMemo(() => prickFilter([...brickIds]) as unknown as FilterSpecification, [brickIds]);

    // ── Önskningarna (webbens drömska wish-brickor) ───────────────────────
    // Egen liten collection, hämtas per kartbesök och efter egna ändringar
    // (skapa-arket invaliderar nyckeln). Visas halvt genomskinliga.
    const { användare } = useKonto();
    const qc = useQueryClient();
    const önskningar = useQuery({ queryKey: ['onskningar'], queryFn: hämtaÖnskningar, staleTime: 10 * 60_000 });
    const önskeBrickor = useMemo(() => byggÖnskningar(önskningar.data ?? []), [önskningar.data]);

    // EGEN TRÄFF på brickorna (Josef 13/10: "när jag klickar på
    // eventmarkören så markerar den inte den. men om jag klickar lite ner åt
    // vänster då markeras den"): källornas onPress (MapLibres features)
    // missade den synliga brickan, så kartans tryck räknar själv - spetsarna
    // nära trycket projiceras till skärmen och trycket prövas mot brickans
    // synliga kropp (lib/kartTryck, webbens pickHoverKey-princip). Önskningarna
    // ritas ovanpå event-brickorna och prövas först.
    // Tryck på TOM karta STÄNGER kortet helt (Josef 13/10: "när jag klicka
    // på kartan ska eventKORTET försvinna helt. annars döljs ju datumväljaren
    // hela tiden" - ersätter 11/10:s mini-läge som lämnade filterraden kvar).
    // Samma som webbens handleSelectEventFromMap(null). Kortet glider ut som
    // vid neddrag.
    const [stängNonce, setStängNonce] = useState(0);
    const karttryck = (ev: { nativeEvent: { lngLat: LngLat; point: [number, number] } }) => {
        if (banner) stängBanner();
        const [lng, lat] = ev.nativeEvent.lngLat;
        const [tx, ty] = ev.nativeEvent.point;
        // Molnhålet flyttar dit man trycker (webbens onTap) - även när trycket
        // träffar en bricka eller stänger kortet.
        setTryckPunkt({ lng, lat, zoom: zoom ?? 11 });
        molnRef.current?.tryck({ lng, lat });
        // Varje karttryck stänger skyltrutan; träffar trycket en skylt öppnas
        // den igen nedan (webbens handleClick).
        skyltRef.current?.stäng();
        void träffPåKartan({ lng, lat }, tx, ty);
    };
    // LÅNGTRYCK (VADKUL#261, Josef 19/11: "där man klickar/håller. så ska de
    // 5 närmsta synas" - tio sedan VADKUL#315): håller man fingret på kartan flyttar molnhålet dit,
    // precis som ett tryck - men inget väljs och kortet står kvar.
    const kartHåll = (ev: { nativeEvent: { lngLat: LngLat } }) => {
        const [lng, lat] = ev.nativeEvent.lngLat;
        setTryckPunkt({ lng, lat, zoom: zoom ?? 11 });
        molnRef.current?.tryck({ lng, lat });
    };
    // PLATSSKYLT UNDER TRYCKET (VADKUL#225, hit i #234): visa vad den är.
    // Kartan frågas bara om skyltlagren, och svaret används aldrig rakt av:
    // varje träff räknas om från sin egen koordinat och måste ligga under
    // trycket (kontraktets pickPoiSignHit) - samma läxa som brickorna.
    const skyltarIStilen = harSkyltar(mapStyle);
    const visaTräffadSkylt = async (tx: number, ty: number) => {
        const karta = mapRef.current;
        if (!karta || !skyltarIStilen) return;
        // Under lagrens startzoom finns inga skyltar att träffa (lite marginal:
        // zoomen här är den senast rapporterade). Loggskyltarna tänds tidigare
        // än platsskyltarna och har därför en egen gräns.
        // Loggskyltarna först (VADKUL#333): de står ovanpå platsskyltarna.
        if (loggskyltar.length && (zoom ?? 0) >= LOGGSKYLT_TRYCK_MIN_ZOOM - 0.5) {
            try {
                const träffar = await karta.queryRenderedFeatures(loggskyltFrågeruta(tx, ty), { layers: [...LOGGSKYLT_LAYER_IDS] });
                const skyltar = loggskyltTräffar(träffar, loggskyltar);
                if (skyltar.length) {
                    const fötter = await Promise.all(skyltar.map(async l => {
                        const [x, y] = await karta.project([l.lng, l.lat]);
                        return { x, y };
                    }));
                    const i = pickPoiSignHit(fötter, { x: tx, y: ty }, LOGGSKYLT_HIT);
                    if (i !== null) {
                        skyltRef.current?.visa({ loggskylt: skyltar[i], lngLat: [skyltar[i].lng, skyltar[i].lat] }, fötter[i]);
                        return;
                    }
                }
            } catch {
                // Kartan kunde inte svara - prova platsskyltarna.
            }
        }
        if ((zoom ?? 0) < SKYLT_MIN_ZOOM - 0.5) return;
        try {
            const träffar = await karta.queryRenderedFeatures(skyltFrågeruta(tx, ty), { layers: [...POI_SIGN_LAYER_IDS] });
            const kandidater = skyltKandidater(träffar);
            if (kandidater.length === 0) return;
            const fötter = await Promise.all(kandidater.map(async k => {
                const [x, y] = await karta.project(k.lngLat);
                return { x, y };
            }));
            const i = pickPoiSignHit(fötter, { x: tx, y: ty });
            if (i !== null) skyltRef.current?.visa(kandidater[i], fötter[i]);
        } catch {
            // Kartan kunde inte svara - då visas ingen ruta.
        }
    };
    const träffPåKartan = async (tryck: { lng: number; lat: number }, tx: number, ty: number) => {
        const karta = mapRef.current;
        const z = zoom ?? 11;
        const kandidater = async (
            fs: readonly GeoJSON.Feature<GeoJSON.Point, { id: string; sort?: number; antal?: number; skala?: number }>[],
            förfilter = FÖRFILTER_PT,
        ): Promise<Kandidat[]> => {
            if (!karta) return [];
            const nära = fs.filter(f => {
                const [flng, flat] = f.geometry.coordinates;
                return avståndPt({ lng: flng, lat: flat }, tryck, z) <= förfilter;
            });
            const projicerade = await Promise.all(nära.map(async f => {
                try {
                    const [x, y] = await karta.project(f.geometry.coordinates as LngLat);
                    const k: Kandidat = { id: f.properties.id, sort: f.properties.sort ?? 0, grupp: (f.properties.antal ?? 1) > 1, x, y };
                    if (f.properties.skala) k.skala = f.properties.skala;
                    return k;
                } catch {
                    return null;
                }
            }));
            return projicerade.filter((k): k is Kandidat => k !== null);
        };
        const önskan = träffadBricka(await kandidater(önskeBrickor.features), tx, ty);
        if (önskan) {
            trycktÖnskan(önskan);
            return;
        }
        // Prickarna efter brickorna (en bricka ovanpå en prick vinner). Ett
        // tryck på en prick öppnar platsen - den blir vald och därmed bricka.
        // Förfiltret med marginal för lutad karta, som brickornas.
        // Den valda brickan (sort 4) ritas överst och vinner trycket. Den är
        // dubbelt så stor (VALD_SKALA, VADKUL#340): tryckytan och förfiltret
        // skalas med den.
        const tända = [...brickor.features, ...hålPlatser.flatMap(f => f ?? [])];
        const valdStor = vald ? { ...vald.bricka, properties: { ...vald.bricka.properties, skala: VALD_SKALA } } : null;
        // TRYCK PÅ TITELN (VADKUL#417, webbens #401, Josef: "om man klickar
        // på den texten. alltså inte dra. då ska man ju öppna det eventet som
        // den tillhör"): ingen bricka under trycket -> pröva de tända
        // brickornas titlar (lib/etikettLagen.träffadEtikett, samma datadrivna
        // princip). Före prickarna: texten ligger ovanpå. Den valdas titel
        // räknas inte (den är redan öppen).
        const träffadTitel = async (): Promise<string | null> => {
            const levande = tända.filter(f => !f.properties.past && f.properties.titel);
            // Ett vanligt objekt: kartkomponenten heter Map här och skuggar den globala.
            const per = Object.fromEntries(levande.map(f => [f.properties.id, f.properties] as const));
            const nära = await kandidater(levande, TITEL_FÖRFILTER_PT);
            return träffadEtikett(nära.map(k => ({
                id: k.id, dx: tx - k.x, dy: ty - k.y,
                titel: per[k.id]?.titel ?? '', side: Number(per[k.id]?.side) || 0,
            })), etikettTextPt(z));
        };
        const id = träffadBricka(await kandidater(valdStor ? [...tända, valdStor] : tända, FÖRFILTER_PT * (valdStor ? VALD_SKALA : 1)), tx, ty)
            ?? await träffadTitel()
            ?? träffadPrick(await kandidater(prickar.features.filter(f => !brickIds.has(f.properties.id)), PRICK_RADIE * 2), tx, ty);
        if (id) {
            trycktBricka(id);
            return;
        }
        // Resten av tomt-tryckets beteende (stäng kortet) gäller som vanligt
        // även när trycket tog en skylt, som på webben. Det valda eventet står
        // kvar som den valda markören (#446/#431); står den redan kvar tar
        // trycket bort den.
        if (kort?.event) setKvar(kort.event);
        else if (kvar) setKvar(null);
        setStängNonce(n => n + 1);
        void visaTräffadSkylt(tx, ty);
    };
    const trycktÖnskan = (id: string) => {
        const w = (önskningar.data ?? []).find(x => x.id === id);
        if (!w) return;
        const tOm = new Date(w.expiresAt).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
        const knappar = [
            {
                text: 'Arrangera det här',
                onPress: () => router.push({
                    pathname: '/skapa',
                    params: {
                        lat: String(w.lat), lng: String(w.lng), zoom: String(zoom ?? 13),
                        titel: w.title, kategori: w.category, onskanId: w.id,
                    },
                }),
            },
            ...(användare && w.uid === användare.uid
                ? [{
                    text: 'Ta bort min önskan',
                    style: 'destructive' as const,
                    onPress: async () => {
                        try {
                            await taBortÖnskan(w.id);
                            await qc.invalidateQueries({ queryKey: ['onskningar'] });
                        } catch {
                            Alert.alert('Kunde inte ta bort önskan', 'Försök igen om en stund.');
                        }
                    },
                }]
                : []),
            { text: 'Stäng', style: 'cancel' as const },
        ];
        Alert.alert(w.title, `Önskat av ${w.hostName} · ligger på kartan t.o.m. ${tOm}.`, knappar);
    };

    // ── Prompten ovanför väljaren ─────────────────────────────────────────
    const iPeriodIRutan = längd === 1 ? räkna(offset, 1) : räkna(offset, 7);
    const filterNamn = filter.källa
        ? KÄLLOR.find(k => k.key === filter.källa)?.label ?? null
        : filter.kategorier.size > 0
            ? [...filter.kategorier].map(k => kategoriFor(k).label).join(' eller ')
            : filter.populärt ? 'Populära' : null;
    const prompt = !kort && !sökAktiv && feed.data
        ? kartPrompt({
            antal: ruta ? iPeriodIRutan.length : null,
            levande: iPeriodIRutan.filter(e => !isEventPast(e, nuMs)).length,
            filterNamn,
            längd,
            offset,
            periodText: periodLabel(offset, längd).toLowerCase(),
            zoom,
        })
        : null;
    const promptÅtgärd = (å: PromptÅtgärd) => {
        if (å === 'visaAlla') filter.rensa();
        else if (å === 'vecka') setLängd(7);
        else setOffset(1);
    };

    // ── Bannrarna (Veckans populära / Zooma in) - samma slot, efter prompten.
    // Stängs per STAD med ✕ eller ett tryck på kartan.
    const [stängdaBanners, setStängdaBanners] = useState<ReadonlySet<string>>(new Set());
    // N = veckoradens tal EFTER trycket (🔥 släpper även igenom användarskapade
    // och veckans passerade); grinden räknar bara kommande populära.
    const veckaMedPopulärt = useMemo(
        () => iRutan.filter(e => eventIPeriod(e.time, offset, 7, idag) && matcharFilter(e, { ...filter, populärt: true })),
        [iRutan, offset, filter, idag],
    );
    const banner = !kort && !prompt && !sökAktiv && feed.data
        ? kartBanner({
            populäraKommande: veckaMedPopulärt.filter(e => e.pop === true && !isEventPast(e, nuMs)).length,
            populäraIVeckan: veckaMedPopulärt.length,
            populärtPå: filter.populärt,
            annatFilter: filter.källa !== null,
            zoom,
            stängd: stängdaBanners.has(city.slug),
        })
        : null;
    const stängBanner = () => setStängdaBanners(s => new Set(s).add(city.slug));

    // PLATTANS ORT FÖLJER KARTAN (Josef 13/10: "när jag tar mig över kartan
    // så står det fortfarande kvar växjö även om jag är över göteborg") -
    // webbens liveCityName: närmaste ort till kartans mitt, "Sverige"
    // utzoomat (lib/kartOrt). Innan kartan rapporterat sin vy står
    // startstaden. Trycket går till stadssidan för den visade orten
    // (närmaste stad i kontraktets lista), i Sverige-läget till startstadens.
    const kartMitt = ruta ? rutansMitt(ruta) : null;
    const kartOrt = kartMitt && zoom !== null ? kartansOrt(kartMitt, zoom) : null;
    const kartKlar = kartMitt !== null && zoom !== null;
    const plattNamn = hoppMål?.name ?? (kartKlar ? kartOrt?.name ?? 'Sverige' : plats.name);
    const plattStad = !hoppMål && kartOrt && kartMitt ? nearestCity(kartMitt.lat, kartMitt.lng).slug : city.slug;

    // TILLBAKA TILL DÄR DU ÄR (josefanderberg/VADKUL#380, Josef 8/12: "om
    // webbläsaren eller appen vet var jag är ... då ska det ju komma upp en
    // sådan tillbakaknapp uppe vid ortsnamnet"): knappen till vänster om
    // plattan när positionen är känd och man vandrat bort från den - utanför
    // rutan, eller utzoomat till "Sverige" (lib/tillbakaTillMig, port av
    // webbens utils/backToMe). Ett öppet kort täcker kartans nedre del, samma
    // mått som Nästa. Den frågar aldrig efter platsen själv.
    const tillbakaSynlig = visaTillbaka({
        pos: minPos,
        ruta,
        zoom,
        bortUnderZoom: ORT_MIN_ZOOM,
        hoppar: hoppMål !== null,
        täckt: kort ? KORT_TÄCKER : 0,
    });
    // Sidokolumnerna reserverar plats för knappen: profilen 46 + luft 6 +
    // knappen 40 + 6 till plattan - mittkolumnens 8 = 90. Båda sidorna får
    // samma bredd, så plattan står kvar i mitten (VADKUL#344).
    const kromSida = Math.max(sidBredd, tillbakaSynlig ? 90 : 0);
    // Trycket flyger hem som ett stadsbyte (stadsbyteseffekten ovan): plattan
    // visar målets ort under flygningen och ett öppet kort stängs - man har
    // valt att åka därifrån, som på webben.
    const tillbakaTillMig = () => {
        if (!minPos) return;
        stängKort();
        setHoppMål(nearestCityPoint(minPos.lat, minPos.lng));
        cameraRef.current?.flyTo({ center: [minPos.lng, minPos.lat], ...kameraMål(tillbakaZoom(zoom, 11)), duration: 1500 });
    };
    // VÄDRET I PLATTAN (VADKUL#237, webbens #202): SMHI:s prognos för ORTEN i
    // plattan (samma ort som namnet - aldrig användarens position), i
    // dagchipet på samma rad som dagen: "IDAG ⛅ 3°" (VADKUL#344). Bara när
    // plattan visar en ort och en enskild dag - inte "Sverige" eller veckan.
    // Medan en ny ort laddas står förra ortens väder kvar nedtonat (#221,
    // components/PlattVader).
    const plattDag = periodLabel(offset, längd);
    const plattVäder = useStadsVader(
        plattansVäderOrt({ hopp: hoppMål, kartKlar, kartOrt, start: plats }),
        offset,
        längd === 1,
        nuMs,
    );
    // VÄDRET ÖVER KARTAN (VADKUL#308, som webben): dygnssvepet vid dagbyte
    // (molnen, nederbörden och solen följer timme för timme) och sedan
    // dagchipets eget väder. Plattans väder sveper INTE med (VADKUL#344, Josef
    // 3/12: "tempen och den väderikonen kan ju bara direkt hoppa till dagen
    // efter, så rör det sig inte så mycket där uppe") - det hoppar direkt.
    // Molnen blir tunnare i klart väder och tätare i mulet
    // (cloudThicknessForSymbol), snö och regn faller över kartan
    // (components/KartVader), och utzoomat följer varje moln SMHI:s molnighet
    // för sin trakt (lib/useMolnighet, webbens #314).
    const svep = useVaderSvep(plattVäder, offset);
    // Utan väder eller moln (kartvalet, VADKUL#459) hämtas ingen molnighet.
    const molnighet = useMolnighet(zoom, kartVal.vader && kartVal.moln && längd === 1 && offset >= 0 ? offset : null, nuMs);
    // "1v+" vid dagen i plattan också (VADKUL#342, webbens #311: "så ser man
    // det även när eventkortet täcker datumväljaren där nere"). Bara när
    // plattan visar EN dag, inte veckan.
    const plattVeckor = längd === 1 && veckorFramEtikett(offset) !== null;
    const bannerTryck = (b: KartBanner) => {
        if (b.typ === 'populärVecka') {
            setLängd(7);
            if (!filter.populärt) filter.växlaPopulärt();
            return;
        }
        const kommande = iPeriod.filter(e => !isEventPast(e, nuMs));
        const mitt = zoomInMitt(kommande.length > 0 ? kommande : iPeriod, plats);
        cameraRef.current?.flyTo({ center: [mitt.lng, mitt.lat], ...kameraMål(ZOOM_IN_MÅL), duration: 1200 });
    };

    // LISTANS BOTTEN ZOOMAR UT (webbens ägarbeslut 8/10, lib/listZoom):
    // kortets lista har nått botten - zooma ut kring SAMMA mitt (ingen
    // panorering, kart-ui 2/9) minst ett steg och så långt att närmaste
    // event utanför rutan syns (samma filter + tidsfönster som listan,
    // Populärt smalnar). Kortet fryser det den redan visat och lägger de
    // nya under en avdelare. Dagen byts inte.
    const zoomaUtFrånListan = (populärt: boolean) => {
        if (!ruta || zoom === null) return;
        const mitt = rutansMitt(ruta);
        const nu = new Date();
        const mål = närmastUtanför(filtrerade, ruta, mitt, e =>
            !isEventPast(e, nuMs) && dagOffset(e.time, nu) >= offset && (!populärt || e.pop === true));
        const ny = utzoomning(ruta, zoom, mål ? { lat: mål.lat, lng: mål.lng } : null);
        if (ny === null) return;
        cameraRef.current?.easeTo({ center: [mitt.lng, mitt.lat], ...kameraMål(ny), duration: 900 });
    };

    // Skapa event-arket (native sedan 11/10 - förr öppnades webben). Formuläret
    // öppnas på KARTANS MITT, precis som webbens placerings-varv landar där.
    const skapa = () => {
        const mitt = ruta
            ? { lat: (ruta[1] + ruta[3]) / 2, lng: (ruta[0] + ruta[2]) / 2 }
            : { lat: plats.lat, lng: plats.lng };
        router.push({
            pathname: '/skapa',
            params: { lat: String(mitt.lat), lng: String(mitt.lng), zoom: String(zoom ?? 13) },
        });
    };

    const kartanStannat = (vy: ViewStateChangeEvent) => {
        dubbeltryckRef.current = dubbeltryckKlart(dubbeltryckRef.current);
        dubbeltryckHoppRef.current = null;
        setRuta(vy.bounds);
        setZoom(vy.zoom);
        setKameraMitt({ lng: vy.center[0], lat: vy.center[1] });
        setHoppMål(null);
        molnRef.current?.stannat(vy);
        mätMolnMitt(vy.center);
        skyltRef.current?.följ();
        if (!på(läsFelsökning(), 'lutning')) return;
        // Kartan stannade med en annan lutning än kurvans (en glidning efter
        // nypet, eller ett hopp som inte bar lutningen): jämna ut det sista.
        // Högst en rättning per stopp, så kameran aldrig jagar sig själv.
        if (rättarRef.current) {
            rättarRef.current = false;
            return;
        }
        if (lutningsSteg(vy.zoom, vy.pitch) === null) return;
        rättarRef.current = true;
        void cameraRef.current?.setStop({
            ...stoppMedLutning(vy.zoom, vy.pitch, Platform.OS),
            duration: LUTNING_UTJÄMNING_MS,
            easing: 'ease',
        });
    };

    return (
        <View
            style={styles.root}
            onTouchStart={ev => {
                const t = ev.nativeEvent;
                const före = dubbeltryckRef.current;
                const nu = tryckStart(före, { t: Date.now(), x: t.pageX, y: t.pageY, antal: t.touches?.length ?? 1 });
                dubbeltryckRef.current = nu;
                if (nu.upptäckt === före.upptäckt) return;
                // Nytt dubbeltryck: minns kameran nu och räkna om punkten
                // under fingret (locationX/Y är i kartvyns egna mått).
                dubbeltryckHoppRef.current = null;
                const { upptäckt } = nu;
                const zoom = zoomRef.current;
                const mitt = mittRef.current;
                mapRef.current?.unproject([t.locationX, t.locationY])
                    .then(tryck => {
                        if (dubbeltryckRef.current.upptäckt !== upptäckt) return;
                        dubbeltryckHoppRef.current = { upptäckt, zoom, mitt, tryck };
                    })
                    .catch(() => { /* kartan inte klar - reserven lutar i stoppet */ });
            }}
            onTouchEnd={ev => {
                const t = ev.nativeEvent;
                dubbeltryckRef.current = tryckSlut(dubbeltryckRef.current, { t: Date.now(), x: t.pageX, y: t.pageY });
            }}
        >
            {klar ? (
                <Map
                    ref={mapRef}
                    style={styles.map}
                    mapStyle={kartStil as StyleSpecification | string}
                    onDidFinishLoadingMap={läsRuta}
                    touchPitch={false}
                    onRegionIsChanging={ev => {
                        const vy = ev.nativeEvent;
                        noteraRörelse(Date.now());
                        molnRef.current?.rörelse(vy);
                        skyltRef.current?.följ();
                        pitchRef.current = vy.pitch;
                        zoomRef.current = vy.zoom;
                        mittRef.current = vy.center;
                        if (stoppTimerRef.current) {
                            clearTimeout(stoppTimerRef.current);
                            stoppTimerRef.current = null;
                        }
                        // Medan fingrarna nyper följer lutningen zoomen i
                        // varje händelse. Egna flygningar bär lutningen själva.
                        if (!vy.userInteraction) return;
                        if (!på(läsFelsökning(), 'lutning')) return;
                        // Dubbeltrycket (VADKUL#338): steget hade avbrutit
                        // kartmotorns zoomanimation. Är det ett släppt tryck
                        // byts animationen ut mot ett eget hopp som bär zoom
                        // OCH lutning, så de tonas tillsammans som på webben;
                        // annars får den löpa klart och kartanStannat lutar.
                        const dubbel = dubbeltryckRef.current;
                        if (dubbeltryckPågår(dubbel, Date.now())) {
                            const hopp = dubbeltryckHoppRef.current;
                            if (hopp && hopp.upptäckt === dubbel.upptäckt && dubbeltryckSläppt(dubbel)) {
                                dubbeltryckHoppRef.current = null;
                                const mål = dubbeltryckHopp(hopp.zoom, hopp.mitt, hopp.tryck);
                                if (lutningsSteg(mål.zoom, vy.pitch) !== null) {
                                    void cameraRef.current?.easeTo({ center: mål.center, ...kameraMål(mål.zoom), duration: DUBBELTRYCK_HOPP_MS });
                                }
                            }
                            return;
                        }
                        const steg = lutningsSteg(vy.zoom, vy.pitch);
                        if (steg === null) return;
                        lutadeRef.current = Date.now();
                        void cameraRef.current?.setStop({ pitch: steg, duration: 0 });
                    }}
                    onRegionDidChange={ev => {
                        const vy = ev.nativeEvent;
                        pitchRef.current = vy.pitch;
                        zoomRef.current = vy.zoom;
                        mittRef.current = vy.center;
                        if (stoppTimerRef.current) clearTimeout(stoppTimerRef.current);
                        stoppTimerRef.current = null;
                        // Mitt i ett nyp kommer "stannat" från lutningsstegen
                        // själva: vänta tills nypet är över.
                        if (Date.now() - lutadeRef.current < LUTNING_GEST_MS) {
                            stoppTimerRef.current = setTimeout(() => {
                                stoppTimerRef.current = null;
                                kartanStannat(vy);
                            }, LUTNING_GEST_MS);
                            return;
                        }
                        kartanStannat(vy);
                    }}
                    onPress={karttryck}
                    onLongPress={kartHåll}
                >
                    <Camera ref={cameraRef} initialViewState={{ center: [plats.lng, plats.lat], zoom: 11 }} />
                    {/* Bildregistret i delar (VADKUL#454, lib/bildDelar): ett
                        ändrat register skickas om helt till kartan, så det
                        fasta, chipen och brickbilderna har var sitt - en ny
                        brickbild skickar bara om sin egen del. */}
                    <Images images={FASTA_KARTBILDER} />
                    <Images images={chipBilder} />
                    {/* Loggskyltarnas färdiga bilder från vadkul.se (VADKUL#333) - eget register. */}
                    <Images images={loggBilder} />
                    {emojiBrickor.delar.map((del, i) => <Images key={i} images={del} />)}
                    {/* PRICKARNA (Josef 19/10, lib/kartUrval): allt utanför
                        urvalet kring mitten - webbens nål-prickar i
                        kategorins färg med vit ring, passerade dämpade till
                        hälften. Monteras FÖRE brickornas källa så lagret
                        ligger under brickor och etiketter. */}
                    <GeoJSONSource id="prickar" data={prickarGemensam}>
                        <Layer type="circle" id="event-prickar" filter={dolda} style={PRICK_STIL} />
                    </GeoJSONSource>
                    {/* Platserna kyrkan, PRO och Korpen ändrar (VADKUL#454):
                        utan dem under zoom 13, med dem från 13. Alltid
                        monterade - tomma utan sådana platser - så lagren
                        ligger kvar under brickorna. */}
                    <GeoJSONSource id="prickar-under" data={prickarUnder}>
                        <Layer type="circle" id="event-prickar-under" maxzoom={OPT_IN_KARTA_MIN_ZOOM} filter={dolda} style={PRICK_STIL} />
                    </GeoJSONSource>
                    <GeoJSONSource id="prickar-over" data={prickarÖver}>
                        <Layer type="circle" id="event-prickar-over" minzoom={OPT_IN_KARTA_MIN_ZOOM} filter={dolda} style={PRICK_STIL} />
                    </GeoJSONSource>
                    {/* Event-brickorna med etiketter och "+N" - egen komponent
                        som tickar: multibrickorna växlar bild och
                        överlappande brickor turas om att ligga överst
                        (lib/brickCykel, Josef 5/11). */}
                    <KartBrickor brickor={brickor} hål={hål} hålPlatser={hålPlatser} hålTitlar={!hålByte.byter} vald={valdBricka} bild={bildHinder} bildLägen={bildLägen} zoom={zoom ?? 11} klara={emojiBrickor.klara} växling={på(felsök, 'brickvaxling')} titelRad={!på(felsök, 'chip') ? 'utan' : på(felsök, 'chipbilder') ? 'bilder' : 'text'} />
                    {/* Bildbrickorna (VADKUL#443) under den valda droppen. */}
                    {synligaBildPlatser.map(p => (
                        <BildBricka
                            key={p.nyckel}
                            nyckel={p.nyckel}
                            lngLat={p.lngLat as LngLat}
                            events={p.events}
                            antal={p.antal}
                            nuMs={nuMs}
                            öppna={öppnaPåDagen}
                            läge={bildLägen.get(p.nyckel) ?? 'under'}
                            onPress={e => trycktBricka(e.id)}
                        />
                    ))}
                    {vald && valtEvent ? (
                        <ValdBild
                            lngLat={vald.bricka.geometry.coordinates as LngLat}
                            img={valtEvent.img}
                            category={String(valtEvent.category)}
                            emoji={valtEvent.emoji}
                            kvar={vald.bricka.properties.antal > 1 ? kvarAttBläddra(vald.bricka.properties.antal, bläddring.ordning, valtEvent.id) : 0}
                            onPress={() => trycktBricka(valtEvent.id)}
                        />
                    ) : null}
                    {vald && harNästaPåMarkören ? (
                        <ValdNästa
                            lngLat={vald.bricka.geometry.coordinates as LngLat}
                            kropp={valdBildKällor(valtEvent?.img) ? VALD_BILD_S : KROPP_S * VALD_SKALA}
                            spetsLyft={VALD_SPETS_LYFT}
                            onPress={stegaPåMarkören}
                        />
                    ) : null}
                    {/* Önskningarna som eget drömskt lager (webbens wish-
                        brickor): kategoribrickan halvt genomskinlig med
                        "Önskas · {titel}" under. Egen källa - aldrig i
                        event-strömmen eller Nästa-poolen. */}
                    {önskeBrickor.features.length > 0 ? (
                        <GeoJSONSource id="onskningar" data={önskeBrickor}>
                            <Layer
                                type="symbol"
                                id="onske-etikett"
                                style={{
                                    ...ETIKETT_STIL,
                                    textField: ['get', 'etikett'] as unknown as Expression,
                                    textOpacity: 0.85,
                                }}
                            />
                            <Layer
                                type="symbol"
                                id="onske-brickor"
                                style={{
                                    iconImage: ['get', 'ikon'] as unknown as Expression,
                                    iconSize: BRICKA_ICON_SIZE,
                                    iconAnchor: 'bottom',
                                    iconOpacity: 0.55,
                                    iconAllowOverlap: true,
                                    iconIgnorePlacement: true,
                                }}
                            />
                        </GeoJSONSource>
                    ) : null}
                </Map>
            ) : (
                <View style={styles.bootstrap} />
            )}

            {/* MOLNEN (VADKUL#233): webbens molnlager, ovanpå kartan och under
                allt krom. Tar aldrig emot tryck. */}
            {/* Molnen går att slå av i profilen (VADKUL#459); vädret
                avslaget = vanlig tjocklek. */}
            {klar && kartValLaddad && kartVal.moln && på(felsök, 'moln') ? (
                <KartMoln
                    ref={molnRef}
                    // Utan inzoom-källorna (VADKUL#454): molnen är borta från
                    // zoom 12 och källorna tänds först på 13, så det syns
                    // ingen skillnad - men molnvärlden byggs inte om när
                    // gränsen passeras.
                    punkter={iPeriod}
                    fokus={molnFokus}
                    fria={molnFria}
                    tjocklek={kartVal.vader ? cloudThicknessForSymbol(svep.symbol) : 1}
                    täcke={molnighet}
                />
            ) : null}

            {/* VÄDRET (VADKUL#308): snö, regn och solglöd över kartan när
                dagchipets väder säger det. Ovanpå molnen, under allt krom.
                Tar aldrig emot tryck. */}
            {/* Vädret går att slå av i profilen (VADKUL#459). */}
            {klar && kartValLaddad && kartVal.vader && på(felsök, 'vader') ? <KartVader symbol={svep.symbol} timeMs={svep.timeMs} /> : null}

            {/* SKYLTRUTAN (VADKUL#234): vad en tryckt platsskylt är. Ovanpå
                kartan och molnen, under allt krom. Tar aldrig emot tryck. */}
            {klar ? <SkyltRuta ref={skyltRef} kartaRef={mapRef} /> : null}

            {/* Felsökningens mätare (VADKUL#454, dold - lib/felsokning). */}
            {felsök.mätare ? <MatarRuta topp={insets.top + 120} /> : null}

            {/* Toppkromet (ägarbeslut 7/10 kväll): profil till vänster,
                dagplattan i mitten, SÖKPILLEN till höger (VADKUL#312, var en
                rund filterknapp t.o.m. 1/12). Sökknappen och skapa-knappen som
                stod här är flyttade - + bor vid dagväljaren och pillen äger
                hörnet.

                PLATTAN STÅR ALLTID MITT PÅ SKÄRMEN (VADKUL#344, Josef 3/12:
                "nu när det står sök jämte den filter ikonen. Då är inte
                stadsknappen där uppe i mitten av kartan centrerad i mitten
                längre"; webbens grid har samma golv på båda sidor): båda
                sidokolumnerna är exakt `sidBredd` breda, den bredaste av
                profilknappen och sökpillen, och mitten tar resten. Förut hade
                varje sida sitt eget golv, och den breda pillen knuffade
                plattan åt vänster. Räcker luften inte kapas stadsnamnet (och
                i sista hand dagen) med … i stället.

                Plattan är EN KAPSEL: staden stort överst och dagen i ett
                ljusare chip längst ner, med rundade hörn bara nedtill (raka
                mot staden). Fasta fillets och den mätande varianten är
                PRÖVADE OCH RIVNA på webben - bygg inte om dem. */}
            <View style={styles.topKrom} pointerEvents="box-none">
                <View style={[styles.vänsterKolumn, { width: kromSida }]}>
                    <Pressable style={styles.rundKnapp} onPress={() => router.push('/profil')} accessibilityLabel="Profil">
                        <Ikon namn="profil" storlek={20} färg="#0f172a" />
                    </Pressable>
                </View>
                <View style={styles.mittKolumn} pointerEvents="box-none">
                    {/* Plattan i en hållare så tillbakaknappen (VADKUL#380) kan
                        stå direkt till vänster om den utan att flytta den från
                        mitten. */}
                    <View style={styles.plattHållare} pointerEvents="box-none">
                    {tillbakaSynlig ? (
                        <Pressable
                            style={styles.tillbakaKnapp}
                            onPress={tillbakaTillMig}
                            accessibilityRole="button"
                            accessibilityLabel="Tillbaka till där du är"
                            hitSlop={4}
                        >
                            <Ikon namn="minPlats" storlek={18} färg="#1d9bf0" />
                        </Pressable>
                    ) : null}
                    <Pressable
                        style={styles.periodPlatta}
                        onPress={() => router.push(`/stad/${plattStad}`)}
                        accessibilityLabel={plattansLästext(plattNamn, plattDag, plattVäder)}
                    >
                        <View style={styles.stadRad}>
                            <Text style={styles.stadText} numberOfLines={1}>{plattNamn}</Text>
                        </View>
                        {/* DAGEN OCH VÄDRET PÅ EN RAD (VADKUL#344, Josef 3/12:
                            "dag och tempratur är på samma rad igen. så tempratur
                            behöver inte vara så stor"; som webben): dagen,
                            "1v+" upphöjt efter den (#342) och vädret, som
                            behåller sin plats medan en ny ort laddas (#221,
                            components/PlattVader). Blir raden för lång kapas
                            dagen, aldrig märket eller vädret. */}
                        <View style={styles.dagChip}>
                            <Text style={[styles.dagText, styles.dagNamn]} numberOfLines={1}>{plattDag.toUpperCase()}</Text>
                            {plattVeckor ? <VeckoMarke dagOffset={offset} aktiv={false} iRaden /> : null}
                            {plattVäder ? <PlattVader väder={plattVäder} stil={styles.vaderText} /> : null}
                        </View>
                    </Pressable>
                    </View>
                    <FilterBricka />
                    {feed.isLoading ? (
                        <View style={styles.laddPill}>
                            <ActivityIndicator size="small" color="#ffffff" />
                            <Text style={styles.laddText}>Hämtar event …</Text>
                        </View>
                    ) : feed.isError && !feed.data ? (
                        // Bara när flödet saknas helt (PR #1, 31/10): en
                        // misslyckad bakgrundshämtning medan eventen syns
                        // är ingen nyhet - det sparade flödet står kvar.
                        <Pressable style={styles.laddPill} onPress={() => feed.refetch()}>
                            <Text style={styles.laddText}>Kunde inte hämta event - tryck för att försöka igen</Text>
                        </Pressable>
                    ) : null}
                </View>
                <View style={[styles.högerKolumn, { width: kromSida }]} pointerEvents="box-none">
                    {/* Sökpillen ("Sök" + filtersymbolen) öppnar sökskärmen -
                        appens motsvarighet till webbens sökark (sökfält +
                        kategorichips, eventlistan framme direkt, VADKUL#307).
                        Blå prick när kartfiltret är på. ?dag= = kartans dag,
                        där filterlistan börjar; ?ruta= = kartans ruta, som
                        listan håller sig till (VADKUL#447). */}
                    <SokPill
                        filterPå={filter.aktivt}
                        höjd={KNAPP}
                        onPress={() => { setKvar(null); router.push({ pathname: '/sok', params: { dag: String(offset), ...(ruta ? { ruta: rutaTillParam(ruta) } : {}) } }); }}
                        onBredd={setPillBredd}
                    />
                </View>
            </View>

            {/* Prompten är EN RAD med knappen bredvid (VADKUL#252, som webbens
                tom-prompt och Allt har varit-prompten). */}
            {prompt ? (
                <View style={styles.promptYta} pointerEvents="box-none">
                    <View style={styles.prompt}>
                        <Text style={styles.promptText} numberOfLines={1}>{prompt.text}</Text>
                        {prompt.knapp ? (
                            <Pressable style={styles.promptKnapp} onPress={() => promptÅtgärd(prompt.knapp!.åtgärd)}>
                                <Text style={styles.promptKnappText}>{prompt.knapp.text}</Text>
                            </Pressable>
                        ) : null}
                    </View>
                </View>
            ) : banner ? (
                <View style={styles.promptYta} pointerEvents="box-none">
                    <View style={styles.banner}>
                        {/* Symbolen före texten i stället för 🔥/🔍 (VADKUL#439). */}
                        <Pressable style={styles.bannerTryck} onPress={() => bannerTryck(banner)}>
                            <Ikon
                                namn={banner.typ === 'populärVecka' ? 'eld' : 'sok'}
                                storlek={14}
                                färg={banner.typ === 'populärVecka' ? ELD : '#006AA7'}
                            />
                            <Text
                                style={[styles.bannerText, banner.typ === 'populärVecka' ? styles.bannerEld : styles.bannerBlå]}
                                numberOfLines={1}
                            >
                                {banner.typ === 'populärVecka'
                                    ? `Visa alla ${banner.antal} populära event i veckan →`
                                    : `Zooma in över ${kartOrt?.name ?? plats.name} →`}
                            </Text>
                        </Pressable>
                        <Pressable style={styles.bannerStäng} onPress={stängBanner} hitSlop={8} accessibilityLabel="Stäng">
                            <Text style={styles.bannerStängText}>✕</Text>
                        </Pressable>
                    </View>
                </View>
            ) : null}

            <DagValjare
                offset={offset}
                längd={längd}
                antalDag={antalDag}
                antalVecka={antalVecka}
                hemmadag={hemmadag}
                onOffset={setOffset}
                onLängd={setLängd}
                onSkapa={skapa}
                maxOffset={maxOffset}
            />

            {kort ? (
                <EventKort
                    event={kort.event}
                    grupp={kort.grupp}
                    onVäljIGrupp={väljIGrupp}
                    onTillbakaTillLista={kort.frånLista && kort.grupp.length > 1
                        ? () => setKort({ event: null, grupp: kort.grupp, frånLista: false, retur: kort.retur ?? null })
                        : kort.retur && kort.event?.id === kort.retur.eventId
                            ? () => router.push(kort.retur!.href)
                            : null}
                    tillbakaEtikett={kort.frånLista && kort.grupp.length > 1 ? undefined : kort.retur?.etikett}
                    lista={iRutan}
                    // Under en sökning börjar listan idag - träffarna gäller
                    // alla dagar, inte kartans (#349).
                    listaFrånOffset={sökAktiv ? 0 : offset}
                    flöde={filtrerade}
                    stad={{ slug: city.slug, name: city.name }}
                    onVälj={väljUrLista}
                    nav={nav}
                    stängNonce={stängNonce}
                    dagVal={{ offset, längd, maxOffset, onOffset: setOffset, onLängd: setLängd }}
                    inbjudan={inbjudan && kort.event?.id === inbjudan.eventId
                        ? { fran: inbjudan.fran, onStäng: () => setInbjudan(null) }
                        : null}
                    zoomUt={{ kan: zoom !== null && zoom > ZOOM_UT_GOLV, utför: zoomaUtFrånListan }}
                    onClose={stängKort}
                />
            ) : null}
        </View>
    );
}

const KNAPP = 46;
const MÖRK = 'rgba(36,42,51,0.92)';
/** Populäras eldfärg: bannerns text och lågan (VADKUL#439). */
const ELD = '#ea580c';

const styles = StyleSheet.create({
    root: { flex: 1 },
    map: { flex: 1 },
    bootstrap: { flex: 1, backgroundColor: '#dfe9d4' },
    topKrom: {
        position: 'absolute',
        top: 58,
        left: 12,
        right: 12,
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    /** Sidokolumnerna är LIKA breda (`sidBredd`, VADKUL#344) så plattan står
     *  mitt på skärmen; mitten tar resten och kapar plattan om den inte ryms.
     *  Högerkolumnen är en rad med pillen i huvudaxeln: RN krymper inte barn
     *  där (flexShrink 0), så pillen mäter alltid sin egen bredd även innan
     *  kolumnen hunnit bli så bred - annars kunde den låsa sig på KNAPP. */
    vänsterKolumn: { alignItems: 'flex-start', gap: 10 },
    högerKolumn: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-start' },
    mittKolumn: { flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 8 },
    /** Plattans hållare: lika bred som plattan, ankaret för tillbakaknappen. */
    plattHållare: { maxWidth: '100%' },
    /** Tillbaka till där du är (VADKUL#380): 40 px, mitt för stadsraden (44),
     *  direkt till vänster om plattan. Vit som profilen, blå symbol. */
    tillbakaKnapp: {
        position: 'absolute',
        right: '100%',
        marginRight: 6,
        top: 2,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    rundKnapp: {
        width: KNAPP,
        height: KNAPP,
        borderRadius: KNAPP / 2,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
    },
    /** EN kapsel: stadsraden överst, dagchipet inuti längst ner. Insatsen
     *  (6) är skillnaden mellan kapselns radie (22) och chipets (16), så
     *  hörnen blir koncentriska oavsett textlängd - ingen mätning. */
    periodPlatta: {
        backgroundColor: MÖRK,
        borderRadius: 22,
        paddingHorizontal: 6,
        paddingBottom: 6,
        alignItems: 'stretch',
        minWidth: 150,
        maxWidth: 260,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 6,
    },
    /** Stadsraden är 44 px - i lod med profilknappen. */
    stadRad: { height: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
    stadText: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
    /** Dagchipet: ljusare yta, rundat BARA nedtill (22 - insatsen 6 = 16).
     *  EN rad som webbens (VADKUL#344): dagen, ev. "1v+" och vädret (två
     *  rader med vädret större 3/12, #342; en rad före det, #237). */
    dagChip: {
        alignSelf: 'stretch',
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        paddingVertical: 4,
        paddingHorizontal: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dagText: { fontSize: 11, lineHeight: 14, fontWeight: '900', color: 'rgba(255,255,255,0.9)', letterSpacing: 1.4 },
    /** Blir raden för lång kapas dagen, aldrig märket eller vädret. */
    dagNamn: { flexShrink: 1 },
    /** Vädret efter dagen: webbens text-xs font-black vit ml-1.5, siffrorna
     *  i fast bredd (tabular-nums). Fast radhöjd: emojin är högre än
     *  bokstäverna. */
    vaderText: { marginLeft: 6, fontSize: 12, lineHeight: 16, fontWeight: '900', color: '#ffffff', fontVariant: ['tabular-nums'] },
    laddPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
        backgroundColor: MÖRK,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    laddText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
    // Ovanför dagväljarens + och ↺ (56 pt sedan 29/10, toppen ~202 från botten).
    promptYta: { position: 'absolute', left: 16, right: 16, bottom: 208, alignItems: 'center' },
    prompt: {
        flexDirection: 'row',
        maxWidth: '100%',
        backgroundColor: '#ffffff',
        borderRadius: 999,
        paddingLeft: 14,
        paddingRight: 6,
        paddingVertical: 6,
        minHeight: 40,
        alignItems: 'center',
        gap: 8,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 6,
    },
    promptText: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: '#0f172a', paddingRight: 8 },
    promptKnapp: { backgroundColor: '#0f172a', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
    promptKnappText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
    /** Bannrarna: vit pill i prompt-slotten. Webbens vandrande gradient blir
     *  här ren eldfärg resp. kartans blå. */
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 999,
        paddingLeft: 16,
        paddingRight: 6,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 6,
    },
    bannerTryck: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 11 },
    bannerText: { flexShrink: 1, fontSize: 14, fontWeight: '800' },
    bannerEld: { color: ELD },
    bannerBlå: { color: '#006AA7' },
    bannerStäng: { marginLeft: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    bannerStängText: { fontSize: 13, color: '#94a3b8', fontWeight: '700' },
});
