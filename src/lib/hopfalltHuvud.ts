/**
 * Eventkortets huvud FÄLLS IHOP när man scrollat ner till listan
 * (josefanderberg/VADKUL#382, Josef 8/12: "kan du göra så att eventkortet
 * foldar in det eventet man är inne på ... när man scrollat ner till alla
 * eventen i listan längst ner"). Webben låter hela eventinfon scrolla bort
 * och står kvar med toppraden (EventRsvpTopBar: symbolen + titeln på en rad
 * + svarsknapparna). Appens huvud ligger utanför scrollytan och stod kvar
 * helt - "det visar för mycket info". Ihopfällt göms härkomsten, tid/plats
 * och VÄRD/PRIS, och titeln krymper till en rad.
 *
 * INGET FÅR HOPPA (Josef 28/10, när huvudet gömdes vid toppraden:
 * "innehållet på eventkortet hoppar också upp"): huvudet krymper `distans`
 * pt och scrollytan växer lika mycket uppåt - i SAMMA rendering läggs en
 * lika hög distans överst i scrollinnehållet. Scrolläget står kvar, så allt
 * innehåll står pixelstilla på skärmen och bara det som låg ovanför
 * kanten blir synligt. Distansen ligger alltid ovanför det synliga:
 * ihopfällningen kräver att man scrollat längre än den.
 *
 * KOORDINATERNA: med distansen ligger listan `distans` längre ner i
 * innehållet, men scrollytans överkant har flyttat lika mycket uppåt -
 * listans plats på skärmen är densamma. Regeln jämför därför det råa
 * scrolläget med listans plats UTAN distansen (`utfälldY`), i båda lägena,
 * och fladdrar inte när den fäller. Ren logik så den kan testas.
 */

/** Den ihopfällda titelradens fasta höjd (pt) - distansen räknas på den. */
export const HOPFÄLLD_TITEL_H = 36;

/** Marginal (pt) mot fladder vid gränsen: huvudet fälls ut först när
 *  listans topp ligger så här långt under fällgränsen igen. */
export const FÄLL_MARGINAL = 24;

/**
 * Hur mycket huvudet krymper: höjden på det som göms (härkomstraden och
 * titel + tid/plats + VÄRD/PRIS) minus den ihopfällda titelraden.
 */
export function fällDistans(gömt: { härkomst: number; detalj: number }): number {
    // Inte avrundat: distansen ska vara exakt lika hög som det huvudet
    // tappar, annars rör sig innehållet en bråkdel när huvudet fälls.
    return Math.max(0, gömt.härkomst + gömt.detalj - HOPFÄLLD_TITEL_H);
}

/** Listans topp i utfällda koordinater: layoutens y minus distansen som
 *  låg överst i innehållet när den mättes. */
export function utfälldY(layoutY: number, distansIInnehållet: number): number {
    return layoutY - distansIInnehållet;
}

/**
 * Ska huvudet vara ihopfällt? Det fälls ihop när listans topp når
 * underkanten av det som är klistrat överst i scrollytan (`överkant` =
 * svarsradens topprad) - samma ögonblick som listans flikrad fastnar där,
 * så flikraden står still när huvudet fälls. Ut igen när listans topp är
 * FÄLL_MARGINAL under gränsen. Aldrig när innehållet ovanför listan är så
 * kort att distansen skulle synas, eller när det inte finns något att fälla.
 */
export function huvudHopfällt({ scrollY, listY, överkant, distans, nu }: {
    /** Scrollytans råa scrolläge. */
    scrollY: number;
    /** Listans topp i utfällda koordinater (utfälldY), null = ingen lista. */
    listY: number | null;
    /** Höjden på toppraden som ligger klistrad överst i scrollytan. */
    överkant: number;
    /** fällDistans - hur mycket huvudet krymper. */
    distans: number;
    /** Är huvudet ihopfällt just nu? */
    nu: boolean;
}): boolean {
    if (listY === null || distans <= 0) return false;
    const gräns = listY - överkant;
    // Ihopfällt får scrolläget aldrig gå under distansen - då syns den.
    if (gräns - FÄLL_MARGINAL < distans) return false;
    return scrollY >= (nu ? gräns - FÄLL_MARGINAL : gräns);
}
