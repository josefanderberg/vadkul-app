/**
 * Frågan om statistik (VADKUL#478), en gång: när man varit på kartan en stund,
 * alltså aldrig i introt eller ovanpå platsfrågan. Inget svar = ingen
 * mätning. Ändras i Inställningar. Ritar inget själv.
 */
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { usePathname } from 'expo-router';
import { läsSamtycke, sättSamtycke } from '@/data/matning';

const VÄNTA_MS = 20_000;

export function SamtyckesFråga() {
    const påKartan = usePathname() === '/';
    useEffect(() => {
        if (!påKartan) return;
        let aktiv = true;
        const timer = setTimeout(() => {
            void läsSamtycke().then(svar => {
                if (!aktiv || svar !== null) return;
                Alert.alert(
                    'Får vi samla statistik?',
                    'Vi vill se vilka skärmar och funktioner som används, utan ditt namn eller din e-post. Allt fungerar även om du säger nej, och du kan ändra dig i Inställningar.',
                    [
                        { text: 'Nej tack', onPress: () => void sättSamtycke('nej') },
                        { text: 'Ja', onPress: () => void sättSamtycke('ja') },
                    ],
                );
            });
        }, VÄNTA_MS);
        return () => { aktiv = false; clearTimeout(timer); };
    }, [påKartan]);
    return null;
}
