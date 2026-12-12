/**
 * Kartans event-brickor: källan "events" med etiketterna, brickorna och
 * "+N"-badgarna, plus TONLAGRET där multibrickorna bläddrar (lib/brickCykel).
 * Siffran sitter alltid uppe till höger på brickan (iconOffset, inte
 * iconTranslate) och varje kopia i tonlagret bär sin egen siffra, så
 * siffran följer brickan i ritordningen (VADKUL#337) - se ANTAL_STIL och
 * TonLager.
 *
 * BRICKKÄLLAN RÖRS INTE AV BLÄDDRINGEN (Josef 6/11: "vid varje byte blinkar
 * ALLA eventbrickor till"): ny data i en GeoJSON-källa får MapLibre att lägga
 * ut och tona in alla dess symboler. Därför:
 *  - huvudkällan får sin data som en sträng som bara ändras när innehållet
 *    gör det (en minuttick med samma brickor skickar ingenting),
 *  - alla lagerstilar är fasta konstanter (en ny stil-objekt-identitet per
 *    rendering ska aldrig nå kartan),
 *  - bläddringen bor i <Bläddring>, som bara ändrar LAGERNIVÅNS opacitet i
 *    tonlagret - MapLibre tonar själv (iconOpacityTransition), ingen omritning.
 *
 * VALET RÖR INTE BRICKKÄLLAN HELLER (Josef 11/11, VADKUL#187: "varje gång jag
 * byter eventbricka då blinkar massa till", multibrickorna "börjar alltid om
 * vid första bilden"): brickorna och tonlagret byggs utan valet, och den
 * valda brickan (lib/kartlager.valdPlats) ritas i en egen liten källa
 * ÖVERST, ovanpå platsens vanliga bricka - vald-varianten har tjockast kant
 * och samma ruta, så den täcker den helt. Ett byte av event skickar bara om
 * den källan. Den valda titeln tar platsen i kollisionen, så platsens vanliga
 * etikett under den faller bort utan att något filter byts (ett nytt filter
 * eller uttryck på ett symbollager lägger också ut hela lagret igen).
 *
 * MOLNHÅLET RÖR INTE BRICKKÄLLAN HELLER (VADKUL#233): de upp till tio
 * brickorna som ett tryck tänder (lib/kartUrval.väljHål) ligger mellan
 * brickorna och den valda, en bricka per SMÅKÄLLA (VADKUL#315, lib/halByte):
 * bytet går en och en, och varje steg skickar bara om den källa där en
 * bricka släcks och en tänds - de andra i hålet tonas aldrig in på nytt.
 * Hålets titlar och krockytor ligger i en egen källa ("events-hal") som får
 * det nya hålet när bytet börjar; titlarna göms under bytet och tonas in
 * när alla brickor poppat.
 *
 * TITLARNA RUNT BRICKAN (VADKUL#261, webbens #196/#204): ett titellager per
 * läge i webbens ordning (under, höger, vänster, över, snett), osynliga
 * krockytor över de tända brickornas kropp och "+N" så ingen titel hamnar
 * bakom en bricka, och en spärr i kroppens mitt så varje bricka får sin titel
 * högst en gång. Hela resonemanget i lib/etikettLagen.
 *
 * ETT BRICKLAGER PER RITORDNING (VADKUL#351, Josef 6/12: "efter jag stannar
 * [...] Först syns eventmarkörerna men sen blinkar de till när titeln ska
 * visas"): brickorna och deras "+N" ligger i ett lager per `sort`-steg
 * (lib/kartlager.BRICK_SORT_STEG), inte i ett gemensamt. Orsaken är en bugg i
 * MapLibre Native (maplibre/maplibre-native#5194): ett symbollager med
 * symbol-sort-key placeras en gång per sorteringsvärde, men flaggan som låter
 * nyss omladdade symboler slippa intoningen nollställs efter det första. När
 * kartan stannat och urvalet skickas om visades därför alla brickor direkt,
 * men de med högre `sort` än det lägsta i rutan göms vid nästa placering
 * (~0,3 s, samtidigt som titlarna kommer) och tonas in igen. Med ett värde
 * per lager placeras varje lager i ett svep och brickorna står kvar.
 * Ritordningen är densamma: lagren ligger nerifrån i sort-ordning, alla
 * "+N" ovanför alla brickor som förut, och sort-nyckeln står kvar i stilen
 * (konstant inom lagret) så MapLibre ordnar brickorna inom ett steg precis
 * som tidigare - utan nyckel ritar den efter skärmens y-led. Slå inte ihop
 * lagren igen förrän buggen är rättad i den MapLibre appen kör.
 * Titellagren har kvar etikettPrio som nyckel (den avgör vem som får plats):
 * de visas inte före placeringen och blinkar alltså inte, men vissa tonas in
 * och andra syns direkt.
 *
 * Takten är webbens: en multibricka i taget byter ram var 0,5 s (tona 0,2 s),
 * men varje ram står minst 4 s (webbens 3-8 s per bricka), och en hög av
 * överlappande brickor får en ny överst var 1,6 s (tona 0,22 s).
 * Tickar bara när något kan röra sig, kartan syns (ingen modal över) och
 * appen är framme.
 */
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type { Expression, FilterSpecification, SymbolLayerStyle } from '@maplibre/maplibre-react-native';
import {
    basBrickor,
    brickHögar,
    byggTonlager,
    CYKEL_STEG_MS,
    CYKEL_TON_MS,
    nästaFront,
    förfallen,
    nästaIRunda,
    RAM_MINST_MS,
    tonOpacitet,
    TOMT_LÄGE,
    växlande,
    Z_STEG_MS,
    Z_TON_MS,
    type BläddrLäge,
    type ÖverlappsHög,
    type TonPost,
} from '@/lib/brickCykel';
import { BADGE_OFFSET, BRICKA_ICON_SIZE, VALD_BADGE_OFFSET, VALD_SKALA } from '@/lib/brickor';
import { etikettHörn, type EtikettVal } from '@/lib/bildEtikettLage';
import { bySideExpression } from '@vadkul/kontrakt';
import { KATEGORI_FILTER as KATEGORI_FILTER_RÅ, medUtanTitel, TITEL_FILTER as TITEL_FILTER_RÅ, TITEL_TEXT, TITEL_TEXT_SOM_TEXT, TITEL_TEXT_UTAN_RAD, VALD_TITEL_TEXT } from '@/lib/titelUttryck';
import {
    ETIKETT_LÄGEN,
    HINDER_BADGE,
    HINDER_HÖGER,
    HINDER_VÄNSTER,
    hinderIkon,
    KATEGORI_LÄGE,
    SPÄRR_MITT,
    titelLagerId,
    type Ruta,
} from '@/lib/etikettLagen';
import { BRICK_SORT_STEG, type BrickProps } from '@/lib/kartlager';

