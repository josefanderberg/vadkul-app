/**
 * Vänväljaren för privata event (josefanderberg/VADKUL#461) - skapa-skärmen
 * och kortets "Bjud in vänner". Port av webbens
 * components/v2/PrivateInvitePicker.tsx. Läser vänlistan EN gång när den
 * visas (data/vanner), bara accepterade vänner - alla andra når eventet via
 * inbjudningslänken.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { hämtaMinaVänner } from '@/data/vanner';
import { MAX_INBJUDNA, ejInbjudnaVänner } from '@/lib/privatEvent';

const BLÅ = '#006aa7';
const GRÖN = '#16a34a';

type Vän = { uid: string; name: string | null; photoURL: string | null };

export function Avatar({ name, photoURL }: { name: string | null; photoURL?: string | null }) {
    return photoURL ? (
        <Image source={{ uri: photoURL }} style={styles.avatarBild} contentFit="cover" />
    ) : (
        <View style={styles.avatarYta}>
            <Text style={styles.avatarText}>{name ? name.trim().charAt(0).toUpperCase() : '?'}</Text>
        </View>
    );
}

export function VanValjare({
    uid,
    valda,
    onÄndra,
    redanInbjudna = [],
}: {
    uid: string;
    valda: Set<string>;
    onÄndra: (nästa: Set<string>) => void;
    redanInbjudna?: string[];
}) {
    const [vänner, setVänner] = useState<Vän[] | null>(null);
    useEffect(() => {
        let aktiv = true;
        void hämtaMinaVänner(uid).then(rader => {
            if (!aktiv) return;
            setVänner(rader
                .filter(r => r.status === 'accepted')
                .map(r => ({ uid: r.uid, name: r.name, photoURL: r.photoURL }))
                .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'sv')));
        });
        return () => { aktiv = false; };
    }, [uid]);

    if (vänner === null) return <Text style={styles.hjälp}>Hämtar dina vänner…</Text>;
    const rader = ejInbjudnaVänner(vänner, redanInbjudna, uid);
    if (rader.length === 0) {
        return (
            <Text style={styles.hjälp}>
                {vänner.length === 0
                    ? 'Du har inga vänner på VADKUL än. Dela inbjudningslänken i stället - den finns i eventkortet när eventet är skapat.'
                    : 'Alla dina vänner är redan bjudna.'}
            </Text>
        );
    }
    const plats = MAX_INBJUDNA - redanInbjudna.length;
    return (
        <View>
            {rader.map(v => {
                const på = valda.has(v.uid);
                return (
                    <Pressable
                        key={v.uid}
                        style={({ pressed }) => [styles.rad, på && styles.radPå, pressed && styles.tryckt]}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: på }}
                        onPress={() => {
                            const nästa = new Set(valda);
                            if (nästa.has(v.uid)) nästa.delete(v.uid);
                            else if (nästa.size < plats) nästa.add(v.uid);
                            onÄndra(nästa);
                        }}
                    >
                        <Avatar name={v.name} photoURL={v.photoURL} />
                        <Text style={styles.namn} numberOfLines={1}>{v.name ?? 'Vän'}</Text>
                        <View style={[styles.ruta, på && styles.rutaPå]}>
                            {på ? <Text style={styles.bock}>✓</Text> : null}
                        </View>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    hjälp: { fontSize: 12, color: '#64748b', lineHeight: 17 },
    rad: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 6, borderRadius: 12 },
    radPå: { backgroundColor: '#f0fdf4' },
    tryckt: { opacity: 0.8 },
    namn: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '600', color: '#334155' },
    ruta: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center' },
    rutaPå: { backgroundColor: GRÖN, borderColor: GRÖN },
    bock: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    avatarBild: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e2e8f0' },
    avatarYta: { width: 32, height: 32, borderRadius: 16, backgroundColor: BLÅ, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 13, fontWeight: '900', color: '#ffffff' },
});
