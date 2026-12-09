/**
 * BILDBRICKAN (josefanderberg/VADKUL#443, Josef 9/12: "ser inga
 * bildeventmarkörer"). Appens del av webbens bildbrickor (#383/#389/#393/
 * #404/#407/#411): en tänd bricka vars event pågår eller börjar snart, eller
 * på en annan dag är populärt eller bland de bästa i bild, visar eventets
 * bild. Vilka det blir räknar lib/bildBrickor (testad).
 *
 * Som den valda (components/ValdBild, #418): en vy på kartan (MapLibre RN
 * Marker) ovanpå platsens vanliga GL-bricka, eftersom ett foto inte kan ritas
 * in i de förbakade brickorna utan en native-modul. Droppen är lika stor som
 * den valda symbolbrickan (webbens #404) och täcker GL-brickan; spetsen står
 * på dess spets. Grannarnas titlar viker undan för den via krockytorna i
 * components/KartBrickor (källan events-bild), och platsens egen titel hamnar
 * under spetsen. Trycket öppnar eventet vars bild syns.
 */
import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { memo, useMemo } from 'react';
import { BildDroppe } from './BildDroppe';
import { BILDBRICKA_MÅTT, BILDBRICKA_SPETS_LYFT, valdBildKällor } from '@/lib/valdBild';

export const BildBricka = memo(function BildBricka({
    nyckel,
    lngLat,
    img,
    category,
    emoji,
    antal,
    titel,
    onPress,
}: {
    /** Platsens brick-id - unikt per markör. */
    nyckel: string;
    lngLat: LngLat;
    img?: string | null;
    category: string;
    emoji?: string | null;
    /** Platsens antal event; "+N" visas från 2, som brickans egen badge. */
    antal: number;
    titel: string;
    onPress: () => void;
}) {
    const källor = useMemo(() => valdBildKällor(img), [img]);
    if (!källor) return null;
    return (
        <Marker
            id={`bild-${nyckel}`}
            lngLat={lngLat}
            anchor="bottom"
            offset={[0, -BILDBRICKA_SPETS_LYFT]}
            onPress={onPress}
        >
            <BildDroppe
                mått={BILDBRICKA_MÅTT}
                bild={källor.bild}
                platshållare={källor.platshållare}
                category={category}
                emoji={emoji}
                antal={antal > 1 ? antal : 0}
                etikett={titel}
            />
        </Marker>
    );
});