const GRUPP_FILTER: FilterSpecification = ['>', ['get', 'antal'], 1];
// Brickorna och "+N" ett lager per sort-steg (VADKUL#351, se ovan). Fasta
// filter - ett nytt filter på ett symbollager lägger ut hela lagret igen.
const BRICK_LAGER = BRICK_SORT_STEG.map(s => ({
    brickId: `event-brickor-${s}`,
    antalId: `event-antal-${s}`,
    brickFilter: ['==', ['get', 'sort'], s] as FilterSpecification,
    antalFilter: ['all', ['>', ['get', 'antal'], 1], ['==', ['get', 'sort'], s]] as FilterSpecification,
}));
/** Brickornas understa lager: hålets och den valdas krockytor läggs före det. */
const FÖRSTA_BRICKLAGRET = BRICK_LAGER[0].brickId;
/** Passerade grupper får ingen text (en etikett över en släckt bricka svävar). */
const ETIKETT_FILTER: FilterSpecification = ['!', ['get', 'past']];
/** "+N"-pillens krockyta: bara tända grupper. */
const HINDER_BADGE_FILTER: FilterSpecification = ['all', ['!', ['get', 'past']], ['>', ['get', 'antal'], 1]];

export const ETIKETT_STIL = {
    // Webbens typsnitt (#262, Josef 19/11: "titlarna vara lite fetare, som på
    // webben") - samma CARTO-glyfserver, så Open Sans Bold finns för båda.
    textFont: ['Open Sans Bold'],
    textSize: ['interpolate', ['linear'], ['zoom'], 9, 11, 13, 12.5, 16, 13.5] as unknown as Expression,
    // Spetsen står på koordinaten → texten börjar strax under den.
    textAnchor: 'top' as const,
    textOffset: [0, 0.35],
    textMaxWidth: 12,
    // Lägst placeras först och vinner kollisionen.
    symbolSortKey: ['get', 'etikettPrio'] as unknown as Expression,
    textColor: '#ffffff',
    textHaloColor: 'rgba(51,65,85,0.8)',
    textHaloWidth: 2,
};

