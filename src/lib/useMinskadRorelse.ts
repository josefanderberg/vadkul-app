/**
 * Systemets "minska rörelse" som ett värde i React - appens motsvarighet till
 * webbens `prefers-reduced-motion`. Okänt (frågan misslyckades) räknas som
 * full rörelse. Används av vädret över kartan (components/KartVader,
 * lib/useVaderSvep); molnlagret frågar motorn direkt (components/KartMoln).
 */
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useMinskadRörelse(): boolean {
    const [minskad, setMinskad] = useState(false);
    useEffect(() => {
        let aktiv = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then(på => { if (aktiv) setMinskad(på); })
            .catch(() => { /* okänt = full rörelse */ });
        const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMinskad);
        return () => {
            aktiv = false;
            sub.remove();
        };
    }, []);
    return minskad;
}
