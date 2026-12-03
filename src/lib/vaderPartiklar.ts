/**
 * Snön och regnet över kartan i appen (josefanderberg/VADKUL#308) - det
 * webben gör med CSS-animationen `map-precip-fall` i
 * apps/web/src/app/globals.css: varje partikel faller från strax ovanför
 * skärmen till strax under den, driver i sidled så mycket kontraktet säger och
 * börjar om. Vilka partiklar som finns (antal, storlek, fart, drift, täthet)
 * räknas av kontraktets weatherPrecip - SAMMA kod som webben. Här översätts en
 * partikel till den bana React Natives Animated spelar
 * (components/KartVader).
 *
 * Ren modul: inga React Native-API:er.
 */
import type { PrecipParticle } from '@vadkul/kontrakt';

/** Webbens -30px / +30px: partikeln startar ovanför skärmen och slutar under den. */
export const FALL_MARGINAL_PT = 30;

export interface PartikelBana {
    /** Var i fallet partikeln är när lagret tänds (0 = överkanten, nästan 1 = nästan nere). */
    startAndel: number;
    /** Ett helt fall uppifrån och ner, ms. */
    varaktighetMs: number;
    /** Lodrätt läge i pt vid fallets början och slut. */
    från: number;
    till: number;
}

/**
 * Banan för en partikel över en skärm som är `höjd` pt hög. Kontraktets
 * negativa `delay` betyder att partikeln redan är på väg när lagret tänds
 * (webbens animation-delay) - då börjar den så långt in i fallet.
 */
export function partikelBana(p: PrecipParticle, höjd: number): PartikelBana {
    const dur = p.dur > 0 ? p.dur : 1;
    const förskjutning = (-p.delay / dur) % 1;
    const startAndel = Number.isFinite(förskjutning) && förskjutning > 0 ? förskjutning : 0;
    return {
        startAndel: Math.min(0.999, startAndel),
        varaktighetMs: Math.round(dur * 1000),
        från: -FALL_MARGINAL_PT,
        till: Math.max(0, höjd) + FALL_MARGINAL_PT,
    };
}
