/**
 * PRIVATA EVENTETS PANEL i kortet (josefanderberg/VADKUL#461). Port av
 * webbens components/v2/PrivateEventPanel.tsx: ersätter svarsraden och
 * chatten (de bor i publika samlingar) för ett privat event. Gästlistan med
 * svar, eget svar, och för värden inbjudan (vänner + länken), ta bort gäst
 * och gör gamla länken ogiltig. Gästen kan lämna.
 */
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { AppEvent } from '@/lib/appEvent';
import { useKonto } from '@/lib/kontoContext';
import { hämtaAnvändareLite, type UserLite } from '@/data/vanner';
import {
    bjudInGäster, bytInbjudningskod, lyssnaSvar, lämnaPrivatEvent, sättSvar, taBortGäst,
} from '@/data/privataEvent';
import { usePrivataEvent } from '@/api/useEvent';
import {
    PRIVATA_SVAR, SVAR_ETIKETT, gästlista, inbjudningslänk, svarSammanfattning, type PrivatSvar,
} from '@/lib/privatEvent';
import { Ikon } from '@/components/Ikon';
import { Avatar, VanValjare } from '@/components/VanValjare';

const BLÅ = '#006aa7';
const GRÖN = '#16a34a';

export function PrivatPanel({ event }: { event: AppEvent }) {
    const { användare } = useKonto();
    const minUid = användare?.uid ?? null;
    const docId = event.docId ?? '';
    const { koder } = usePrivataEvent();
    const kod = koder[docId];
    const ärVärd = !!minUid && event.hostUid === minUid;
    const inbjudna = useMemo(() => event.invitedUids ?? [], [event.invitedUids]);
    const [svar, setSvar] = useState<Record<string, PrivatSvar>>({});
    const [folk, setFolk] = useState<Record<string, UserLite>>({});
    const [väljer, setVäljer] = useState(false);
    const [attBjuda, setAttBjuda] = useState<Set<string>>(() => new Set());
    const [upptagen, setUpptagen] = useState(false);

    useEffect(() => (docId ? lyssnaSvar(docId, setSvar) : undefined), [docId]);

    const uidNyckel = [event.hostUid ?? '', ...inbjudna].join(',');
    useEffect(() => {
        let aktiv = true;
        const uids = uidNyckel.split(',').filter(Boolean);
        void Promise.all(uids.map(hämtaAnvändareLite)).then(rader => {
            if (aktiv) setFolk(Object.fromEntries(rader.map(r => [r.uid, r])));
        });
        return () => { aktiv = false; };
    }, [uidNyckel]);

    const rader = gästlista(event.hostUid, inbjudna, svar);
    const sammanfattning = svarSammanfattning(rader);
    const mitt = minUid ? svar[minUid] ?? null : null;

    const svara = (s: PrivatSvar) => {
        if (!minUid || !docId) return;
        const nästa = mitt === s ? null : s;
        setSvar(f => {
            const ut = { ...f };
            if (nästa) ut[minUid] = nästa; else delete ut[minUid];
            return ut;
        });
        sättSvar(docId, minUid, nästa).catch(() => Alert.alert('Kunde inte spara svaret', 'Försök igen.'));
    };

    const dela = () => {
        if (!kod) return;
        const url = inbjudningslänk(docId, kod);
        void Share.share({ title: event.title, message: `Du är bjuden till ${event.title} på VADKUL ${url}`, url });
    };

    const bjud = async () => {
        if (attBjuda.size === 0) return;
        setUpptagen(true);
        try {
            await bjudInGäster(docId, [...attBjuda]);
            setAttBjuda(new Set());
            setVäljer(false);
        } catch {
            Alert.alert('Kunde inte bjuda in', 'Försök igen.');
        } finally {
            setUpptagen(false);
        }
    };

    const taBort = (uid: string) => {
        const namn = folk[uid]?.name ?? 'gästen';
        Alert.alert(`Ta bort ${namn}?`, 'Personen försvinner från gästlistan och ser inte eventet längre.', [
            { text: 'Avbryt', style: 'cancel' },
            { text: 'Ta bort', style: 'destructive', onPress: () => { taBortGäst(docId, uid).catch(() => Alert.alert('Kunde inte ta bort gästen')); } },
        ]);
    };

    const bytLänk = () => {
        Alert.alert('Gör gamla länken ogiltig?', 'De som redan är med är kvar. Nya behöver den nya länken.', [
            { text: 'Avbryt', style: 'cancel' },
            { text: 'Ny länk', onPress: () => { bytInbjudningskod(docId).catch(() => Alert.alert('Kunde inte byta länk')); } },
        ]);
    };

    const lämna = () => {
        if (!minUid) return;
        Alert.alert('Lämna eventet?', 'Du ser det inte längre efteråt.', [
            { text: 'Avbryt', style: 'cancel' },
            { text: 'Lämna', style: 'destructive', onPress: () => { lämnaPrivatEvent(docId, minUid).catch(() => Alert.alert('Kunde inte lämna eventet')); } },
        ]);
    };

    return (
        <View style={styles.panel} accessibilityLabel="Privat event">
            <View style={styles.märke}>
                <Ikon namn="lås" storlek={13} färg={GRÖN} />
                <Text style={styles.märkeText}>Privat event - syns bara för gästlistan</Text>
            </View>

            {!ärVärd && minUid ? (
                <View style={styles.svarRad}>
                    {PRIVATA_SVAR.map(s => (
                        <Pressable
                            key={s}
                            style={({ pressed }) => [styles.svarKnapp, mitt === s && (s === 'kan-inte' ? styles.svarNej : styles.svarJa), pressed && styles.tryckt]}
                            onPress={() => svara(s)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: mitt === s }}
                        >
                            <Text style={[styles.svarText, mitt === s && styles.svarTextVald]} numberOfLines={1}>{SVAR_ETIKETT[s]}</Text>
                        </Pressable>
                    ))}
                </View>
            ) : null}

            <View style={styles.rubrikRad}>
                <Text style={styles.rubrik}>Gästlistan <Text style={styles.antal}>({rader.length})</Text></Text>
                {sammanfattning ? <Text style={styles.sammanfattning} numberOfLines={1}>{sammanfattning}</Text> : null}
            </View>
            {rader.map(r => {
                const p = folk[r.uid];
                return (
                    <View key={r.uid} style={styles.gäst}>
                        <Avatar name={p?.name ?? null} photoURL={p?.photoURL} />
                        <Text style={styles.gästNamn} numberOfLines={1}>
                            {p?.name ?? (p ? 'VADKUL-användare' : '…')}
                            {r.uid === minUid ? <Text style={styles.du}> (du)</Text> : null}
                        </Text>
                        <Text style={[styles.gästSvar, (r.ärVärd || r.svar === 'kommer') && styles.gästSvarJa]}>
                            {r.ärVärd ? 'Värd' : r.svar ? SVAR_ETIKETT[r.svar] : 'Inte svarat'}
                        </Text>
                        {ärVärd && !r.ärVärd ? (
                            <Pressable onPress={() => taBort(r.uid)} hitSlop={8} accessibilityLabel={`Ta bort ${p?.name ?? 'gästen'} från gästlistan`}>
                                <Text style={styles.kryss}>✕</Text>
                            </Pressable>
                        ) : null}
                    </View>
                );
            })}

            {ärVärd && minUid ? (
                <>
                    <View style={styles.knappRad}>
                        <Pressable style={({ pressed }) => [styles.knapp, styles.knappBlå, pressed && styles.tryckt]} onPress={() => setVäljer(v => !v)}>
                            <Ikon namn="vänner" storlek={14} färg="#ffffff" />
                            <Text style={styles.knappTextVit} numberOfLines={1}>Bjud in vänner</Text>
                        </Pressable>
                        <Pressable style={({ pressed }) => [styles.knapp, styles.knappRam, !kod && styles.av, pressed && styles.tryckt]} onPress={dela} disabled={!kod}>
                            <Text style={styles.knappText} numberOfLines={1}>Dela länk</Text>
                        </Pressable>
                    </View>
                    {väljer ? (
                        <View style={styles.väljare}>
                            <VanValjare uid={minUid} valda={attBjuda} onÄndra={setAttBjuda} redanInbjudna={inbjudna} />
                            {attBjuda.size > 0 ? (
                                <Pressable style={({ pressed }) => [styles.bjudKnapp, (pressed || upptagen) && styles.tryckt]} onPress={bjud} disabled={upptagen}>
                                    <Text style={styles.knappTextVit}>Bjud in {attBjuda.size}</Text>
                                </Pressable>
                            ) : null}
                        </View>
                    ) : null}
                    <Pressable onPress={bytLänk} hitSlop={6}>
                        <Text style={styles.litenLänk}>Gör gamla länken ogiltig</Text>
                    </Pressable>
                </>
            ) : null}

            {!ärVärd && minUid ? (
                <Pressable onPress={lämna} hitSlop={6}>
                    <Text style={styles.litenLänk}>Lämna eventet</Text>
                </Pressable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    panel: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 10 },
    märke: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    märkeText: { fontSize: 12, fontWeight: '700', color: '#475569' },
    svarRad: { flexDirection: 'row', gap: 8 },
    svarKnapp: { flex: 1, minWidth: 0, borderRadius: 999, paddingVertical: 9, alignItems: 'center', backgroundColor: '#f1f5f9' },
    svarJa: { backgroundColor: GRÖN },
    svarNej: { backgroundColor: '#334155' },
    svarText: { fontSize: 13, fontWeight: '800', color: '#334155' },
    svarTextVald: { color: '#ffffff' },
    rubrikRad: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
    rubrik: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
    antal: { fontWeight: '600', color: '#94a3b8' },
    sammanfattning: { flexShrink: 1, fontSize: 12, color: '#64748b' },
    gäst: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    gästNamn: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '600', color: '#334155' },
    du: { fontWeight: '400', color: '#94a3b8' },
    gästSvar: { fontSize: 12, fontWeight: '800', color: '#94a3b8' },
    gästSvarJa: { color: '#15803d' },
    kryss: { fontSize: 14, fontWeight: '800', color: '#cbd5e1', paddingHorizontal: 4 },
    knappRad: { flexDirection: 'row', gap: 8, marginTop: 2 },
    knapp: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 999, paddingVertical: 10 },
    knappBlå: { backgroundColor: BLÅ },
    knappRam: { borderWidth: 1, borderColor: '#cbd5e1' },
    av: { opacity: 0.4 },
    knappText: { fontSize: 13, fontWeight: '800', color: '#334155' },
    knappTextVit: { fontSize: 13, fontWeight: '800', color: '#ffffff' },
    väljare: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 14, padding: 8, gap: 6 },
    bjudKnapp: { alignSelf: 'flex-end', backgroundColor: GRÖN, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
    litenLänk: { fontSize: 11, fontWeight: '700', color: '#94a3b8' },
    tryckt: { opacity: 0.8 },
});
