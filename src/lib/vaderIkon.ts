/**
 * VÄDRET SOM SYMBOL, INTE EMOJI (josefanderberg/VADKUL#439, Josef 9/12 2026:
 * "jag vill inte ha några emoji ikoner kvar någonstans, på varken webb eller
 * app"). Kontraktets `weatherEmoji` (smhiWeather) bär fortfarande vädret som
 * emoji - det är SAMMA kod som webben och ändras inte här. Den här tabellen
 * översätter emojin till appens systemsymbol (components/Ikon) när plattan
 * ritar den. Webben gör samma översättning till lucide-ikoner.
 *
 * Ren modul så den går att testa.
 */
import type { IkonNamn } from '@/components/Ikon';

const VÄDER_IKON: Record<string, IkonNamn> = {
    '🌙': 'måne',
    '☀': 'sol',
    '🌤': 'solOchMoln',
    '⛅': 'solOchMoln',
    '🌥': 'moln',
    '☁': 'moln',
    '🌦': 'skurar',
    '⛈': 'åska',
    '🌧': 'regn',
    '❄': 'snö',
    '🌨': 'snöfall',
    '🌡': 'termometer',
};

/** Vädrets symbol ur kontraktets väderemoji. Okänd emoji = termometern
 *  (kontraktets egen reserv) - aldrig emojin. */
export function väderIkon(emoji: string): IkonNamn {
    return VÄDER_IKON[emoji.replace(/[️︎]/g, '')] ?? 'termometer';
}
