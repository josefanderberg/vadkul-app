/**
 * Systemsymboler i stället för emojier för tid, plats, pris och profil (Josef
 * 28/10: "jag tycker inte om emoji för platser och tid. det blir för många
 * sådana emoji ikoner. även profilknappen ... ha vanlig symbol bara").
 * SF Symbols på iOS, Material Symbols på Android (expo-symbols - finns i
 * bygget sedan MVP:n, ingen ny native-modul). Eventens och kategoriernas
 * symboler ritar components/SymbolIkon (VADKUL#371); sedan VADKUL#439 står
 * ingen emoji kvar i gränssnittet - allt annat ritas här.
 *
 * Symbolen är en View, inte text - den kan inte stå inuti en <Text>. Lägg den
 * bredvid texten i en rad (flexDirection: 'row', alignItems: 'center').
 */
import type { StyleProp, ViewStyle } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

const SYMBOLER = {
    tid: { ios: 'clock', android: 'schedule' },
    plats: { ios: 'mappin', android: 'location_on' },
    profil: { ios: 'person.fill', android: 'person' },
    pris: { ios: 'ticket', android: 'confirmation_number' },
    /** Hitta hit - vägbeskrivning i kartappen (josefanderberg/VADKUL#306). */
    vag: { ios: 'location.fill', android: 'directions' },
    /** Sökningen som kartfilter - brickan under plattan (josefanderberg/VADKUL#349). */
    sok: { ios: 'magnifyingglass', android: 'search' },
    /** Tillbaka till där du är - knappen vid plattan (josefanderberg/VADKUL#380). */
    minPlats: { ios: 'location.fill', android: 'my_location' },
    // ── INGA EMOJIS KVAR (josefanderberg/VADKUL#439, Josef 9/12: "jag vill
    //    inte ha några emoji ikoner kvar någonstans, på varken webb eller
    //    app"). Webbens lucide-ikoner i samma roller (#387).
    /** Populära (webbens Flamma). Ritas i eldfärgen. */
    eld: { ios: 'flame.fill', android: 'local_fire_department' },
    /** Boost och stjärnor. Ritas i guld. */
    stjärna: { ios: 'star.fill', android: 'star' },
    /** Önskningar och "Skapat på VADKUL". */
    glitter: { ios: 'sparkles', android: 'auto_awesome' },
    notis: { ios: 'bell.fill', android: 'notifications' },
    redigera: { ios: 'pencil', android: 'edit' },
    radera: { ios: 'trash', android: 'delete' },
    /** Nästa-kapselns dagbyte. */
    kalender: { ios: 'calendar', android: 'calendar_today' },
    /** Tipsat av en VADKUL-användare. */
    tips: { ios: 'lightbulb.fill', android: 'lightbulb' },
    chatt: { ios: 'bubble.left.fill', android: 'chat_bubble' },
    lås: { ios: 'lock.fill', android: 'lock' },
    vänner: { ios: 'person.2.fill', android: 'group' },
    vinka: { ios: 'hand.wave.fill', android: 'waving_hand' },
    karta: { ios: 'map.fill', android: 'map' },
    nål: { ios: 'pin.fill', android: 'push_pin' },
    /** Boosten i stadens spotlight (förut 🚀). */
    synas: { ios: 'megaphone.fill', android: 'campaign' },
    // Vädret (kontraktets weatherEmoji -> lib/vaderIkon).
    sol: { ios: 'sun.max.fill', android: 'sunny' },
    måne: { ios: 'moon.fill', android: 'bedtime' },
    solOchMoln: { ios: 'cloud.sun.fill', android: 'partly_cloudy_day' },
    moln: { ios: 'cloud.fill', android: 'cloud' },
    skurar: { ios: 'cloud.sun.rain.fill', android: 'rainy_light' },
    åska: { ios: 'cloud.bolt.rain.fill', android: 'thunderstorm' },
    regn: { ios: 'cloud.rain.fill', android: 'rainy' },
    snö: { ios: 'snowflake', android: 'ac_unit' },
    snöfall: { ios: 'cloud.snow.fill', android: 'weather_snowy' },
    termometer: { ios: 'thermometer', android: 'thermostat' },
    /** Dagpillens pilar ovanför kortet (VADKUL#444, webbens ChevronLeft/Right). */
    vänster: { ios: 'chevron.left', android: 'chevron_left' },
    höger: { ios: 'chevron.right', android: 'chevron_right' },
    /** Skyltarna i profilens "Kartan visar" (VADKUL#459, webbens Signpost). */
    skylt: { ios: 'signpost.right.fill', android: 'signpost' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IkonNamn = keyof typeof SYMBOLER;

export function Ikon({
    namn,
    storlek = 13,
    färg = '#475569',
    style,
}: {
    namn: IkonNamn;
    storlek?: number;
    färg?: string;
    style?: StyleProp<ViewStyle>;
}) {
    return (
        <SymbolView
            name={SYMBOLER[namn]}
            size={storlek}
            tintColor={färg}
            weight="semibold"
            style={style}
            accessible={false}
        />
    );
}
