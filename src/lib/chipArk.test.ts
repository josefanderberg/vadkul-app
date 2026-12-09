import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { avkodaPng, klipp } from './emojiBricka';
import { CHIP_TEXTER } from './chipTexter.generated';

// chipBilder.generated har require av bilder och går inte att läsa i vitest -
// cellerna läses ur filens text i stället.
const genererad = readFileSync(new URL('./chipBilder.generated.ts', import.meta.url), 'utf8');
const celler = [...genererad.matchAll(/"(chip:t:[^"]+)": \['(tid|klocka)', (\d+), (\d+), (\d+), (\d+)\]/g)]
    .map(m => ({ id: m[1], ark: m[2] as 'tid' | 'klocka', x: +m[3], y: +m[4], w: +m[5], h: +m[6] }));
const ark = {
    tid: avkodaPng(new Uint8Array(readFileSync(new URL('../../assets/chip/chipark-tid.png', import.meta.url)))),
    klocka: avkodaPng(new Uint8Array(readFileSync(new URL('../../assets/chip/chipark-klocka.png', import.meta.url)))),
};

describe('chipens ark (VADKUL#446, högst 1000 bilder per EAS-uppdatering)', () => {
    it('varje chiptext har en cell, och inga andra', () => {
        expect(celler.map(c => c.id.replace('chip:t:', '')).sort()).toEqual([...CHIP_TEXTER].sort());
    });
    it('cellerna ligger inom sitt ark och är 17 pt (34 px) höga', () => {
        for (const c of celler) {
            expect(c.x + c.w, c.id).toBeLessThanOrEqual(ark[c.ark].bredd);
            expect(c.y + c.h, c.id).toBeLessThanOrEqual(ark[c.ark].höjd);
            expect(c.h, c.id).toBe(34);
        }
    });
    it('ett utklippt chip är ifyllt i mitten (gult) och inte tomt', () => {
        const c = celler.find(x => x.id === 'chip:t:om 45 min')!;
        const bild = klipp(ark[c.ark], c.x, c.y, c.w, c.h);
        // En pixel nära vänsterkanten i mitten av höjden: chipets gula botten.
        const i = (Math.floor(c.h / 2) * bild.bredd + 4) * 4;
        expect(bild.data[i + 3]).toBeGreaterThan(200);
        expect(bild.data[i]).toBeGreaterThan(200);
        expect(bild.data[i + 1]).toBeGreaterThan(180);
    });
});