// ── Titlarnas lägen, krockytor och spärr (VADKUL#261, lib/etikettLagen) ──
// SPÄRREN: en osynlig 2x2-ikon mitt i kroppen (i springan mellan krock-
// halvorna) som titeln bär. Den placeras ihop med titeln, så brickans titlar
// i senare lager - och dess kategori - krockar med den.
const SPÄRR: SymbolLayerStyle = {
    iconImage: 'etikett-sparr',
    iconSize: 1,
    iconAnchor: 'center',
    iconOffset: [SPÄRR_MITT[0], SPÄRR_MITT[1]],
    iconPadding: [0],
    iconAllowOverlap: false,
    iconIgnorePlacement: false,
    iconOpacity: 0,
};
// Läge i i brickans ordning (#262): den vanliga i bildens mitt, inåt i
// kanterna - kontraktets match-uttryck på brickans `side`.
const ANKARE_I = (i: number) => bySideExpression(o => o[i][0]) as unknown as Expression;
const FÖRSKJUTNING_I = (i: number) => bySideExpression(o => ['literal', [o[i][1][0], o[i][1][1]]]) as unknown as Expression;
// Titlarnas text med tidsraden och filtren med bara raka lägen för brickor
// med rad (VADKUL#446) bor i lib/titelUttryck (testade med MapLibres tolk).
const TITEL_FILTER = TITEL_FILTER_RÅ as unknown as FilterSpecification[];
// Kategorin hoppar också över fotobrickorna (VADKUL#454, lib/titelUttryck).
const KATEGORI_FILTER = KATEGORI_FILTER_RÅ as unknown as FilterSpecification;
// Fasta stilar - samma objekt vid varje rendering. Lager i = läge i.
// Första lagret (under spetsen) får stå även om spärren inte får plats -
// de andra kräver den, annars kunde en bricka få titel i två lager.
const TITEL_STILAR = ETIKETT_LÄGEN.map((_, i) => ({
    ...ETIKETT_STIL,
    ...SPÄRR,
    iconOptional: i === 0,
    // Tidsraden som färgad text, inte chipbilder (VADKUL#454, lib/titelUttryck).
    textField: TITEL_TEXT_SOM_TEXT as unknown as Expression,
    textAnchor: ANKARE_I(i),
    textOffset: FÖRSKJUTNING_I(i),
    textJustify: 'auto' as const,
}));
// Kategorireserven (webbens #196): bara under spetsen, och bara när brickan
// inte fått någon titel - då står spärren redan där och kategorin krockar.
const KATEGORI_STIL = {
    ...ETIKETT_STIL,
    ...SPÄRR,
    textField: ['get', 'label'] as unknown as Expression,
    textAnchor: KATEGORI_LÄGE[0],
    textOffset: [KATEGORI_LÄGE[1][0], KATEGORI_LÄGE[1][1]],
};
// KROCKYTORNA (webbens #204): genomskinliga bilder över kroppens två halvor
// och "+N"-pillen. allowOverlap: de står alltid; ignorePlacement false: de
// skrivs in i kollisionen, så titlarna viker undan. Brickorna själva ignorerar
// kollisionen (alla syns alltid) och ser alltså inte titlarna.
function hinderStil(bild: string, ruta: Ruta): SymbolLayerStyle {
    const { offset } = hinderIkon(ruta);
    return {
        iconImage: bild,
        iconSize: 1,
        iconAnchor: 'top-left',
        iconOffset: offset,
        iconPadding: [0],
        iconAllowOverlap: true,
        iconIgnorePlacement: false,
        iconOpacity: 0,
    };
}
const HINDER_VÄNSTER_STIL = hinderStil('hinder-halva', HINDER_VÄNSTER);
const HINDER_HÖGER_STIL = hinderStil('hinder-halva', HINDER_HÖGER);
const HINDER_BADGE_STIL = hinderStil('hinder-badge', HINDER_BADGE);
const BRICK_STIL: SymbolLayerStyle = {
    iconImage: ['get', 'ikon'] as unknown as Expression,
    iconSize: BRICKA_ICON_SIZE,
    iconAnchor: 'bottom',
    iconAllowOverlap: true,
    iconIgnorePlacement: true,
    iconOpacity: ['case', ['get', 'past'], 0.45, 1] as unknown as Expression,
    // Samma värde i hela lagret (ett lager per sort-steg, VADKUL#351) - står
    // kvar för ordningen inom steget. Utan nyckel ritar MapLibre efter y-led.
    symbolSortKey: ['get', 'sort'] as unknown as Expression,
};
// "+N"-SIFFRAN SITTER UPPE TILL HÖGER PÅ ALLA ZOOMAR (VADKUL#337, Josef 3/12:
// "jag vill alltid att den ska vara uppe åt höger på den"): iconOffset räknas
// i symbolens eget skärmriktade system och skalas med icon-size, så pillen
// står på brickhörnet oavsett lutning. iconTranslate (det förra) räknas i
// kartans pixlar och trycktes ihop av lutningen nära inpå (#296) - inzoomat
// hamnade siffran nere till höger. Samma offset i tonlagrets siffror nedan.
const ANTAL_STIL: SymbolLayerStyle = {
    iconImage: ['get', 'antalIkon'] as unknown as Expression,
    iconSize: BRICKA_ICON_SIZE,
    iconOffset: [BADGE_OFFSET[0], BADGE_OFFSET[1]],
    iconAllowOverlap: true,
    iconIgnorePlacement: true,
    iconOpacity: ['case', ['get', 'past'], 0.6, 1] as unknown as Expression,
    symbolSortKey: ['get', 'sort'] as unknown as Expression,
};
// Den valda: FULL opacitet även när eventet varit - en dimmad vald bricka
// ovanpå platsens dimmade bricka hade blandat två kroppar.
// DUBBELT SÅ STOR som webbens valda (VALD_SKALA, VADKUL#340): vald-brickorna,
// deras kroppar, 2x-emojierna och antal-*-2x är BAKADE i dubbel upplösning
// (scripts/baka-brickor.mjs) och ritas med vanliga BRICKA_ICON_SIZE - skarpa,
// inte uppskalade. Växer runt spetsen. Siffran (antal-*-2x) är också dubbla
// pixlar vid samma icon-size och står på VALD_BADGE_OFFSET - det dubbla
// avståndet från spetsen, för hörnet på den stora kroppen ligger där (#343:
// med den vanliga offseten hamnade den nere till höger). Krockytorna nedan
// skalas lika så grannarnas titlar viker undan. Platsens vanliga bricka
// ligger kvar under och täcks helt.
const VALD_BRICK_STIL: SymbolLayerStyle = {
    iconImage: ['get', 'ikon'] as unknown as Expression,
    iconSize: BRICKA_ICON_SIZE,
    iconAnchor: 'bottom',
    iconAllowOverlap: true,
    iconIgnorePlacement: true,
};
const VALD_ANTAL_STIL: SymbolLayerStyle = {
    iconImage: ['get', 'antalIkon'] as unknown as Expression,
    iconSize: BRICKA_ICON_SIZE,
    iconOffset: [VALD_BADGE_OFFSET[0], VALD_BADGE_OFFSET[1]],
    iconAllowOverlap: true,
    iconIgnorePlacement: true,
};
// Den valdas krockytor i den stora brickans mått: iconOffset (rutans hörn)
// multipliceras med icon-size precis som bilden, så hela rutan skalas runt
// spetsen. Webbens obstacleIconSizeExpr gör samma sak för den valda.
const VALD_HINDER_VÄNSTER_STIL: SymbolLayerStyle = { ...HINDER_VÄNSTER_STIL, iconSize: VALD_SKALA };
const VALD_HINDER_HÖGER_STIL: SymbolLayerStyle = { ...HINDER_HÖGER_STIL, iconSize: VALD_SKALA };
const VALD_HINDER_BADGE_STIL: SymbolLayerStyle = { ...HINDER_BADGE_STIL, iconSize: VALD_SKALA };
// Bildbrickans etikett under spetsen (VADKUL#445): titeln och chipraden
// ritas i bildbrickans vy (components/BildBricka), så kartan får en
// krockyta i samma mått - grannarnas titlar och platsens vanliga titel och
// kategori viker undan för den. Överkanten strax under koordinaten, som
// titlarna (lib/bildEtikett.BILDETIKETT_TOPP).
// Läget följer etiketten (lib/bildEtikettLage, #446): under, över, höger
// eller vänster om droppen - samma hörn som vyn.
const SYNLIG_BILDETIKETT: FilterSpecification = ['!=', ['get', 'läge'], 'dold'];
const BILD_ETIKETT_HINDER_STIL: SymbolLayerStyle = {
    iconImage: 'hinder-bildetikett',
    iconSize: 1,
    iconAnchor: 'top-left',
    iconOffset: [
        'match', ['get', 'läge'],
        'over', ['literal', etikettHörn('over')],
        'hoger', ['literal', etikettHörn('hoger')],
        'vanster', ['literal', etikettHörn('vanster')],
        ['literal', etikettHörn('under')],
    ] as unknown as Expression,
    iconPadding: [0],
    iconAllowOverlap: true,
    iconIgnorePlacement: false,
    iconOpacity: 0,
};
// textAllowOverlap utan textIgnorePlacement: titeln syns alltid OCH tar sin
// plats i kollisionen - platsens vanliga etikett på samma ställe faller bort.
// Den bär spärren (alltid placerad), så platsens titel inte dyker upp en gång
// till vid sidan eller ovanför i ett senare lager.
// Under spetsen, utdragen inåt i bildens kanter (#262) - sidans första läge.
// Den valdas titel med inforaden under (#446, webbens #377, lib/titelUttryck).
const VALD_TITEL_STIL = {
    ...ETIKETT_STIL,
    ...SPÄRR,
    iconAllowOverlap: true,
    textField: VALD_TITEL_TEXT as unknown as Expression,
    textAnchor: ANKARE_I(0),
    textOffset: FÖRSKJUTNING_I(0),
    textJustify: 'auto' as const,
    textAllowOverlap: true,
};
// TONLAGRETS TAK (VADKUL#337): ett tomt lager direkt ovanför brickorna och
// deras "+N", som tonlagrets kopior läggs FÖRE (beforeId). Så hamnar varje
// kopia och dess egen siffra ovanför platsens siffra men under hålet och den
// valda - och i renderingsordning sinsemellan, även när uppsättningen
// monteras om efter att hålet och den valda redan ligger i kartan. Förr låg
// kopiorna under "event-antal", så platsens siffra låg alltid över ALLA
// brickor, även den som bläddringen lagt bakom en annan.
export const TON_TAK_ID = 'ton-tak';
const TON_TAK_FILTER: FilterSpecification = ['==', ['get', 'antal'], -1];
const TON_TAK_STIL: SymbolLayerStyle = { iconImage: 'etikett-sparr', iconSize: 1, iconOpacity: 0 };
const INGEN_VALD = { type: 'FeatureCollection', features: [] } as Brickor;
// Hålets titlar (VADKUL#315): gömda medan brickorna byts en och en, intonade
// när bytet är klart. Bara textens opacitet byts - en målad egenskap, ingen
// ny utläggning av lagret.
const HÅL_TITEL_TON = { duration: 200, delay: 0 };
const HÅL_TITEL_STILAR = TITEL_STILAR.map(s => ({ ...s, textOpacity: 1, textOpacityTransition: HÅL_TITEL_TON }));
const HÅL_TITEL_STILAR_DOLDA = TITEL_STILAR.map(s => ({ ...s, textOpacity: 0, textOpacityTransition: HÅL_TITEL_TON }));
// Felsökningen (VADKUL#454, lib/felsokning): tidsraden som chipbilder (som
// förut - laggade på iPhone) eller ingen rad alls. Fasta stilar per sätt.
export type TitelRad = 'text' | 'bilder' | 'utan';
const medText = (tf: unknown) => <T extends object>(s: T) => ({ ...s, textField: tf as Expression });
const TITLAR: Record<TitelRad, { vanliga: readonly object[]; hål: readonly object[]; hålDolda: readonly object[] }> = {
    text: { vanliga: TITEL_STILAR, hål: HÅL_TITEL_STILAR, hålDolda: HÅL_TITEL_STILAR_DOLDA },
    bilder: {
        vanliga: TITEL_STILAR.map(medText(TITEL_TEXT)),
        hål: HÅL_TITEL_STILAR.map(medText(TITEL_TEXT)),
        hålDolda: HÅL_TITEL_STILAR_DOLDA.map(medText(TITEL_TEXT)),
    },
    utan: {
        vanliga: TITEL_STILAR.map(medText(TITEL_TEXT_UTAN_RAD)),
        hål: HÅL_TITEL_STILAR.map(medText(TITEL_TEXT_UTAN_RAD)),
        hålDolda: HÅL_TITEL_STILAR_DOLDA.map(medText(TITEL_TEXT_UTAN_RAD)),
    },
};

