/**
 * Var guideknappen (?) står (josefanderberg/VADKUL#384, Josef 8/12 2026: "ha
 * den knappen längst ner åt höger över den andra infoknappen om kartan").
 * Infoknappen är kartans egen ⓘ (MapLibres attribution), som både på iOS och
 * Android sitter i nedre högra hörnet en bit innanför den säkra ytan.
 *
 * Rakt ovanför ⓘ hamnar knappen i höjd med dagväljarens platta. På en bred
 * telefon (iPhone Air, 420 pt) ryms den i glipan till höger om plattan; på en
 * smalare skulle den krocka. Därför prövas tre lägen i tur och ordning och det
 * första som inte krockar med plattan eller + vinner:
 *   A. rakt ovanför ⓘ (det Josef bad om)
 *   B. till vänster om ⓘ, under plattan
 *   C. i högerkanten ovanför plattan, bredvid +
 * Krockar alla (en smal Android med knappnavigering) blir det A ändå.
 */
import {
    DAG_BOTTEN,
    DAG_INSATS,
    DAG_KNAPP,
    DAG_KNAPP_LUFT,
    DAG_PLATTA_BREDD,
    DAG_PLATTA_HÖJD,
} from './dagValjareMatt';

/** Guideknappens diameter. Tryckytan är större (hitSlop i komponenten). */
export const GUIDE_KNAPP = 30;
/** Luften mellan knappen och ⓘ. */
const LUFT = 8;
/** Minsta luft mot plattan och + för att ett läge ska räknas som fritt. */
const FRIGÅNG = 3;
/** Minsta avstånd till skärmens högerkant. */
const KANT = 6;

/** Kartans ⓘ: marginalen från den säkra ytans hörn och knappens storlek.
 *  iOS: MLNMapViews standard (8, 8). Android: maplibre-react-natives
 *  standard (4 dp) plus systemets insatser, som här (MLRNMapView.onMapReady). */
export const ATTRIBUTION = {
    ios: { marginal: 8, storlek: 24 },
    android: { marginal: 4, storlek: 24 },
} as const;

export type Plattform = keyof typeof ATTRIBUTION;

/** En ruta räknad från skärmens nederkant: x från vänster, y uppåt. */
interface Yta {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
}

export interface GuideKnappLäge {
    right: number;
    bottom: number;
    /** Vilket läge som valdes, för testerna. */
    läge: 'ovanför' | 'bredvid' | 'högerkanten';
}

/** Dagväljarens platta och + (components/DagValjare), räknade från nederkanten. */
export function dagväljarensYtor(bredd: number): Yta[] {
    const plattaX0 = (bredd - DAG_PLATTA_BREDD) / 2;
    const plattaX1 = plattaX0 + DAG_PLATTA_BREDD;
    const plattaY1 = DAG_BOTTEN + DAG_PLATTA_HÖJD;
    const skapaY0 = plattaY1 + DAG_KNAPP_LUFT;
    return [
        { x0: plattaX0, x1: plattaX1, y0: DAG_BOTTEN, y1: plattaY1 },
        { x0: plattaX1 - DAG_INSATS - DAG_KNAPP, x1: plattaX1 - DAG_INSATS, y0: skapaY0, y1: skapaY0 + DAG_KNAPP },
    ];
}

function krockar(a: Yta, b: Yta): boolean {
    return a.x0 < b.x1 + FRIGÅNG && b.x0 < a.x1 + FRIGÅNG && a.y0 < b.y1 + FRIGÅNG && b.y0 < a.y1 + FRIGÅNG;
}

export function guideKnappLäge({
    bredd,
    bottenInsats,
    plattform,
}: {
    bredd: number;
    bottenInsats: number;
    plattform: Plattform;
}): GuideKnappLäge {
    const { marginal, storlek } = ATTRIBUTION[plattform];
    const k = GUIDE_KNAPP;
    // Mitt för ⓘ i sidled (A, C) resp. i höjdled (B). Knappen är större än ⓘ,
    // så i sidled hålls den ändå minst KANT från skärmens kant.
    const iLodrätt = Math.max(KANT, marginal + (storlek - k) / 2);
    const iBotten = bottenInsats + marginal;
    const lägen: GuideKnappLäge[] = [
        { right: iLodrätt, bottom: iBotten + storlek + LUFT, läge: 'ovanför' },
        { right: marginal + storlek + LUFT, bottom: iBotten + (storlek - k) / 2, läge: 'bredvid' },
        { right: iLodrätt, bottom: DAG_BOTTEN + DAG_PLATTA_HÖJD + LUFT, läge: 'högerkanten' },
    ];
    const ytor = dagväljarensYtor(bredd);
    const fritt = lägen.find(l => {
        const knapp: Yta = { x0: bredd - l.right - k, x1: bredd - l.right, y0: l.bottom, y1: l.bottom + k };
        return !ytor.some(y => krockar(knapp, y));
    });
    return fritt ?? lägen[0];
}
