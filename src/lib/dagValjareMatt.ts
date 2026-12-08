/**
 * Dagväljarens mått (components/DagValjare) på ett ställe, så att guide-
 * knappen (lib/guideKnapp, josefanderberg/VADKUL#384) vet var plattan och
 * + står och kan ställa sig bredvid dem. Ändras väljaren här följer knappen
 * med.
 */

/** Sidoknapparna = webbens h-14 w-14-cirklar (56 px). Josef 29/10: "den ska
 *  vara mer rund på sidorna ... sidoknapparna ska vara lite större som på
 *  webben", och + och ↺ "följdaktligen lika stora". */
export const DAG_KNAPP = 56;
/** Plattans insats runt pilarna. Plattan är DAG_KNAPP + 2 * DAG_INSATS hög
 *  och helt rund, så pilcirklarna blir koncentriska med plattans ändar. */
export const DAG_INSATS = 4;
/** Luft mellan + / ↺ och plattan under. */
export const DAG_KNAPP_LUFT = 10;
/** Väljarens avstånd från skärmens botten. */
export const DAG_BOTTEN = 72;
/** Mittkolumnen med dag- och veckoraden. */
export const DAG_RAD_BREDD = 210;

/** Plattans bredd: pil, mittkolumnen, pil och insatsen runt om. */
export const DAG_PLATTA_BREDD = 2 * DAG_INSATS + 2 * DAG_KNAPP + DAG_RAD_BREDD;
/** Plattans höjd. */
export const DAG_PLATTA_HÖJD = DAG_KNAPP + 2 * DAG_INSATS;
