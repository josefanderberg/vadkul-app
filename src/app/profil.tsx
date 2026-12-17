/**
 * Profil - webbens ProfilePanel: kontot (inloggning, "Om dig"), MINA EVENT
 * (sedan 11/10, webbens Mina event-sektion: en rad per sak man skapat via
 * lib/minaEvent, soptunnan raderar hela raden, pennan öppnar skapa-arket i
 * redigeringsläge), VÄNNER (sedan 11/10, webbens FriendsSection - förfrågningar,
 * vänlista med vännens kommande svar, integritetsreglaget;
 * components/VannerSektion), sparade event (hjärtat, sparat på enheten), "Visa även på
 * kartan" (Svenska kyrkan/PRO - opt-in-källorna, kart-ui 15/9), din stad och
 * - för inloggade - NOTISER (sedan 8/10, webbens två reglage): påminnelse 1 h
 * före sparade event är per ENHET (FCM-token, data/push) och veckans helgtips
 * är per KONTO (users.weeklyDigest, default på). Längst ner som på webben
 * (5/11): INSTÄLLNINGAR-mappen (components/Installningar - byt lösenord, min
 * stad, barn, villkoren och Radera konto, App Store 5.1.1), "Kartan startar
 * i", Om VADKUL och Logga ut som egen rad.
 *
 * HÅRD REGEL (CLAUDE.md): appen säljer ingenting - ingen boost, inga priser.
 */
import { SymbolIkon } from '@/components/SymbolIkon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { femTryck } from '@/lib/felsokning';
import { useQueryClient } from '@tanstack/react-query';
import type { AppFeedEvent } from '@vadkul/kontrakt';
import { glömAnvändarEvent, useAnvändarEvent, usePrivataEvent } from '@/api/useEvent';
import { EventRad } from '@/components/EventRad';
import { Ikon } from '@/components/Ikon';
import { Installningar } from '@/components/Installningar';
import { KartValSektion } from '@/components/KartValSektion';
import { VannerSektion } from '@/components/VannerSektion';
import { ärSerie } from '@/lib/anvandarEvent';
import { useFilter } from '@/lib/filterContext';
import { KONTON_PÅ } from '@/lib/funktioner';
import { isEventPast } from '@/lib/harVarit';
import { KÄLLOR } from '@/lib/kartFilter';
import { begärKartHopp } from '@/lib/kartHopp';
import { useKonto } from '@/lib/kontoContext';
import { minaEventRader } from '@/lib/minaEvent';
import { useRegionVal } from '@/lib/regionContext';
import { skapaFelKod } from '@/lib/skapaEvent';
import { useSparade } from '@/lib/sparadeContext';
import { useModalTopp } from '@/lib/useModalTopp';
import { läsFält, sättFält } from '@/data/anvandare';
import { raderaEgetEvent } from '@/data/egnaEvent';
import { raderaPrivatEvent } from '@/data/privataEvent';
import { pushTillstånd, slåAvPush, slåPåPush, type PushTillstånd } from '@/data/push';
import { Troféer } from '@/components/Trofeer';

/** Notisreglagen - bara för inloggade (påminnelsejobbet frågar kontots
 *  sparade event, helgtipset kontots stad). */
