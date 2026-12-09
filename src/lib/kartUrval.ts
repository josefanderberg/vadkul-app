/**
 * BRICKOR KRING MITTEN, PRICKAR ÖVERALLT ANNARS (Josef 19/10: "vi kan väl göra
 * så att de eventmarkörerna som visas att de är centrerade i mitten så man får
 * flytta sig på kartan så blir det andra 50 event som visas. annars är det
 * bara en prick") - webbens reveal-urval (components/v2/V2Map.tsx:
 * REVEAL_SEED_COUNT, revealAllowance, nearestRevealCands, pickRevealKeys).
 *
 * - KANDIDATERNA är de URVAL_KANDIDATER (50) platserna närmast kartans mitt.
 *   Panorerar man följer urvalet med till nya mitten.
 * - Hur många som TÄNDS styrs av zoomen (webbens zoom-ranson, ägarbeslut 7/10
 *   kväll): URVAL_MIN vid/under URVAL_RAMP_START_ZOOM, linjärt upp till alla 50
 *   vid URVAL_TITEL_ZOOM, där titlarna börjar. Populära/guld går först,
 *   närmast först inom varje skikt.
 * - FASTA platser (valt, guld, sparat, användarskapat - webbens sticky-
 *   brickor) är alltid brickor. Passerade platser är alltid prickar (dämpade),
 *   utom den valda.
 *
 * - UTZOOMAT SPRIDS URVALET över vyn (webbens #200, josefanderberg/VADKUL#261,
 *   Josef 19/11: "när man är mycket utzoomat så prioriterar vi de populäraste
 *   eventen på kartan. Alltså inte bara i mitten av skärmen"): under
 *   URVAL_SPRIDNING_ZOOM delas kartan i rutor och varje ruta bidrar med sitt
 *   populäraste - kontraktets pickSpreadRevealKeys, SAMMA kod som webben.
 * - MOLNHÅLET (webbens #195, josefanderberg/VADKUL#233): ett tryck eller ett
 *   långtryck på kartan tänder de CLOUD_REVEAL_MAX (10 sedan VADKUL#315,
 *   var 5 i #261) platserna närmast trycket, inom hålet där molnen skingras.
 *   De läggs OVANPÅ urvalet kring mitten, i egna småkällor (väljHål,
 *   lib/halByte) - brickkällan rörs inte av ett tryck. Byts en och en.
 * - KANTRAMEN (#262, Josef 19/11: "många precis på kanterna lyser upp, så
 *   att mestadels av titlarna hamnar utanför"): inga brickor tänds i ramen
 *   KARTANS_RAM längs bildens kanter - kontraktets brickmått plus appens
 *   krom överst och nederst. Gäller både utspridningen och urvalet kring
 *   mitten. Molnhålet och de fasta tänds som förut.
 * - TITLARNA VÄXER MOT MITTEN (#262): varje bricka får `side` (kontraktets
 *   titleSide) när kartan stannat - titellagren provar lägena inåt först
 *   för brickor i bildens vänstra och högra del (medSida).
 *
 * Ren logik så den kan testas utan karta.
 */
import {
    addRevealInsets,
    CLOUD_REVEAL_MAX,
    CLOUD_REVEAL_RADIUS_PX,
    insideRevealView,
    pickCloudRevealKeys,
    pickSpreadRevealKeys,
    REVEAL_EDGE_INSET,
    REVEAL_SPREAD_CELL_PX,
    revealViewOffset,
    titleSide,
    type RevealInset,
} from '@vadkul/kontrakt';
import type { BrickProps } from './kartlager';

export const URVAL_KANDIDATER = 50;
export const URVAL_MIN = 12;
export const URVAL_RAMP_START_ZOOM = 10.5;
/** Webbens LABEL_TITLE_MIN_ZOOM. */
export const URVAL_TITEL_ZOOM = 13;
/** Webbens REVEAL_SPREAD_MAX_ZOOM: under den sprids urvalet över vyn. */
export const URVAL_SPRIDNING_ZOOM = 12;

