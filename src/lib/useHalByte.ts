/**
 * Driver molnhålets byte en och en (josefanderberg/VADKUL#315, lib/halByte -
 * webbens applyCloudHole i apps/web/src/components/v2/V2Map.tsx).
 *
 * `mål` = hålets brickor närmast först (lib/kartUrval.väljHål). Ändras målet
 * för att trycket flyttats (`tryck` är ett nytt objekt) byts brickorna i steg
 * om HÅL_STEG_MS; ändras det av något annat (ny data, urvalet kring mitten,
 * minskad rörelse i systemet) byts det direkt.
 *
 * `byter` är sant under bytet - då göms hålets titlar och tonas in när alla
 * brickor står på plats (en titel ska inte stå där brickan ännu inte poppat).
 * `inblandade` = allt som är med i bytet (förra hålet + det nya) så länge det
 * pågår, annars det nya: prickfiltret och molnens utglesning läser den, så de
 * ändras vid bytets början och slut - inte i varje steg.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { hålDirekt, HÅL_STEG_MS, planeraHålByte, stegaHål, TOMT_HÅL, type HålLäge } from './halByte';

const SKILJE = '\u0000';

export function useHålByte(
    mål: readonly string[],
    tryck: object | null,
): { platser: readonly (string | null)[]; byter: boolean; inblandade: readonly string[] } {
    const [läge, setLäge] = useState<HålLäge>(TOMT_HÅL);
    const [byter, setByter] = useState(false);
    const [inblandade, setInblandade] = useState<readonly string[]>([]);
    const lägeRef = useRef<HålLäge>(TOMT_HÅL);
    const sätt = (nytt: HålLäge) => {
        lägeRef.current = nytt;
        setLäge(nytt);
    };
    const förraMål = useRef('');
    const förraTryck = useRef<object | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const stilla = useMinskadRörelse();
    // Målet som en sträng (effekten jämför värden, inte arrayens identitet).
    const målNyckel = mål.join(SKILJE);

    useEffect(() => {
        const nyttTryck = tryck !== förraTryck.current;
        förraTryck.current = tryck;
        if (målNyckel === förraMål.current) return;
        förraMål.current = målNyckel;
        const nu = målNyckel === '' ? [] : målNyckel.split(SKILJE);
        if (timer.current != null) {
            clearTimeout(timer.current);
            timer.current = null;
        }
        if (!nyttTryck || stilla) {
            sätt(hålDirekt(lägeRef.current, nu));
            setByter(false);
            setInblandade(nu);
            return;
        }
        const steg = planeraHålByte(lägeRef.current, nu);
        if (steg.length === 0) {
            setByter(false);
            setInblandade(nu);
            return;
        }
        setInblandade([...new Set([...lägeRef.current.ordning, ...nu])]);
        setByter(true);
        let i = 0;
        const kör = () => {
            timer.current = null;
            sätt(stegaHål(lägeRef.current, steg[i++]));
            if (i < steg.length) {
                timer.current = setTimeout(kör, HÅL_STEG_MS);
                return;
            }
            // Sista brickan har poppat: titlarna fram, förra hålet släpps.
            timer.current = setTimeout(() => {
                timer.current = null;
                setByter(false);
                setInblandade(nu);
            }, HÅL_STEG_MS);
        };
        kör(); // första brickan direkt
    }, [målNyckel, tryck, stilla]);

    useEffect(() => () => {
        if (timer.current != null) clearTimeout(timer.current);
    }, []);

    return { platser: läge.platser, byter, inblandade };
}

/** Minskad rörelse i systemet (samma källa som molnens, components/KartMoln). */
function useMinskadRörelse(): boolean {
    const [på, setPå] = useState(false);
    useEffect(() => {
        let aktiv = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then(v => { if (aktiv) setPå(v); })
            .catch(() => { /* okänt = full rörelse */ });
        const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setPå);
        return () => {
            aktiv = false;
            sub.remove();
        };
    }, []);
    return på;
}
