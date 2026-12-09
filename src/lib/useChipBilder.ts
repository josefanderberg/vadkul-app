/**
 * Chipen i titlarnas tidsrad (josefanderberg/VADKUL#446, lib/brickRad) som
 * kartans <Images> kan läsa. EAS Update tar högst 1000 bilder per
 * uppdatering, så tidschipen och klockslagen är bakade i två ARK
 * (scripts/baka-chip.mjs) - här klipps varje cell ut och sparas som PNG i
 * cachemappen, som brickornas emojier (lib/useEmojiBrickor). En fil som redan
 * finns från en tidigare start läses inte om. Mappen heter efter bakningen,
 * så en ny bakning börjar om och gamla mappar rensas.
 *
 * Tidsarket klipps direkt (idag behövs det); klockarket bara när kartan
 * visar en annan dag än idag (`medKlocka`) - de populära och de bästa i
 * bild får klockslaget som chip då. Chipen registreras i skala 2 (webbens
 * CHIP_PIXEL_RATIO), så de blir 17 pt höga som på webben. Gratis och den
 * genomskinliga bildplatsen är vanliga assets (CHIP_FASTA) och finns från
 * start; ett chip som inte klippts än syns inte i raden, texten gör det.
 */
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useRef, useState } from 'react';
import { CHIP_ARK, CHIP_BAKNING, CHIP_CELLER, CHIP_SKALA } from './chipBilder.generated';
import { avkodaPng, klipp, kodaPng } from './emojiBricka';

const MAPP = 'chip-';
type Ark = 'tid' | 'klocka';
export type ChipBild = { source: { uri: string; scale: number } };

let städat = false;
function mapp(): Directory {
    const dir = new Directory(Paths.cache, `${MAPP}${CHIP_BAKNING}`);
    if (!städat) {
        städat = true;
        try {
            for (const x of new Directory(Paths.cache).list()) {
                if (x instanceof Directory && x.name.startsWith(MAPP) && x.name !== dir.name) x.delete();
            }
        } catch {
            /* städningen är en artighet - nästa start försöker igen */
        }
    }
    dir.create({ intermediates: true, idempotent: true });
    return dir;
}

/** Filnamnet för ett chip-id: bara a-z, 0-9 och bindestreck. */
export function chipFil(id: string): string {
    return id.replace(/^chip:t:/, 'chip-').toLowerCase()
        .replace(/å/g, 'a').replace(/ä/g, 'a').replace(/ö/g, 'o')
        .replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '') + '.png';
}

/** Klipper ut arkets chip (de som saknas på disken) och ger deras file://. */
async function klippArk(ark: Ark): Promise<Record<string, ChipBild>> {
    const dir = mapp();
    const celler = Object.entries(CHIP_CELLER).filter(([, c]) => c[0] === ark);
    const ut: Record<string, ChipBild> = {};
    const saknas: typeof celler = [];
    for (const [id, cell] of celler) {
        const fil = new File(dir, chipFil(id));
        if (fil.exists) ut[id] = { source: { uri: fil.uri, scale: CHIP_SKALA } };
        else saknas.push([id, cell]);
    }
    if (saknas.length === 0) return ut;
    const asset = await Asset.fromModule(CHIP_ARK[ark]).downloadAsync();
    if (!asset.localUri) throw new Error(`ingen lokal fil för chiparket ${ark}`);
    const bild = avkodaPng(await new File(asset.localUri).bytes());
    for (const [id, [, x, y, w, h]] of saknas) {
        const fil = new File(dir, chipFil(id));
        const tmp = new File(dir, `${chipFil(id)}.tmp`);
        if (tmp.exists) tmp.delete();
        tmp.write(kodaPng(klipp(bild, x, y, w, h)));
        await tmp.move(fil);
        ut[id] = { source: { uri: fil.uri, scale: CHIP_SKALA } };
        // Släpp JS-tråden mellan chipen - klockarket har ~290.
        await new Promise(r => setTimeout(r, 0));
    }
    return ut;
}

export function useChipBilder(medKlocka: boolean): Readonly<Record<string, ChipBild>> {
    const [bilder, setBilder] = useState<Readonly<Record<string, ChipBild>>>({});
    // Varje ark klipps EN gång per montering, även när medKlocka växlar - två
    // körningar av samma ark hade skrivit samma filer samtidigt.
    const startade = useRef(new Set<Ark>());
    const monterad = useRef(true);
    useEffect(() => {
        monterad.current = true;
        return () => { monterad.current = false; };
    }, []);
    useEffect(() => {
        const behövs: Ark[] = medKlocka ? ['tid', 'klocka'] : ['tid'];
        for (const ark of behövs) {
            if (startade.current.has(ark)) continue;
            startade.current.add(ark);
            klippArk(ark)
                .then(nya => { if (monterad.current) setBilder(b => ({ ...b, ...nya })); })
                // Chipen uteblir - raden står som text; nästa montering försöker igen.
                .catch(() => { startade.current.delete(ark); });
        }
    }, [medKlocka]);
    return bilder;
}