/** Kartvyns storlek i pt (webbens canvas clientWidth/clientHeight). */
export interface Vy {
    width: number;
    height: number;
}

/**
 * Appens krom över kartan (src/app/index.tsx): toppraden slutar 104 pt ner
 * (topKrom top 58 + knapparna 46), dagväljaren börjar ~116 pt upp (yta
 * bottom 72 + raden). En bricka därunder syns inte, och inte dess titel.
 * Ändras kromet ska måtten följa.
 */
export const KROM_RAM: RevealInset = { top: 104, right: 0, bottom: 116, left: 0 };
/** Ramen där inga brickor tänds: brickans mått (kontraktet) + kromet. */
export const KARTANS_RAM: RevealInset = addRevealInsets(REVEAL_EDGE_INSET, KROM_RAM);

/** Webbens revealAllowance: hur många av kandidaterna som tänds vid en zoom. */
export function urvalsTak(zoom: number): number {
    if (zoom >= URVAL_TITEL_ZOOM) return URVAL_KANDIDATER;
    if (zoom <= URVAL_RAMP_START_ZOOM) return URVAL_MIN;
    const t = (zoom - URVAL_RAMP_START_ZOOM) / (URVAL_TITEL_ZOOM - URVAL_RAMP_START_ZOOM);
    return Math.round(URVAL_MIN + (URVAL_KANDIDATER - URVAL_MIN) * t);
}

export interface UrvalsPunkt {
    id: string;
    lng: number;
    lat: number;
    /** Populär eller guld - rankas först bland kandidaterna. */
    pop: boolean;
}

/**
 * Id:na som tänds kring `mitt` (webbens pickRevealKeys). Utzoomat (under
 * URVAL_SPRIDNING_ZOOM) och med känd vy: utspritt över vyn, det populäraste
 * i varje ruta (kontraktets pickSpreadRevealKeys). Annars de 50 närmaste
 * (kvadrerat avstånd, cos-lat-skalad longitud - samma billiga partiella urval
 * som webbens nearestRevealCands), rankade populära först. Båda kapas till
 * urvalsTak(zoom). Med känd vy räknas bara punkter innanför `ram` (#262).
 * `lutning` = kartans lutning i grader (josefanderberg/VADKUL#416, webbens
 * #412): från zoom 12 lutar kartan, och ramen räknas då genom kamerans
 * perspektiv (kontraktets insideRevealView), så brickor högt upp tänds ända
 * upp mot ramen i stället för att bli prickar långt under överkanten.
 */
export function väljTända(
    punkter: readonly UrvalsPunkt[],
    mitt: { lng: number; lat: number },
    zoom: number,
    vy: Vy | null = null,
    ram: RevealInset = KARTANS_RAM,
    kandidater = URVAL_KANDIDATER,
    lutning = 0,
): Set<string> {
    if (vy && zoom < URVAL_SPRIDNING_ZOOM) {
        return new Set(pickSpreadRevealKeys(
            punkter.map(p => ({ key: p.id, lat: p.lat, lng: p.lng, pop: p.pop })),
            mitt,
            zoom,
            vy,
            urvalsTak(zoom),
            REVEAL_SPREAD_CELL_PX,
            ram,
        ));
    }
    const kx = Math.cos((mitt.lat * Math.PI) / 180);
    const bästa: { id: string; d2: number; pop: boolean }[] = [];
    let sämst = -Infinity;
    let sämstIdx = -1;
    for (const p of punkter) {
        if (vy && !insideRevealView(p, mitt, zoom, vy, ram, lutning)) continue;
        const dx = kx * (p.lng - mitt.lng);
        const dy = p.lat - mitt.lat;
        const d2 = dx * dx + dy * dy;
        if (bästa.length < kandidater) {
            bästa.push({ id: p.id, d2, pop: p.pop });
            if (d2 > sämst) { sämst = d2; sämstIdx = bästa.length - 1; }
        } else if (d2 < sämst) {
            bästa[sämstIdx] = { id: p.id, d2, pop: p.pop };
            sämst = -Infinity;
            for (let j = 0; j < bästa.length; j++) {
                if (bästa[j].d2 > sämst) { sämst = bästa[j].d2; sämstIdx = j; }
            }
        }
    }
    bästa.sort((a, b) => (Number(b.pop) - Number(a.pop)) || (a.d2 - b.d2));
    return new Set(bästa.slice(0, urvalsTak(zoom)).map(k => k.id));
}