function useAppFramme(): boolean {
    const [framme, setFramme] = useState(AppState.currentState === 'active');
    useEffect(() => {
        const sub = AppState.addEventListener('change', s => setFramme(s === 'active'));
        return () => sub.remove();
    }, []);
    return framme;
}

/** Kort, stabil hash (djb2, base36) - unika käll- och lager-id:n per uppsättning. */
function hash(text: string): string {
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}

type Brickor = GeoJSON.FeatureCollection<GeoJSON.Point, BrickProps>;

export function KartBrickor({
    brickor,
    hål,
    hålPlatser,
    hålTitlar,
    vald,
    bild = INGEN_VALD,
    bildLägen,
    zoom,
    klara,
    växling = true,
    titelRad = 'text',
}: {
    /** Brickorna UTAN valet - ett byte av event får aldrig ändra dem. */
    brickor: Brickor;
    /** Molnhålets brickor: det trycket tänder utöver urvalet (lib/kartUrval.väljHål).
     *  Härifrån ritas bara titlarna och krockytorna. */
    hål: Brickor;
    /** Hålets småkällor (lib/halByte): brickan varje källa visar just nu. */
    hålPlatser: readonly (GeoJSON.Feature<GeoJSON.Point, BrickProps> | null)[];
    /** Hålets titlar syns (false medan brickorna byts en och en). */
    hålTitlar: boolean;
    /** Den valda platsens bricka (lib/kartlager.valdPlats), ritas överst. */
    vald: GeoJSON.Feature<GeoJSON.Point, BrickProps> | null;
    /** Bildbrickornas platser (VADKUL#443, lib/bildBrickor): bara deras
     *  krockytor ritas här, i den valda symbolbrickans storlek - själva
     *  bilden är en vy ovanpå (components/BildBricka). */
    bild?: Brickor;
    /** Var varje bildbricksetikett står (lib/bildEtikettLage) - krockytan följer. */
    bildLägen?: ReadonlyMap<string, EtikettVal>;
    zoom: number;
    /** Sammansatta emojibilder som MapLibre har läst in (lib/useEmojiBrickor). */
    klara: ReadonlySet<string>;
    /** Felsökningen (VADKUL#454): multibrickornas växling och högarnas turordning. */
    växling?: boolean;
    /** Tidsraden under titlarna: färgad text (standard), chipbilder eller
     *  ingen - felsökningen (VADKUL#454). */
    titelRad?: TitelRad;
}) {
    // Som STRÄNG: kartan får bara ny data när innehållet faktiskt ändrats
    // (React jämför strängar på värde - en minuttick med samma brickor når
    // aldrig MapLibre).
    // Fotobrickornas plats får ingen karttitel - titeln står i fotobrickans
    // vy (VADKUL#454, lib/titelUttryck.medUtanTitel).
    const bildIds = useMemo(() => new Set(bild.features.map(f => f.properties.id)), [bild]);
    const data = useMemo(() => JSON.stringify(medUtanTitel(basBrickor(brickor, klara), bildIds)), [brickor, klara, bildIds]);
    const valdData = useMemo(
        () => JSON.stringify(basBrickor(vald ? { type: 'FeatureCollection', features: [vald] } : INGEN_VALD, klara)),
        [vald, klara],
    );
    const hålData = useMemo(() => JSON.stringify(medUtanTitel(basBrickor(hål, klara), bildIds)), [hål, klara, bildIds]);
    // Bara läge och antal behövs för krockytorna - och som sträng når bara
    // ett riktigt byte kartan.
    const bildData = useMemo(() => JSON.stringify({
        type: 'FeatureCollection',
        features: bild.features.map(f => ({
            type: 'Feature',
            geometry: f.geometry,
            properties: { antal: f.properties.antal, past: false, läge: bildLägen?.get(f.properties.id) ?? 'under' },
        })),
    }), [bild, bildLägen]);
    const högar = useMemo(() => brickHögar(brickor, zoom), [brickor, zoom]);

    return (
        <>
            <GeoJSONSource id="events" data={data}>
                {/* Etiketterna (webbens LABEL_LAYER_IDS): TITEL FÖRE
                    KATEGORI NÄR DEN FÅR PLATS, annars kategorin, annars
                    inget. Alla ligger UNDER brickorna (en etikett får
                    aldrig skymma en bricka). MapLibre placerar
                    uppifrån och ner: först krockytorna, sedan titlarna
                    läge för läge (VADKUL#261 - etikett-titel-1 under
                    spetsen överst, alltså först), sist kategorin, som
                    bara får stå där brickan inte fått någon titel.
                    Inom varje lager går de populäraste först
                    (etikettPrio). INGEN zoomgräns, till skillnad från
                    webbens LABEL_CAT_MIN_ZOOM 9 (Josef 9/10: "så man
                    alltid ser något på avstånd iallafall") - kollisionen
                    gallrar, och bara urvalet kring mitten är brickor
                    (resten är prickar utan etikett). */}
                <Layer type="symbol" id="etikett-kategori" filter={KATEGORI_FILTER} style={KATEGORI_STIL} />
                {TITLAR[titelRad].vanliga.map((stil, i) => ({ stil, i })).reverse().map(({ stil, i }) => (
                    <Layer key={i} type="symbol" id={titelLagerId('etikett', i)} filter={TITEL_FILTER[i]} style={stil} />
                ))}
                <Layer type="symbol" id="hinder-vanster" filter={ETIKETT_FILTER} style={HINDER_VÄNSTER_STIL} />
                <Layer type="symbol" id="hinder-hoger" filter={ETIKETT_FILTER} style={HINDER_HÖGER_STIL} />
                <Layer type="symbol" id="hinder-badge" filter={HINDER_BADGE_FILTER} style={HINDER_BADGE_STIL} />
                {/* Brickorna, ett lager per sort-steg nerifrån (VADKUL#351 -
                    i ett gemensamt lager blinkar de när kartan stannat). */}
                {BRICK_LAGER.map(l => (
                    <Layer key={l.brickId} type="symbol" id={l.brickId} filter={l.brickFilter} style={BRICK_STIL} />
                ))}
                {/* "+N" på grupper: vit pill + siffra som EN bakad bild
                    (antal-N), så en grannbadges siffra aldrig ritas
                    ovanpå en annan badges cirkel. Ovanför alla brickor,
                    också de ett lager per sort-steg. */}
                {BRICK_LAGER.map(l => (
                    <Layer key={l.antalId} type="symbol" id={l.antalId} filter={l.antalFilter} style={ANTAL_STIL} />
                ))}
                {/* Tonlagrets tak (VADKUL#337): kopiorna läggs före det här
                    tomma lagret, ovanför platsens siffra. */}
                <Layer type="symbol" id={TON_TAK_ID} filter={TON_TAK_FILTER} style={TON_TAK_STIL} />
            </GeoJSONSource>
            {växling ? <Bläddring brickor={brickor} högar={högar} klara={klara} /> : null}
            {/* MOLNHÅLET (VADKUL#233, webbens #195): brickorna trycket tänder
                där molnen skingras. Alltid monterad - tom utan tryck - så
                lagren ligger kvar ovanför brickorna och under den valda. */}
            <GeoJSONSource id="events-hal" data={hålData}>
                {/* Hålets titlar läge för läge direkt efter brickornas i
                    samma läge (beforeId = strax under det lagret), och dess
                    krockytor bland brickornas - före alla titlar. */}
                {(hålTitlar ? TITLAR[titelRad].hål : TITLAR[titelRad].hålDolda).map((stil, i) => (
                    <Layer key={i} type="symbol" id={titelLagerId('hal', i)} beforeId={titelLagerId('etikett', i)} filter={TITEL_FILTER[i]} style={stil} />
                ))}
                <Layer type="symbol" id="hal-hinder-vanster" beforeId={FÖRSTA_BRICKLAGRET} filter={ETIKETT_FILTER} style={HINDER_VÄNSTER_STIL} />
                <Layer type="symbol" id="hal-hinder-hoger" beforeId={FÖRSTA_BRICKLAGRET} filter={ETIKETT_FILTER} style={HINDER_HÖGER_STIL} />
                <Layer type="symbol" id="hal-hinder-badge" beforeId={FÖRSTA_BRICKLAGRET} filter={HINDER_BADGE_FILTER} style={HINDER_BADGE_STIL} />
            </GeoJSONSource>
            {/* Hålets brickor, en per småkälla (VADKUL#315). Alltid
                monterade - tomma när platsen är ledig - så lagren ligger
                kvar mellan brickorna och den valda. */}
            {hålPlatser.map((f, i) => (
                <HålPlats key={i} i={i} f={f} klara={klara} />
            ))}
            {/* BILDBRICKORNAS KROCKYTOR (VADKUL#443): droppen ovanpå
                platsens bricka är lika stor som den valda symbolbrickan, så
                ytorna är den valdas (VALD_SKALA). Grannarnas titlar viker
                undan, och platsens egen titel hamnar under spetsen. Alltid
                monterad - tom utan bildbrickor (under zoom 13). */}
            <GeoJSONSource id="events-bild" data={bildData}>
                <Layer type="symbol" id="bild-hinder-vanster" beforeId={FÖRSTA_BRICKLAGRET} style={VALD_HINDER_VÄNSTER_STIL} />
                <Layer type="symbol" id="bild-hinder-hoger" beforeId={FÖRSTA_BRICKLAGRET} style={VALD_HINDER_HÖGER_STIL} />
                <Layer type="symbol" id="bild-hinder-badge" beforeId={FÖRSTA_BRICKLAGRET} filter={GRUPP_FILTER} style={VALD_HINDER_BADGE_STIL} />
                {/* En gömd etikett ('dold', VADKUL#454) har ingen krockyta. */}
                <Layer type="symbol" id="bild-hinder-etikett" beforeId={FÖRSTA_BRICKLAGRET} filter={SYNLIG_BILDETIKETT} style={BILD_ETIKETT_HINDER_STIL} />
            </GeoJSONSource>
            {/* DEN VALDA överst (VADKUL#187): alltid monterad - tom när inget
                är valt - så lagren ligger kvar ovanför brickorna, deras "+N"
                och tonlagret (som läggs under taket ton-tak, #337). Brickan
                (dubbelt så stor, VALD_SKALA #340), dess "+N" och titeln, som
                alltid syns. */}
            <GeoJSONSource id="events-vald" data={valdData}>
                {/* Den valdas krockytor bland de andra (den kan ligga
                    utanför urvalet), så inga titlar hamnar under den. */}
                <Layer type="symbol" id="vald-hinder-vanster" beforeId={FÖRSTA_BRICKLAGRET} style={VALD_HINDER_VÄNSTER_STIL} />
                <Layer type="symbol" id="vald-hinder-hoger" beforeId={FÖRSTA_BRICKLAGRET} style={VALD_HINDER_HÖGER_STIL} />
                <Layer type="symbol" id="vald-hinder-badge" beforeId={FÖRSTA_BRICKLAGRET} filter={GRUPP_FILTER} style={VALD_HINDER_BADGE_STIL} />
                <Layer type="symbol" id="vald-bricka" style={VALD_BRICK_STIL} />
                <Layer type="symbol" id="vald-antal" filter={GRUPP_FILTER} style={VALD_ANTAL_STIL} />
                <Layer type="symbol" id="etikett-vald" style={VALD_TITEL_STIL} />
            </GeoJSONSource>
        </>
    );
}