function Notiser({ uid, harStad }: { uid: string; harStad: boolean }) {
    const [push, setPush] = useState<PushTillstånd | null>(null);
    const [helgtips, setHelgtips] = useState(true);
    const [upptagen, setUpptagen] = useState(false);
    useEffect(() => {
        void pushTillstånd().then(setPush);
        void läsFält(uid).then(d => setHelgtips(d?.weeklyDigest !== false)).catch(() => {});
    }, [uid]);

    const växlaPush = async () => {
        if (upptagen) return;
        setUpptagen(true);
        try {
            if (push === 'på') {
                await slåAvPush(uid);
                setPush('ej-frågad');
            } else {
                const r = await slåPåPush(uid);
                if (r === 'nekad') {
                    setPush('nekad');
                    Alert.alert('Notiser är avstängda', 'Slå på notiser för VADKUL i telefonens inställningar.', [
                        { text: 'Inte nu', style: 'cancel' },
                        { text: 'Öppna inställningar', onPress: () => void Linking.openSettings() },
                    ]);
                } else if (r === 'fel') {
                    Alert.alert('Kunde inte slå på notiser', 'Försök igen om en stund.');
                } else {
                    setPush('på');
                }
            }
        } finally {
            setUpptagen(false);
        }
    };
    const växlaHelgtips = () => {
        const nästa = !helgtips;
        setHelgtips(nästa);
        sättFält(uid, { weeklyDigest: nästa }).catch(() => {
            setHelgtips(!nästa);
            Alert.alert('Kunde inte spara', 'Försök igen om en stund.');
        });
    };

    return (
        <>
            <Text style={styles.sektion}>Notiser</Text>
            <View style={styles.kort}>
                <View style={styles.växelRad}>
                    <Text style={[styles.växelText, styles.växelEtikett]}>Notiser på den här telefonen</Text>
                    <Switch value={push === 'på'} onValueChange={() => void växlaPush()} disabled={push === null || upptagen} />
                </View>
                <Text style={styles.kortHjalp}>Påminnelse en timme innan event du sparat med hjärtat.</Text>
                <View style={[styles.växelRad, styles.växelRadLuft]}>
                    <Text style={[styles.växelText, styles.växelEtikett]}>Veckans helgtips (torsdagar)</Text>
                    <Switch value={helgtips} onValueChange={växlaHelgtips} />
                </View>
                {!harStad ? (
                    <Text style={styles.kortHjalp}>Välj din stad under Redigera profil så vet vi vilka tips du ska få.</Text>
                ) : null}
            </View>
        </>
    );
}

/** "Version 1.1.2 · uppdatering 12/12 16:39" - vilken OTA som körs (VADKUL#454). */
function versionsText(): string {
    const version = Constants.expoConfig?.version ?? '';
    const när = Updates.createdAt;
    const upp = Updates.isEmbeddedLaunch || !när
        ? 'inbyggd'
        : `uppdatering ${när.getDate()}/${när.getMonth() + 1} ${String(när.getHours()).padStart(2, '0')}:${String(när.getMinutes()).padStart(2, '0')}`;
    return `Version ${version} · ${upp}`;
}