export interface PrickProps {
    /** Representantens id - samma som brickans, trycket öppnar platsen. */
    id: string;
    /** Kategorins färg (webbens nål-prick). ASCII-namn: läses av kartans
     *  uttryck i den native kartan, som alla andra lagerfält. */
    farg: string;
    past: boolean;
    antal: number;
}

type Brickor = GeoJSON.FeatureCollection<GeoJSON.Point, BrickProps>;

/**
 * BRICKORNA kring kartans mitt ur platserna (lib/kartlager.byggBrickor):
 * urvalet + de fasta + den valda. `mitt` null = kartan har inte rapporterat
 * sin vy än: då tänds bara de fasta, som på webben när utgångspunkten saknas.
 * `vy` = kartans storlek i pt, som sprider urvalet utzoomat (väljTända).
 * Liten samling (~50) - den är det enda som byts när man panorerar.
 */
export function väljBrickor(
    platser: Brickor,
    mitt: { lng: number; lat: number } | null,
    zoom: number,
    vy: Vy | null = null,
    lutning = 0,
): Brickor {
    const punkter: UrvalsPunkt[] = [];
    for (const f of platser.features) {
        const p = f.properties;
        if (p.fast || p.past) continue;
        const [lng, lat] = f.geometry.coordinates;
        punkter.push({ id: p.id, lng, lat, pop: p.pop });
    }
    const tända = mitt ? väljTända(punkter, mitt, zoom, vy, KARTANS_RAM, URVAL_KANDIDATER, lutning) : new Set<string>();
    return medSida({
        type: 'FeatureCollection',
        features: platser.features.filter(f => {
            const p = f.properties;
            return p.vald || (p.fast && !p.past) || tända.has(p.id);
        }),
    }, mitt, zoom, vy);
}

/**
 * Brickornas `side` (#262): var i bildens bredd spetsen står - mitten,
 * vänster eller höger del (kontraktets titleSide). Titellagren väljer
 * ordning på den så titeln växer mot mitten. Utan mitt eller vy får
 * brickorna ingen sida, och lagren den vanliga ordningen.
 */
export function medSida(fc: Brickor, mitt: { lng: number; lat: number } | null, zoom: number, vy: Vy | null): Brickor {
    if (!mitt || !vy) return fc;
    return {
        type: 'FeatureCollection',
        features: fc.features.map(f => medSidaEn(f, mitt, zoom, vy)),
    };
}

/** En brickas `side`, se medSida. */
export function medSidaEn(
    f: GeoJSON.Feature<GeoJSON.Point, BrickProps>,
    mitt: { lng: number; lat: number } | null,
    zoom: number,
    vy: Vy | null,
): GeoJSON.Feature<GeoJSON.Point, BrickProps> {
    if (!mitt || !vy) return f;
    const [lng, lat] = f.geometry.coordinates;
    const side = titleSide(revealViewOffset({ lng, lat }, mitt, zoom).dx, vy.width);
    return f.properties.side === side ? f : { ...f, properties: { ...f.properties, side } };
}

/**
 * MOLNHÅLETS brickor (webbens cloudHoverKeys + pickCloudRevealKeys, Josef
 * 13/11: "där man hovrar ... ska också visas de ... event som är över där
 * ... bara där molnen skingrar sig", och "även mobil"): de CLOUD_REVEAL_MAX
 * (10 sedan VADKUL#315, Josef 1/12: "de 10 närmsta där man är nu"; 5 i #261)
 * platserna NÄRMAST trycket inom hålets radie vid zoomen när man tryckte
 * (kartskärmen skickar den, så hålet står still när man sedan zoomar). Bara
 * avståndet räknas, aldrig populära först, och ligger hålet i havet tänds
 * ingenting - de närmaste långt bort tänds aldrig. Passerade platser är
 * prickar som på webben. Hålet finns på alla zoomar, med eller utan moln.
 *
 * `redan` = platserna som redan är brickor (urvalet kring mitten): de tar
 * sin plats bland de tio men ritas inte en gång till, så svaret är bara det
 * hålet LÄGGER TILL. Kartan ritar dem i en egen källa - ett tryck får aldrig
 * skicka om brickkällan (då tonar alla brickor in på nytt).
 */