/**
 * En av hålets småkällor (VADKUL#315): högst en bricka och dess "+N". Data
 * som sträng, så bara ett riktigt byte når kartan - och då bara den här
 * källan, så de andra brickorna i hålet inte tonas in på nytt.
 */
const HålPlats = memo(function HålPlats({
    i,
    f,
    klara,
}: {
    i: number;
    f: GeoJSON.Feature<GeoJSON.Point, BrickProps> | null;
    klara: ReadonlySet<string>;
}) {
    const data = useMemo(
        () => JSON.stringify(basBrickor(f ? { type: 'FeatureCollection', features: [f] } : INGEN_VALD, klara)),
        [f, klara],
    );
    return (
        <GeoJSONSource id={`events-hal-${i}`} data={data}>
            <Layer type="symbol" id={`hal-bricka-${i}`} style={BRICK_STIL} />
            <Layer type="symbol" id={`hal-antal-${i}`} filter={GRUPP_FILTER} style={ANTAL_STIL} />
        </GeoJSONSource>
    );
});

/**
 * Tonlagret + taktslaget. Kopiorna (byggTonlager) ligger stilla; det enda som
 * ändras vid ett byte är opaciteten på ett par lager. Ett byte i två steg:
 * det nya visas medan det gamla HÅLLS kvar, och tonens längd senare släpps
 * det gamla - så grundbilden aldrig skymtar mitt i bytet.
 */
