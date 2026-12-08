/**
 * EVENTETS ELLER KATEGORINS SYMBOL som egen ikon i stället för emoji
 * (josefanderberg/VADKUL#371, Josef 8/12 2026: "skitbra ikoner. ha dem nu
 * istället. byt på både app och web" och "byt dem i alla kategorier och
 * framför titeln på eventen på alla sidor"). Port av webbens
 * apps/web/src/components/ui/EventSymbol.tsx: samma ikon som kartans bricka
 * visar - emojins egen, annars kategorins (lib/symbol). Finns ingen ikon
 * skrivs emojin som förut, i `textStyle`.
 *
 * Ikonerna är vita PNG:er (assets/ikoner/, bakade ur webbens former av
 * scripts/baka-brickor.mjs) som färgas med tintColor: appen har ingen
 * SVG-modul, och en ny native-modul går inte ut som OTA. Färgen är
 * kategorins om inget annat sägs - ge `färg` på färgade ytor (vit på en bild,
 * textens färg i ett valt chip).
 *
 * Bilden är React Natives egen Image: den kan stå i en rad OCH inuti en
 * <Text> (framför en titel som bryter rad).
 */
import { Image, Text, type ImageStyle, type StyleProp, type TextStyle } from 'react-native';
import { IKON_KÄLLOR } from '@/lib/ikonBilder.generated';
import { kategoriFor } from '@/lib/kategorier';
import { symbolIkon } from '@/lib/symbol';

export function SymbolIkon({
    emoji,
    category,
    storlek = 18,
    färg,
    style,
    textStyle,
}: {
    /** Eventets (eller kategorins) emoji - väljer ikonen, och är reserven. */
    emoji?: string | null;
    /** Kategorin: reservikonen och färgen. */
    category?: string | null;
    /** Ikonens sida i pt. */
    storlek?: number;
    /** Ikonens färg. Utelämnad = kategorins. */
    färg?: string;
    style?: StyleProp<ImageStyle>;
    /** Stilen för emojin när ikon saknas. */
    textStyle?: StyleProp<TextStyle>;
}) {
    const namn = symbolIkon(emoji, category);
    const källa = namn ? IKON_KÄLLOR[namn] : undefined;
    if (!källa) return <Text style={textStyle}>{emoji ?? ''}</Text>;
    return (
        <Image
            source={källa}
            accessible={false}
            style={[{ width: storlek, height: storlek, tintColor: färg ?? kategoriFor(String(category ?? '')).hex }, style]}
        />
    );
}
