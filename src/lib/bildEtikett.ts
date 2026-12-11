/**
 * BILDBRICKANS ETIKETT MED CHIPEN (josefanderberg/VADKUL#445, Josef 9/12:
 * "Ja, bygg dem"). Port av webbens bildbricksetikett i
 * apps/web/src/components/v2/v2MapLabel.ts: labelTimeLeft (#270), och
 * labelTimeWithInfo + labelInfoRow (#377/#383/#389/#414/#425). Under titeln
 * står en rad med tiden som GUL CHIP ("om 45 min", "pågår"; på andra dagar
 * klockslaget "19:00"), Gratis som GRÖN CHIP och sedan "Arrangör · pris".
 *
 * På webben är chipen bilder i GL-etikettens text. I appen ritas etiketten i
 * bildbrickans egen vy (components/BildBricka) under spetsen, och en
 * krockyta i kartan (KartBrickor, källan events-bild) håller undan
 * grannarnas titlar - brickkällan rörs inte, och tiden räknas om i vyn varje
 * minut utan att något lager skickas om. Ren modul.
 */
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { normaliseraPris } from './skapaEvent';

/** Webbens LABEL_TIME_SOON_MS / LABEL_TIME_ONGOING_MS / LABEL_TIME_HORIZON_MS. */
const SNART_MS = 2 * 60 * 60_000;
const PÅGÅR_MS = 60 * 60_000;
const HORISONT_MS = 5 * 60 * 60_000;

/** Webbens chipfärger (CHIP_TIME_*, CHIP_FREE_*) och radens textfärg. */
export const CHIP_TID_BG = '#fde047';
export const CHIP_TID_BLÄCK = '#3f2d00';
export const CHIP_GRATIS_BG = '#16a34a';
export const CHIP_GRATIS_BLÄCK = '#ffffff';
export const CHIP_KANT = 'rgba(15,23,42,0.35)';
export const ETIKETT_RAD_FÄRG = '#e2e8f0';

/** Etikettens yta under spetsen (pt): krockytan i kartan har samma mått. */
export const BILDETIKETT_B = 160;
export const BILDETIKETT_H = 54;
/** Etikettens överkant under koordinaten (webbens text-offset 0,35 em). */
export const BILDETIKETT_TOPP = 4;

/** Webbens labelTimeLeft: "pågår", "nu", "om 45 min", "om 1 h 15" (snart),
 *  "om 3 h" (inte snart), annars null. */
export function tidKvar(e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime'>, nuMs: number): { text: string; snart: boolean } | null {
    if (e.hasSpecificTime === false) return null;
    const start = Date.parse(e.time);
    if (!Number.isFinite(start)) return null;
    const kvar = start - nuMs;
    if (kvar <= 0) return nuMs < start + PÅGÅR_MS ? { text: 'pågår', snart: true } : null;
    if (kvar > HORISONT_MS) return null;
    if (kvar > SNART_MS) return { text: `om ${Math.floor(kvar / 3_600_000)} h`, snart: false };
    // Fem minuters steg, avrundat nedåt: "om 45 min" stämmer tills 40 återstår.
    const min = Math.floor(kvar / 60_000 / 5) * 5;
    if (min < 5) return { text: 'nu', snart: true };
    if (min < 60) return { text: `om ${min} min`, snart: true };
    const rest = min % 60;
    return { text: rest ? `om ${Math.floor(min / 60)} h ${rest}` : `om ${Math.floor(min / 60)} h`, snart: true };
}

/** Webbens clockLabel: "19:00", tomt utan klockslag. */
export function klockslag(e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime'>): string {
    if (e.hasSpecificTime === false) return '';
    const t = new Date(e.time);
    if (Number.isNaN(t.getTime())) return '';
    return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

export interface BildRad {
    /** Tidschipet ("om 45 min", "pågår", "19:00"), tomt = inget. */
    chip: string;
    /** Gratis som grön chip. */
    gratis: boolean;
    /** Texten efter chipen: "Arrangör · pris" (priset bara när det inte är gratis). */
    efter: string;
}

/**
 * Webbens labelTimeWithInfo för en bildbricka (`big`): tidschipet när
 * eventet pågår eller börjar snart, annars klockslaget när det är öppet på
 * dagen (`öppenPåDagen`: populärt eller bland de bästa i bild - även idag
 * sedan VADKUL#449). Sedan Gratis och "Arrangör · pris". null = ingen rad.
 */
export function bildRad(
    e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime' | 'hostName' | 'price'>,
    nuMs: number,
    öppenPåDagen: boolean,
): BildRad | null {
    const tid = tidKvar(e, nuMs);
    const chip = tid?.snart ? tid.text : öppenPåDagen ? klockslag(e) : '';
    const värd = (e.hostName ?? '').replace(/\s+/g, ' ').trim();
    const pris = normaliseraPris(e.price) ?? '';
    const gratis = pris === 'Gratis';
    const efter = [värd, gratis ? '' : pris].filter(Boolean).join(' · ');
    if (!chip && !gratis && !efter) return null;
    return { chip, gratis, efter };
}