export default function ProfilScreen() {
    const modalTopp = useModalTopp();
    // Fem tryck på versionsraden öppnar felsökningen (VADKUL#454).
    const versionsTryck = useRef<number[]>([]);
    const tryckVersion = () => {
        const r = femTryck(versionsTryck.current, Date.now());
        versionsTryck.current = r.tider;
        // Rutten är ny: de genererade ruttyperna (.expo/types) kan sakna den.
        if (r.öppna) router.push('/felsokning' as Href);
    };
    const { plats, fromGps, manuell, valdStartstad } = useRegionVal();
    const { sparade, växla } = useSparade();
    const filter = useFilter();
    const konto = useKonto();
    const qc = useQueryClient();
    // Ett event härifrån öppnas PÅ KARTAN (webbens jumpToEvent: profilen
    // stängs och eventet väljs) - kortet får Nästa + listan under kortet.
    const öppna = (e: AppFeedEvent) => {
        begärKartHopp({ event: e });
        router.dismissTo('/');
    };

    // Mina event (webbens ProfilePanel-sektion): egna skapade event ur den
    // delade Firestore-listan, HOPGRUPPERADE till en rad per sak man skapat
    // (lib/minaEvent) - en serie eller samma event inlagt flera gånger är en
    // rad, och soptunnan raderar hela raden.
    const användarEvent = useAnvändarEvent();
    // Mina privata event (VADKUL#461) står i samma lista.
    const privata = usePrivataEvent();
    const uid = konto.användare?.uid ?? null;
    const minaRader = useMemo(
        () => (uid && (användarEvent.data || privata.events.length)
            ? minaEventRader([...(användarEvent.data ?? []), ...privata.events].filter(e => e.userCreated && e.hostUid === uid), Date.now())
            : []),
        [användarEvent.data, privata.events, uid],
    );

    const taBortRad = (docIds: string[], titel: string, serie: boolean) => {
        const fråga = serie
            ? `Ta bort "${titel}" och alla kommande tillfällen permanent?`
            : docIds.length > 1
            ? `Ta bort alla ${docIds.length} tillfällen av "${titel}" permanent?`
            : `Ta bort "${titel}" permanent?`;
        Alert.alert('Ta bort?', fråga, [
            { text: 'Avbryt', style: 'cancel' },
            {
                text: 'Ta bort',
                style: 'destructive',
                onPress: () => void (async () => {
                    try {
                        // Reglerna kräver ett uid även för raderingen.
                        await konto.säkerställIdentitet();
                        for (const docId of docIds) {
                            if (privata.events.some(e => e.docId === docId)) await raderaPrivatEvent(docId);
                            else await raderaEgetEvent(docId);
                        }
                        glömAnvändarEvent();
                        await qc.invalidateQueries({ queryKey: ['anvandar-event'] });
                    } catch (fel) {
                        const kod = skapaFelKod(fel);
                        console.warn('[event] raderingen stoppades:', kod);
                        Alert.alert('Kunde inte ta bort', kod.includes('permission-denied')
                            ? 'Du får inte ta bort det här eventet.'
                            : 'Kunde inte ta bort eventet. Försök igen.');
                    }
                })(),
            },
        ]);
    };

    // Den valda startorten (introt, VADKUL#275) är också ens eget val.
    const källa = manuell || (valdStartstad !== null && !fromGps) ? 'vald av dig' : fromGps ? 'via din plats' : 'standard';
    const nu = Date.now();

    return (
        <View style={[styles.root, { paddingTop: modalTopp }]}>
            <View style={styles.huvud}>
                <Text style={styles.rubrik}>Profil</Text>
                <Pressable onPress={() => router.back()} hitSlop={12} style={styles.stangKnapp} accessibilityLabel="Stäng">
                    <Text style={styles.stangText}>✕</Text>
                </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.innehåll}>
                {KONTON_PÅ ? (
                    <>
                    <Text style={styles.sektion}>Konto</Text>
                    {konto.användare ? (
                        <View style={styles.kort}>
                            <Text style={styles.kortText}>{konto.profil?.displayName ?? konto.användare.displayName ?? 'Inloggad'}</Text>
                            {konto.användare.email ? <Text style={styles.kortHjalp}>{konto.användare.email}</Text> : null}
                            {konto.profil?.city ? (
                                <View style={styles.stadRad}>
                                    <Ikon namn="plats" storlek={12} färg="#475569" />
                                    <Text style={[styles.kortHjalp, styles.stadText]}>{konto.profil.city}</Text>
                                </View>
                            ) : null}
                            {/* Troféerna - en diskret rad, ingen symbol vid namnet. */}
                            <Troféer troféer={konto.profil?.trophies ?? []} />
                            <Pressable
                                style={({ pressed }) => [styles.knapp, pressed && styles.tryckt]}
                                onPress={() => router.push('/konto?lage=om-dig')}
                            >
                                <Text style={styles.knappText}>{konto.behöverProfil ? 'Fyll i din profil' : 'Redigera profil'}</Text>
                            </Pressable>
                        </View>
                    ) : (
                        <View style={styles.kort}>
                            <Text style={styles.kortText}>Du är inte inloggad.</Text>
                            <Text style={styles.kortHjalp}>Samma konto funkar här och på vadkul.se.</Text>
                            <Pressable
                                style={({ pressed }) => [styles.knapp, pressed && styles.tryckt]}
                                onPress={() => router.push('/konto?lage=skapa')}
                            >
                                <Text style={styles.knappText}>Skapa konto</Text>
                            </Pressable>
                            <Pressable onPress={() => router.push('/konto?lage=logga-in')} hitSlop={8}>
                                <Text style={[styles.länk, styles.centrerad]}>Logga in</Text>
                            </Pressable>
                        </View>
                    )}
                    {konto.användare ? <Notiser uid={konto.användare.uid} harStad={!!konto.profil?.citySlug} /> : null}
                    </>
                ) : null}

                {KONTON_PÅ && konto.användare ? (
                    <>
                        <Text style={styles.sektion}>Mina event · {minaRader.length}</Text>
                        {minaRader.length === 0 ? (
                            <View style={styles.kort}>
                                <Text style={styles.kortHjalp}>
                                    Du har inte skapat några event än - tryck på + vid dagväljaren på kartan.
                                </Text>
                            </View>
                        ) : (
                            minaRader.map(rad => (
                                <EventRad
                                    key={rad.evt.id}
                                    event={rad.evt}
                                    dimmad={isEventPast(rad.evt, nu)}
                                    onPress={() => öppna(rad.evt)}
                                    höger={
                                        <View style={styles.minaKnappar}>
                                            {rad.tag ? <Text style={styles.minaTag}>{rad.tag}</Text> : null}
                                            <Pressable
                                                onPress={() => router.push(`/skapa?redigera=${encodeURIComponent(rad.evt.id)}`)}
                                                hitSlop={8}
                                                accessibilityLabel="Redigera eventet"
                                            >
                                                <Ikon namn="redigera" storlek={17} färg="#475569" style={styles.minaIkon} />
                                            </Pressable>
                                            <Pressable
                                                onPress={() => taBortRad(rad.docIds, rad.evt.title, ärSerie(rad.evt))}
                                                hitSlop={8}
                                                accessibilityLabel={ärSerie(rad.evt)
                                                    ? 'Ta bort hela serien'
                                                    : rad.docIds.length > 1
                                                    ? `Ta bort alla ${rad.docIds.length} tillfällen`
                                                    : 'Ta bort eventet'}
                                            >
                                                <Ikon namn="radera" storlek={17} färg="#475569" style={styles.minaIkon} />
                                            </Pressable>
                                        </View>
                                    }
                                />
                            ))
                        )}
                    </>
                ) : null}

                {/* VÄNNER (sociala lagret, 11/10): webbens FriendsSection -
                    förfrågningar, vänlista med vännens kommande svar och
                    reglaget rsvpVisibleToFriends. Läser Firestore först när
                    mappen fälls ut. */}
                {KONTON_PÅ && konto.användare ? (
                    <>
                        <Text style={styles.sektion}>Vänner</Text>
                        <VannerSektion uid={konto.användare.uid} onVälj={öppna} />
                    </>
                ) : null}

                <Text style={styles.sektion}>♥ Sparade event</Text>
                {sparade.length === 0 ? (
                    <View style={styles.kort}>
                        <Text style={styles.kortHjalp}>Tryck på hjärtat i ett eventkort så hamnar eventet här - även utan nät.</Text>
                    </View>
                ) : (
                    sparade.map(e => (
                        <EventRad
                            key={e.id}
                            event={e}
                            dimmad={isEventPast(e, nu)}
                            onPress={() => öppna(e)}
                            höger={
                                <Pressable onPress={() => växla(e)} hitSlop={10} accessibilityLabel="Ta bort från sparade">
                                    <Text style={styles.hjärta}>♥</Text>
                                </Pressable>
                            }
                        />
                    ))
                )}

                <Text style={styles.sektion}>Visa även på kartan</Text>
                <View style={styles.kort}>
                    {KÄLLOR.filter(k => k.optIn).map(k => (
                        <View key={k.key} style={styles.växelRad}>
                            <View style={styles.växelSymbolRad}>
                                <SymbolIkon emoji={k.emoji} storlek={17} färg="#0f172a" textStyle={styles.växelText} />
                                <Text style={styles.växelText}>{k.label}</Text>
                            </View>
                            <Switch value={filter.optIn.has(k.key)} onValueChange={() => filter.växlaOptIn(k.key)} />
                        </View>
                    ))}
                    <Text style={styles.kortHjalp}>
                        Källor med väldigt många event visas bara när du vill. Korpen hittar du under FLER i sökningen.
                    </Text>
                </View>

                {/* KARTAN VISAR (VADKUL#459, webbens KartValSection): vädret,
                    molnen och skylttyperna - samma val som på webben. */}
                <Text style={styles.sektion}>Kartan visar</Text>
                <KartValSektion />

                {/* INSTÄLLNINGAR - webbens utfällbara mapp (Josef 5/11): byt
                    lösenord, min stad, barn, villkoren och Radera konto. */}
                <Text style={styles.sektion}>Inställningar</Text>
                <Installningar />

                {/* Kartan startar i (webbens startstadsrad) - skild från Min
                    stad (helgtipset) i Inställningar. */}
                <Pressable
                    onPress={() => router.push('/stader')}
                    style={({ pressed }) => [styles.kort, styles.radKort, pressed && styles.tryckt]}
                >
                    <Text style={styles.radKortText}>Kartan startar i</Text>
                    <Text style={styles.radKortVärde} numberOfLines={1}>{plats.name} ({källa})</Text>
                    <Text style={styles.chevron}>›</Text>
                </Pressable>

                <Text style={styles.sektion}>Om VADKUL</Text>
                <View style={styles.kort}>
                    <Text style={styles.kortText}>Eventkartan för Sverige.</Text>
                    {/* Vädret i kartans stadsplatta kommer från SMHI:s öppna
                        data (CC BY 4.0, josefanderberg/VADKUL#237) - krediten
                        måste stå kvar så länge vädret visas. */}
                    <Text style={styles.kortHjalp}>Kartdata © OpenStreetMap-bidragsgivare · © CARTO · Väder SMHI</Text>
                    {/* Versionen och uppdateringen som körs (VADKUL#454) - fem
                        tryck öppnar den dolda felsökningen av kartan. */}
                    <Pressable onPress={tryckVersion} hitSlop={8}>
                        <Text style={styles.kortHjalp}>{versionsText()}</Text>
                    </Pressable>
                </View>

                {/* Logga ut - under mappen, egen rad (webben). */}
                {KONTON_PÅ && konto.användare ? (
                    <Pressable
                        onPress={() => void konto.loggaUt()}
                        style={({ pressed }) => [styles.kort, styles.radKort, styles.loggaUtKort, pressed && styles.tryckt]}
                    >
                        <Text style={styles.loggaUtText}>Logga ut</Text>
                    </Pressable>
                ) : null}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#f8fafc', paddingTop: 24 },
    huvud: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
    innehåll: { paddingBottom: 48 },
    stangKnapp: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#e2e8f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stangText: { fontSize: 13, fontWeight: '700', color: '#475569' },
    rubrik: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
    sektion: {
        marginTop: 22,
        marginBottom: 4,
        marginHorizontal: 16,
        fontSize: 13,
        fontWeight: '800',
        color: '#64748b',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    kort: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginTop: 4 },
    kortText: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
    kortHjalp: { marginTop: 6, fontSize: 13, color: '#475569' },
    stadRad: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
    stadText: { marginTop: 0 },
    växelRad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
    växelSymbolRad: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    växelText: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
    växelEtikett: { flex: 1, paddingRight: 12 },
    växelRadLuft: { marginTop: 10 },
    hjärta: { fontSize: 22, color: '#e11d48', paddingHorizontal: 6 },
    minaKnappar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 4 },
    minaTag: {
        fontSize: 10,
        fontWeight: '800',
        color: '#475569',
        backgroundColor: '#f1f5f9',
        borderRadius: 8,
        paddingHorizontal: 6,
        paddingVertical: 3,
        overflow: 'hidden',
    },
    /** Penna och papperskorg (systemsymboler, VADKUL#439). */
    minaIkon: { marginHorizontal: 2 },
    knapp: { marginTop: 12, borderRadius: 999, backgroundColor: '#0f172a', paddingVertical: 10, alignItems: 'center' },
    tryckt: { opacity: 0.85 },
    knappText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
    länk: { color: '#006aa7', fontSize: 14, fontWeight: '700', marginTop: 12 },
    centrerad: { textAlign: 'center' },
    radKort: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, paddingVertical: 14 },
    radKortText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
    radKortVärde: { maxWidth: '55%', fontSize: 12, fontWeight: '700', color: '#64748b' },
    chevron: { fontSize: 20, fontWeight: '600', color: '#94a3b8', lineHeight: 22 },
    loggaUtKort: { marginTop: 22 },
    loggaUtText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#006aa7' },
});
