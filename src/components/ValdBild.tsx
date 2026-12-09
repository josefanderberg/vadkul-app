/**
 * DEN VALDA BRICKAN STOR MED BILD (josefanderberg/VADKUL#418, Josef 9/12:
 * "Även valda med bild"). Port av webbens valda DOM-markör (.pin-photo,
 * .pin-cat och badge-count i apps/web/src/components/v2/V2Map.tsx, bilden i
 * v2MapSelectedInfo.ts): eventets bild fyller droppen, kategorimärket står nere
 * till vänster och "+N" uppe till höger. Droppen ritas av components/BildDroppe
 * (delad med bildbrickorna, #443), måtten bor i lib/valdBild (testade).
 *
 * En vanlig vy på kartan (MapLibre RN Marker) ovanpå den valda GL-brickan,
 * med spetsen på samma punkt: appens brickor är förbakade bilder, och ett
 * foto kan inte ritas in i dem utan en native-modul. Utan användbar bild ritas
 * ingenting - då står den valda GL-brickan kvar som förut. Droppen står i sin
 * stora storlek direkt (webbens #405) med kategorins färg och symbol medan
 * bilden laddar; miniatyren är platshållare (webbens #402).
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { BildDroppe } from './BildDroppe';
import { VALD_BILD_S, VALD_SPETS_LYFT, droppMått, valdBildKällor } from '@/lib/valdBild';

const MÅTT = droppMått(VALD_BILD_S);

export function ValdBild({
    lngLat,
    img,
    category,
    emoji,
    kvar,
    onPress,
}: {
    /** Den valda brickans koordinat (spetsen). */
    lngLat: LngLat;
    /** Eventets omslag (AppFeedEvent.img). */
    img?: string | null;
    category: string;
    emoji?: string | null;
    /** "+N" att bläddra till på platsen; 0 = ingen siffra. */
    kvar: number;
    /** Trycket på droppen - samma som ett tryck på den valda brickan. */
    onPress?: () => void;
}) {
    const källor = useMemo(() => valdBildKällor(img), [img]);
    if (!källor) return null;
    return (
        <Marker
            id="vald-bild"
            lngLat={lngLat}
            anchor="bottom"
            offset={[0, -VALD_SPETS_LYFT]}
            onPress={onPress}
        >
            <BildDroppe
                mått={MÅTT}
                bild={källor.bild}
                platshållare={källor.platshållare}
                category={category}
                emoji={emoji}
                antal={kvar}
                etikett="Valt event"
            />
        </Marker>
    );
}
