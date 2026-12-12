/**
 * MÄTARRUTAN (josefanderberg/VADKUL#454, dold felsökning - lib/felsokning).
 * Visas på kartan när "Visa mätare" är på i felsökningspanelen:
 *  - JS: bildrutor per sekund på appens JS-tråd och det längsta stoppet den
 *    senaste sekunden (molnen, lutningen och allt kartskärmen räknar går där);
 *  - Karta: kartans rörelsehändelser per sekund medan den rör sig - MapLibre
 *    skickar en per ritad bildruta, så den sjunker när huvudtråden inte hinner;
 *  - minnet: JS-minnet (Hermes) och vad kartan håller jämfört med vad den visar.
 * Tar aldrig emot tryck.
 */
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { bildrutor, kartRörelser, kartTal } from '@/lib/felsokning';

type Hermes = { getInstrumentedStats?: () => Record<string, number> };

function jsMinneMB(): number | null {
    const h = (globalThis as { HermesInternal?: Hermes }).HermesInternal;
    const s = h?.getInstrumentedStats?.();
    const byte = s?.js_heapSize ?? s?.js_allocatedBytes;
    return typeof byte === 'number' ? Math.round(byte / 1e5) / 10 : null;
}

const RADER: readonly [string, string][] = [
    ['event', 'Event i minnet'],
    ['period', 'Event på dagen (hela landet)'],
    ['platser', 'Platser (hela landet)'],
    ['brickor', 'Brickor som visas'],
    ['bildbrickor', 'Bildbrickor'],
    ['bilder', 'Bilder i kartans register'],
];

export function MatarRuta({ topp }: { topp: number }) {
    const jsTider = useRef<number[]>([]);
    const [visa, setVisa] = useState<{ js: ReturnType<typeof bildrutor>; karta: ReturnType<typeof bildrutor>; minne: number | null; tal: [string, number][] } | null>(null);

    useEffect(() => {
        let aktiv = true;
        const ruta = () => {
            if (!aktiv) return;
            const t = jsTider.current;
            t.push(performance.now());
            if (t.length > 300) t.splice(0, t.length - 300);
            requestAnimationFrame(ruta);
        };
        requestAnimationFrame(ruta);
        const iv = setInterval(() => {
            const nuJs = performance.now();
            setVisa({
                js: bildrutor(jsTider.current, nuJs),
                karta: bildrutor(kartRörelser, Date.now()),
                minne: jsMinneMB(),
                tal: RADER.map(([k, namn]) => [namn, kartTal.get(k) ?? 0]),
            });
        }, 500);
        return () => {
            aktiv = false;
            clearInterval(iv);
        };
    }, []);

    if (!visa) return null;
    return (
        <View pointerEvents="none" style={[styles.ruta, { top: topp }]}>
            <Text style={styles.stor}>
                JS {visa.js.perSekund}/s · stopp {visa.js.längstaMs} ms
            </Text>
            <Text style={styles.stor}>
                Karta {visa.karta.perSekund}/s{visa.karta.perSekund === 0 ? ' (står still)' : ` · glapp ${visa.karta.längstaMs} ms`}
            </Text>
            {visa.minne != null ? <Text style={styles.rad}>JS-minne {visa.minne} MB</Text> : null}
            {visa.tal.map(([namn, v]) => (
                <Text key={namn} style={styles.rad}>{namn}: {v}</Text>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    ruta: {
        position: 'absolute',
        left: 8,
        padding: 8,
        borderRadius: 8,
        backgroundColor: 'rgba(15,23,42,0.82)',
        maxWidth: 260,
    },
    stor: { color: '#fde047', fontSize: 13, fontWeight: '800' },
    rad: { color: '#e2e8f0', fontSize: 11, fontWeight: '600' },
});