export function väljHål(
    platser: Brickor,
    tryck: { lng: number; lat: number } | null,
    zoom: number,
    redan: ReadonlySet<string> = new Set(),
): Brickor {
    if (!tryck) return { type: 'FeatureCollection', features: [] };
    const levande = platser.features.filter(f => !f.properties.past);
    const nycklar = pickCloudRevealKeys(
        levande.map(f => ({ key: f.properties.id, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], pop: f.properties.pop })),
        tryck,
        zoom,
        CLOUD_REVEAL_RADIUS_PX,
        CLOUD_REVEAL_MAX,
    );
    // NÄRMAST FÖRST (VADKUL#315): i den ordningen poppar de fram (lib/halByte).
    const perId = new Map(levande.map(f => [f.properties.id, f]));
    const features: Brickor['features'] = [];
    for (const k of nycklar) {
        const f = perId.get(k);
        if (f && !redan.has(k)) features.push(f);
    }
    return { type: 'FeatureCollection', features };
}

/** De levande (ej passerade) platserna per id - hålets småkällor slår upp
 *  sina brickor här, även förra hålets som är på väg ut (VADKUL#315). */
export function levandePerId(platser: Brickor): ReadonlyMap<string, GeoJSON.Feature<GeoJSON.Point, BrickProps>> {
    const m = new Map<string, GeoJSON.Feature<GeoJSON.Point, BrickProps>>();
    for (const f of platser.features) if (!f.properties.past) m.set(f.properties.id, f);
    return m;
}

/**
 * PRICKARNA: en per plats, hela landet. Beror bara på platserna - inte på
 * mitten - så källan skickas inte om till kartan vid varje panorering; de
 * platser som just nu är brickor döljs i stället med prickFilter.
 */
export function byggPrickar(platser: Brickor): GeoJSON.FeatureCollection<GeoJSON.Point, PrickProps> {
    return {
        type: 'FeatureCollection',
        features: platser.features.map(f => ({
            type: 'Feature',
            geometry: f.geometry,
            properties: { id: f.properties.id, farg: f.properties.färg, past: f.properties.past, antal: f.properties.antal },
        })),
    };
}

/**
 * Nyckel för prickarnas synliga innehåll: plats-id, antal och "har varit".
 * Platserna byggs om varje minut (useNu) men prickarna ändras sällan -
 * kartan memoiserar prick-källan på nyckeln, så den native kartan inte får
 * tusentals punkter skickade varje minut. Färg och läge följer id:t.
 */
export function prickNyckel(platser: Brickor): string {
    let nyckel = '';
    for (const f of platser.features) {
        const p = f.properties;
        nyckel += `${p.id}:${p.antal}${p.past ? 'p' : ''},`;
    }
    return nyckel;
}

/** Etiketten när inga brickor finns - inget event har det id:t. */
export const INGEN_BRICKA = '__ingen-bricka__';

/**
 * Prick-lagrets filter: göm prickarna under brickorna. `match` med en
 * etikettlista (inte `in`) - fungerar i alla MapLibre Native-versioner.
 * Alltid ett filter, aldrig undefined: match kräver minst en etikett, och
 * ett filter som släpps helt rensas inte säkert i den native kartan.
 */
export function prickFilter(brickIds: readonly string[]): unknown[] {
    const unika = [...new Set(brickIds)];
    return ['match', ['get', 'id'], unika.length > 0 ? unika : [INGEN_BRICKA], false, true];
}
