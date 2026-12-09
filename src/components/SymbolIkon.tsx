/**
 * EVENTETS ELLER KATEGORINS SYMBOL som egen ikon i stället för emoji
 * (josefanderberg/VADKUL#371, Josef 8/12 2026: "skitbra ikoner. ha dem nu
 * istället. byt på både app och web" och "byt dem i alla kategorier och
 * framför titeln på eventen på alla sidor"). Port av webbens
 * apps/web/src/components/ui/EventSymbol.tsx: samma ikon som kartans bricka
 * visar - emojins egen, annars kategorins, annars Övrigts (lib/symbol).
 * Emojin skrivs aldrig (VADKUL#439, Josef 9/12: "jag vill inte ha några emoji
 * ikoner kvar någonstans") - `textStyle` finns kvar för anroparnas skull men
 * används inte.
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
import { Image, type ImageStyle, type StyleProp, type TextStyle } from 'react-native';
import { IKON_KÄLLOR } from '@/lib/ikonBilder.generated';
import { kategoriFor } from '@/lib/kategorier';
import { RESERV_IKON, symbolIkon } from '@/lib/symbol';

export function SymbolIkon({
    emoji,
    category,
    storlek = 18,
    färg,
    style,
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
    /** Används inte längre: emojin skrivs aldrig (VADKUL#439). */
    textStyle?: StyleProp<TextStyle>;
}) {
    const källa = IKON_KÄLLOR[symbolIkon(emoji, category)] ?? IKON_KÄLLOR[RESERV_IKON];
    if (!källa) return null;
    return (
        <Image
            source={källa}
            accessible={false}
            style={[{ width: storlek, height: storlek, tintColor: färg ?? kategoriFor(String(category ?? '')).hex }, style]}
        />
    );
}