function Bläddring({
    brickor,
    högar,
    klara,
}: {
    brickor: Brickor;
    högar: readonly ÖverlappsHög[];
    klara: ReadonlySet<string>;
}) {
    const ton = useMemo(() => byggTonlager(brickor, högar, klara), [brickor, högar, klara]);
    const tonData = useMemo(() => JSON.stringify(ton.data), [ton.data]);
    // Lagerordningen (ram under fram) gäller bara när alla läggs till i en
    // följd - byts uppsättningen monteras hela tonlagret om, med egna id:n
    // (hashen) så den gamla och den nya aldrig krockar i kartan.
    const uppsättning = useMemo(() => hash(ton.poster.map(p => p.k).join(',')), [ton.poster]);
    const antalRamar = useMemo(() => {
        const m = new Map<string, number>();
        for (const f of brickor.features) m.set(f.properties.id, Math.max(1, f.properties.ramar?.length ?? 1));
        return m;
    }, [brickor]);
    const cyklande = useMemo(() => växlande(brickor), [brickor]);
    const rör = cyklande.length > 0 || högar.length > 0;
    const synlig = useIsFocused();
    const framme = useAppFramme();

    const [läge, setLäge] = useState<BläddrLäge>(TOMT_LÄGE);
    const senast = useRef({ cyklande, högar, antalRamar, läge });
    useEffect(() => {
        senast.current = { cyklande, högar, antalRamar, läge };
    });
    /** När varje bricka senast bytte ram (RAM_MINST_MS). */
    const bytt = useRef(new Map<string, number>());
    const senastHög = useRef<string | null>(null);
    const timrar = useRef(new Set<ReturnType<typeof setTimeout>>());
    useEffect(() => {
        const t = timrar.current;
        return () => { t.forEach(clearTimeout); t.clear(); };
    }, []);
    const senare = (ms: number, fn: () => void) => {
        const t = setTimeout(() => { timrar.current.delete(t); fn(); }, ms);
        timrar.current.add(t);
    };

    // EMOJIVÄXLINGEN: en bricka per slag - den som stått längst av dem som
    // stått minst RAM_MINST_MS (webbens dueCarousel, #396). Klockan startar
    // när brickan tänds; en släckt bricka börjar om när den tänds igen.
    useEffect(() => {
        if (!rör || !synlig || !framme) return;
        const iv = setInterval(() => {
            const s = senast.current;
            const nu = Date.now();
            const klockor = bytt.current;
            const växlande = new Set(s.cyklande.filter(id => (s.antalRamar.get(id) ?? 1) >= 2));
            for (const id of [...klockor.keys()]) if (!växlande.has(id)) klockor.delete(id);
            for (const id of växlande) if (!klockor.has(id)) klockor.set(id, nu);
            const id = förfallen(klockor, nu, RAM_MINST_MS);
            if (!id) return;
            const n = s.antalRamar.get(id) ?? 1;
            klockor.set(id, nu);
            const förra = (s.läge.ramIndex.get(id) ?? 0) % n;
            const nästa = (förra + 1) % n;
            setLäge(l => ({
                ...l,
                ramIndex: new Map(l.ramIndex).set(id, nästa),
                ramHåll: new Map(l.ramHåll).set(id, förra),
            }));
            senare(CYKEL_TON_MS + 40, () => setLäge(l => {
                if (l.ramHåll.get(id) !== förra) return l;
                const håll = new Map(l.ramHåll);
                håll.delete(id);
                return { ...l, ramHåll: håll };
            }));
        }, CYKEL_STEG_MS);
        return () => clearInterval(iv);
    }, [rör, synlig, framme]);

    // Z-VÄXLINGEN: en hög per slag, i tur och ordning.
    useEffect(() => {
        if (!rör || !synlig || !framme) return;
        const iv = setInterval(() => {
            const s = senast.current;
            const ids = s.högar.map(h => h.id);
            const hId = nästaIRunda(ids, senastHög.current);
            const giltiga = new Set(ids);
            if (!hId) {
                if (s.läge.fronter.size > 0) setLäge(l => ({ ...l, fronter: new Map() }));
                return;
            }
            senastHög.current = hId;
            const hög = s.högar.find(h => h.id === hId) as ÖverlappsHög;
            const förra = s.läge.fronter.get(hId) ?? null;
            const nästa = nästaFront(hög, förra);
            setLäge(l => {
                // Högar som försvunnit (panorering, zoom) släpper sin front.
                const fronter = new Map([...l.fronter].filter(([k]) => giltiga.has(k)));
                if (nästa === hög.topKey) fronter.delete(hId);
                else fronter.set(hId, nästa);
                const frontHåll = new Set(l.frontHåll);
                if (förra) frontHåll.add(förra);
                return { ...l, fronter, frontHåll };
            });
            if (förra) {
                senare(Z_TON_MS + 40, () => setLäge(l => {
                    if (!l.frontHåll.has(förra)) return l;
                    const frontHåll = new Set(l.frontHåll);
                    frontHåll.delete(förra);
                    return { ...l, frontHåll };
                }));
            }
        }, Z_STEG_MS);
        return () => clearInterval(iv);
    }, [rör, synlig, framme]);

    if (ton.poster.length === 0) return null;
    return (
        <GeoJSONSource key={uppsättning} id={`events-ton-${uppsättning}`} data={tonData}>
            {ton.poster.map(p => (
                <TonLager key={p.k} gen={uppsättning} post={p} op={tonOpacitet(p, läge, antalRamar.get(p.id) ?? 1)} />
            ))}
        </GeoJSONSource>
    );
}

