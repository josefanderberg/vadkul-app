/**
 * Kartvalet i profilen (josefanderberg/VADKUL#459, Josef 16/12 2026: "kan du
 * göra så man har alternativ för vilka skyltar som man visar, och om man vill
 * ha väder och moln. så man kan bestämma det själv i profilen."). Port av
 * webbens apps/web/src/hooks/useKartVal.ts: vilka skylttyper som syns och om
 * vädret och molnen ritas över kartan.
 *
 * Reglerna (tolkningen av valet, växlingen, filtret som gömmer skylttyperna)
 * bor i kontraktets kartVal - SAMMA kod som webben, så en ändring görs i
 * huvudrepot och hämtas med `npm run kontrakt:sync`, aldrig här.
 *
 * Allt är på från början. Valet sparas på enheten (lagringen) och för
 * inloggade i users.kartval, som VINNER över enheten när kontot läses - samma
 * prioritet som kartfiltret (lib/filterContext). Ett val man hunnit göra
 * innan kontot svarat vinner över kontot.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { KARTVAL_FALT, KARTVAL_STANDARD, lasKartVal, type KartVal } from '@vadkul/kontrakt';
import { läsFält, sättFält } from '@/data/anvandare';
import { useKonto } from './kontoContext';
import { NYCKEL, useLagrad } from './lagring';

export interface KartValState {
    val: KartVal;
    ändra: (next: KartVal) => void;
    /** Enhetens val är läst. Moln och väder väntar på det, så de inte blinkar
     *  fram vid start för den som slagit av dem. */
    laddad: boolean;
}

const KartValContext = createContext<KartValState | null>(null);

export function KartValProvider({ children }: { children: ReactNode }) {
    const { användare } = useKonto();
    const [sparat, setSparat, laddad] = useLagrad<unknown>(NYCKEL.kartval, null);
    const rördRef = useRef(false);
    const val = useMemo(() => lasKartVal(sparat) ?? KARTVAL_STANDARD, [sparat]);

    // KONTOT VINNER vid inloggning: finns users.kartval skrivs det över
    // enhetens val; saknas fältet står enhetens kvar. En gång per uid.
    useEffect(() => {
        if (!användare) return;
        let aktiv = true;
        void läsFält(användare.uid).then(fält => {
            if (!aktiv || !fält || rördRef.current) return;
            const kontots = lasKartVal(fält[KARTVAL_FALT]);
            if (kontots) setSparat(kontots);
        }).catch(() => {});
        return () => { aktiv = false; };
        // setSparat är stabil (useLagrad).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [användare?.uid]);

    const uid = användare?.uid ?? null;
    const ändra = useCallback((next: KartVal) => {
        rördRef.current = true;
        setSparat(next);
        if (uid) void sättFält(uid, { [KARTVAL_FALT]: next }).catch(() => {});
    }, [uid, setSparat]);

    const state = useMemo(() => ({ val, ändra, laddad }), [val, ändra, laddad]);
    return <KartValContext.Provider value={state}>{children}</KartValContext.Provider>;
}

export function useKartVal(): KartValState {
    const ctx = useContext(KartValContext);
    if (!ctx) throw new Error('useKartVal utanför KartValProvider');
    return ctx;
}
