/**
 * BILDSTAPELN I SÖKPILLEN (josefanderberg/VADKUL#312, port av webbens
 * apps/web/src/utils/searchPeek.ts från VADKUL#310). Ägarbeslut 1/12, Josef:
 * "den ska alltid visa bilder eventen som är under ... åt vänster i
 * fyrkanter" och samma kväll "de som har bilder. så när man klickar på sök
 * alltså de som visas i listan".
 *
 * Pillen uppe till höger på kartan (components/SokPill) visar bilderna på DE
 * ÖVERSTA EVENTEN MED BILD i listan som sökskärmen (src/app/sok.tsx) öppnar
 * med - samma lista, byggd med samma kod: flödet genom kartfiltret, inga
 * passerade, dagsektionerna från kartans dag med det närmaste först inom
 * dagen (`närmastPerDag` i lib/sok, från ens position annars staden).
 * Ändras sökskärmens lista utan sökord ska `sokListansOrdning` följa med.
 *
 * Bildlösa rader hoppas över (inga emoji-fyrkanter); ingen bild i listan =
 * tom stapel och pillen är bara "Sök". Serier (samma föreställning flera
 * dagar) delar ofta titel och bild - samma bild eller titel tas en gång.
 */
import type { LatLng } from '@vadkul/kontrakt';
import { närmastPerDag } from './sok';

export interface PillEvent {
    id: string;
    title?: string;
    time: string;
    lat: number;
    lng: number;
    img?: string;
}

export interface PillBild<T> {
    e: T;
    img: string;
}

/** Sökskärmens lista utan sökord (VADKUL#307) i radordning. `underlag` är
 *  redan genom kartfiltret; passerade tas bort här, som i sok.tsx. */
export function sokListansOrdning<T extends PillEvent>(
    underlag: readonly T[],
    opts: { från: LatLng; frånDag: number; nu: Date; harVarit: (e: T) => boolean },
): T[] {
    const kvar = underlag.filter(e => !opts.harVarit(e));
    return närmastPerDag(kvar, opts.från, Math.max(0, opts.frånDag), opts.nu).flatMap(s => s.data);
}

const titelNyckel = (t: string | undefined): string => (t ?? '').trim().toLowerCase();

/** De första `max` eventen i `ordning` som har en bild (http/https). */
export function listansBilder<T extends PillEvent>(ordning: readonly T[], max: number): PillBild<T>[] {
    if (max <= 0) return [];
    const sedda = new Set<string>();
    const seddaTitlar = new Set<string>();
    const ut: PillBild<T>[] = [];
    for (const e of ordning) {
        const img = e.img;
        if (!img || !/^https?:\/\//i.test(img) || sedda.has(img)) continue;
        const tk = titelNyckel(e.title);
        if (tk && seddaTitlar.has(tk)) continue;
        sedda.add(img);
        if (tk) seddaTitlar.add(tk);
        ut.push({ e, img });
        if (ut.length >= max) break;
    }
    return ut;
}