/**
 * Ett lager i tonlagret: EN kopia (filter på nyckeln) med opaciteten på
 * lagernivå, så ett byte bara är en målad egenskap som MapLibre tonar själv.
 * Ovanpå brickorna och platsens "+N", under taket ton-tak. memo: bara lagren
 * vars opacitet ändras renderas om. `source` kommer från GeoJSONSource
 * (cloneElement).
 *
 * SIFFRAN HÄNGER IHOP MED SIN BRICKA (VADKUL#337, Josef 3/12: "de ska ju vara
 * på samma nivå som den enskilde eventmarkören ... när de växlar i z-index
 * för att alla ska synas, då ska ju även den siffran flyttas så den hamnar
 * under"): en kopia av en multiplats får ett eget siffer-lager direkt
 * ovanför sig, med samma opacitet och ton, så siffran ritas ovanpå sin egen
 * kropp men under nästa kopia i högen. Webben har siffran inbakad i brick-
 * bilden; här är den en egen bild, så varje kopia bär sin.
 */
const TonLager = memo(function TonLager({ gen, post, op, ...rest }: { gen: string; post: TonPost; op: 0 | 1 }) {
    const filter = useMemo<FilterSpecification>(() => ['==', ['get', 'k'], post.k], [post.k]);
    const ton = useMemo(() => ({ duration: post.grupp === 'fram' ? Z_TON_MS : CYKEL_TON_MS, delay: 0 }), [post.grupp]);
    const style = useMemo(() => ({
        iconImage: ['get', 'ikon'] as unknown as Expression,
        iconSize: BRICKA_ICON_SIZE,
        iconAnchor: 'bottom' as const,
        iconAllowOverlap: true,
        iconIgnorePlacement: true,
        iconOpacity: op,
        iconOpacityTransition: ton,
    }), [op, ton]);
    const antalStil = useMemo(() => ({
        iconImage: post.antalIkon,
        iconSize: BRICKA_ICON_SIZE,
        iconOffset: [BADGE_OFFSET[0], BADGE_OFFSET[1]],
        iconAllowOverlap: true,
        iconIgnorePlacement: true,
        iconOpacity: op,
        iconOpacityTransition: ton,
    }), [op, ton, post.antalIkon]);
    return (
        <>
            <Layer {...rest} type="symbol" id={`ton-${gen}:${post.k}`} beforeId={TON_TAK_ID} filter={filter} style={style} />
            {post.antalIkon ? (
                <Layer {...rest} type="symbol" id={`ton-${gen}:${post.k}:antal`} beforeId={TON_TAK_ID} filter={filter} style={antalStil} />
            ) : null}
        </>
    );
});
