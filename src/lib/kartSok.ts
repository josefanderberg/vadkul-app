/**
 * SÖKNINGEN SOM KARTFILTER (josefanderberg/VADKUL#349, Josef 6/12: "om jag
 * tar ner sökrutan för att klicka runt på de olika eventen med lucia, då
 * försvinner ju sökningen ... Det får ju bli som när man har valt en
 * kategori"). Termen från sökskärmen ligger kvar när skärmen stängs: kartan
 * visar bara träffarna och FilterBricka visar "🔍 lucia ✕" under plattan.
 *
 * Port av webbens searchFilteredEvents + matchesFilter i
 * apps/web/src/app/(v2)/page.tsx, med kontraktets sökregler (lib/sok):
 *  - ett ortnamn i texten ("jazz göteborg") begränsar till ortcirkeln,
 *  - en text som BARA är kategoriord ("konst") ersätter chipsen och 🔥 med
 *    de kategorierna (opt-in-källorna gäller som förut), annars gäller
 *    kartfiltret som vanligt,
 *  - textmatchningen är filterSearchMatches - samma mängd som söklistan, så
 *    rena länkträffar (UUID-bruset) bara följer med när inget annat träffar.
 * Som på webben går sökningen över ALLA dagar - dagen gäller inte träffarna.
 */
import { filterSearchMatches, type AppFeedEvent } from '@vadkul/kontrakt';
import { matcharFilter, type KartFilter } from './kartFilter';
import { normalizeSearchQuery, parseCategoryQuery, splitCityFromQuery, withinCitySearch } from './sok';

/** Kartans träffar för söktermen, eller null utan sökning (tom/blank term). */
export function kartansSökträffar<T extends AppFeedEvent>(
    events: readonly T[],
    sökord: string,
    filter: KartFilter,
): T[] | null {
    const q = normalizeSearchQuery(sökord);
    if (!q) return null;
    const { city, text } = splitCityFromQuery(q);
    const kategorier = parseCategoryQuery(text);
    const kategoriSök = kategorier.size > 0;
    const f: KartFilter = kategoriSök
        ? { kategorier, populärt: false, källa: null, optIn: filter.optIn }
        : filter;
    const underlag = events.filter(e => matcharFilter(e, f) && (!city || withinCitySearch(e, city)));
    return text && !kategoriSök ? filterSearchMatches(underlag, text) : underlag;
}
