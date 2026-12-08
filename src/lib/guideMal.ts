/**
 * Knapparna guiden pekar på (josefanderberg/VADKUL#384). Varje knapp märks där
 * den ritas med `ref={guideMål('sök')}`, och guiden mäter den när steget visas
 * (herotagz gör samma sak med spaceTourTarget). Registret är modulens eget,
 * så knapparna i DagValjare och SokPill kan märkas utan att refs dras genom
 * kartskärmen.
 *
 * Callbackarna skapas en gång per id: samma funktion varje rendering, så React
 * inte nollar och sätter ref:en i onödan.
 */
import type { View } from 'react-native';
import type { GuideMålId, Rekt } from './guide';

const vyer = new Map<GuideMålId, View>();
const callbacks = new Map<GuideMålId, (v: View | null) => void>();

export function guideMål(id: GuideMålId): (v: View | null) => void {
    let cb = callbacks.get(id);
    if (!cb) {
        cb = (v: View | null) => {
            if (v) vyer.set(id, v);
            else vyer.delete(id);
        };
        callbacks.set(id, cb);
    }
    return cb;
}

/** Vyns ruta i fönstret, eller null om den inte är ritad eller saknar storlek. */
export function mätVy(v: View | null | undefined): Promise<Rekt | null> {
    if (!v) return Promise.resolve(null);
    return new Promise(resolve => {
        // Svarar inte mätningen (vyn hann försvinna) räknas knappen som osynlig.
        const vakt = setTimeout(() => resolve(null), 500);
        try {
            v.measureInWindow((x, y, w, h) => {
                clearTimeout(vakt);
                resolve(w > 0 && h > 0 ? { x, y, w, h } : null);
            });
        } catch {
            clearTimeout(vakt);
            resolve(null);
        }
    });
}

/** Knappens ruta i fönstret, eller null. */
export function mätMål(id: GuideMålId): Promise<Rekt | null> {
    return mätVy(vyer.get(id));
}
