/**
 * Vädret i stadsplattans dagchip, symbol + "3°" PÅ SAMMA RAD SOM DAGEN, i liten stil
 * (josefanderberg/VADKUL#344, Josef 3/12: "dag och tempratur är på samma rad
 * igen. så tempratur behöver inte vara så stor"; stod på egen rad under dagen
 * i större stil 3/12, #342) - port av väder-spannet i webbens platta
 * (apps/web/src/app/(v2)/page.tsx, #202). Ändras webben ska kopian följa.
 * Vid dagbyte hoppar vädret DIREKT till den nya dagen (#344, Josef: "tempen
 * och den väderikonen kan ju bara direkt hoppa till dagen efter") -
 * dygnssvepet (#308) spelas bara över kartan.
 *
 * VÄDRET HÅLLER SIN PLATS VID ORTSBYTE (#221, Josef 13/11: "när temperaturen
 * ändras när man går till en annan stad. då försvinner allt. så söndag flyttas
 * snabbt mot mitten i några sekunder. kan du inte ha en placeholder"): medan
 * den nya ortens prognos hämtas ritas förra ortens väder nedtonat, och före
 * allra första svaret en OSYNLIG utfyllnad - dagchipet får aldrig byta bredd
 * under laddningen. Rita därför alltid texten, även när den inte ska synas,
 * och töm aldrig vädret medan en ny ort laddas.
 *
 * Egen vy bredvid dagen (inte nästlad i texten): genomskinligheten sitter då
 * på en riktig vy och gäller både symbolen och temperaturen på båda
 * plattformarna. Toningen är webbens 300 ms. Bara Animated, ingen ny
 * native-modul (OTA-säkert).
 *
 * SYMBOLEN, INTE EMOJIN (VADKUL#439, Josef 9/12: "jag vill inte ha några
 * emoji ikoner kvar någonstans"): kontraktets väderemoji översätts till en
 * systemsymbol i textens färg (lib/vaderIkon), lika hög som texten.
 */
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import type { CityWeather } from '@vadkul/kontrakt';
import { Ikon } from '@/components/Ikon';
import { väderOpacitet } from '@/lib/stadsVader';
import { väderIkon } from '@/lib/vaderIkon';

export function PlattVader({ väder, stil }: { väder: CityWeather; stil: StyleProp<TextStyle> }) {
    const mål = väderOpacitet(väder.state);
    const [opacitet] = useState(() => new Animated.Value(mål));
    useEffect(() => {
        const toning = Animated.timing(opacitet, { toValue: mål, duration: 300, useNativeDriver: true });
        toning.start();
        return () => toning.stop();
    }, [mål, opacitet]);

    // Marginalen hör till raden, färgen och storleken till symbolen.
    const { marginLeft, color, fontSize } = StyleSheet.flatten(stil) ?? {};
    return (
        // Skärmläsaren får vädret ur plattans egen text (lib/stadsVader
        // plattansLästext) - där läses det bara när det är ortens eget.
        <Animated.View
            style={[styles.rad, { marginLeft, opacity: opacitet }]}
            accessibilityElementsHidden
            importantForAccessibility="no"
        >
            <Ikon namn={väderIkon(väder.emoji)} storlek={fontSize ?? 12} färg={typeof color === 'string' ? color : '#ffffff'} />
            <Text style={[stil, styles.temp]} numberOfLines={1}>{väder.temp}</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    rad: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
    temp: { marginLeft: 3 },
});
