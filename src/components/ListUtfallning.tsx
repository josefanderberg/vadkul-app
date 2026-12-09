/**
 * UTFÄLLNINGEN I LISTAN UNDER KORTET (josefanderberg/VADKUL#436) - port av
 * webbens ListRowExpansion i apps/web/src/components/v2/EventCard.tsx (#430,
 * #438; reglerna i apps/web/src/utils/listExpand.ts). Josef 9/12: "detta är
 * nya eventlist stilen ... men då måste den innehålla allt info och knappar".
 *
 * Ett tryck på en bildrad fäller ut eventet där det står (en rad i taget,
 * FlerEvent äger nyckeln) i stället för att byta hela kortet. Under radens
 * bild (16:9) och text står:
 *  - arrangören med favicon (grön initial för event skapade på VADKUL) -
 *    med arrangörssida går ett tryck dit, som kortets värdnamn;
 *  - Öppna eventet (kartikonen): väljer eventet, som radtrycket gjorde förut,
 *    och Hitta hit bara med exakt position (kontraktets directions);
 *  - början av beskrivningen med Läs mer, som fäller ut hela texten;
 *  - hela svarsraden: Intresserad · Kommer · Bjud med · ANMÄL/BOKA - kortets
 *    egen RsvpToppRad, så svaren och räknarna är kortets.
 * Beskrivningen och utlänken hämtas när raden fälls ut (useEventDetalj, som
 * kortet; sessionscachad).
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { directionsProviderForOs, directionsUrl, hasExactPosition } from '@vadkul/kontrakt';
import type { AppEvent } from '@/lib/appEvent';
import { useEventDetalj } from '@/api/eventDetalj';
import { Ikon } from '@/components/Ikon';
import { RsvpToppRad, type RsvpCta } from '@/components/RsvpFooter';
import { descriptionText, eventOutlink, hostFaviconUrl, hostLabelFor } from '@/lib/eventDetalj';
import { AFFILIATE_DISCLOSURE, isAffiliateUrl, isTicketmasterEvent } from '@/lib/ticketmaster';
import { useAnmälan } from '@/lib/useAnmalan';
import { BESKRIVNING_KORT_RADER, behöverLäsMer, organizerPageSlug } from '@/lib/listUtfallning';

export function ListUtfällning({ event, onÖppna }: { event: AppEvent; onÖppna: () => void }) {
    const detalj = useEventDetalj(event.userCreated ? null : event.id);
    const [helText, setHelText] = useState(false);
    const [faviconFel, setFaviconFel] = useState(false);

    const tm = isTicketmasterEvent(event);
    const utlänk = eventOutlink(event.id, detalj.data?.url ?? event.url);
    const cta: RsvpCta | null = utlänk
        ? { url: utlänk, label: tm ? 'BOKA' : 'ANMÄL', guld: tm, annons: isAffiliateUrl(utlänk) ? AFFILIATE_DISCLOSURE : null }
        : null;
    const anmälan = useAnmälan(event);
    const värdNamn = event.userCreated
        ? (event.hostName || 'VADKUL-användare')
        : hostLabelFor(detalj.data?.hostName, detalj.data?.url ?? event.url ?? event.id);
    const favicon = event.userCreated ? null : hostFaviconUrl(utlänk);
    const sidSlug = event.userCreated ? null : organizerPageSlug(event.hostName ?? detalj.data?.hostName ?? null, event.id);
    const beskrivning = event.userCreated
        ? descriptionText(event.description, false)
        : descriptionText(detalj.data?.description, detalj.isLoading);
    const hittaHit = hasExactPosition(event) ? directionsUrl(event, directionsProviderForOs(Platform.OS)) : null;
    const läsMer = behöverLäsMer(beskrivning);

    return (
        <View style={styles.yta}>
            <View style={styles.värdRad}>
                <View style={[styles.avatar, event.userCreated && styles.avatarEget]}>
                    {favicon && !faviconFel ? (
                        <Image source={{ uri: favicon }} style={styles.favicon} contentFit="contain" recyclingKey={event.id} onError={() => setFaviconFel(true)} />
                    ) : (
                        <Text style={[styles.initial, event.userCreated && styles.initialEget]}>{värdNamn.charAt(0).toUpperCase()}</Text>
                    )}
                </View>
                {sidSlug ? (
                    <Pressable
                        onPress={() => router.push({ pathname: '/arrangor/[slug]', params: { slug: sidSlug, namn: värdNamn } })}
                        hitSlop={8}
                        accessibilityLabel={`Visa alla event från ${värdNamn}`}
                        style={styles.värdFlex}
                    >
                        <Text style={[styles.värd, styles.värdLänk]} numberOfLines={1}>{värdNamn}</Text>
                    </Pressable>
                ) : (
                    <Text style={[styles.värd, styles.värdFlex]} numberOfLines={1}>{värdNamn}</Text>
                )}
            </View>
            <View style={styles.piller}>
                <Pressable onPress={onÖppna} style={({ pressed }) => [styles.pill, pressed && styles.pillTryckt]} accessibilityLabel="Öppna eventet">
                    <Ikon namn="karta" storlek={13} färg="#475569" />
                    <Text style={styles.pillText}>ÖPPNA EVENTET</Text>
                </Pressable>
                {hittaHit ? (
                    <Pressable
                        onPress={() => { Linking.openURL(hittaHit).catch(() => {}); }}
                        style={({ pressed }) => [styles.pill, pressed && styles.pillTryckt]}
                        accessibilityLabel="Vägbeskrivning i kartappen"
                    >
                        <Ikon namn="plats" storlek={13} färg="#475569" />
                        <Text style={styles.pillText}>HITTA HIT</Text>
                    </Pressable>
                ) : null}
            </View>
            {beskrivning ? (
                <View style={styles.beskrivningYta}>
                    <Text style={styles.beskrivning} numberOfLines={helText ? undefined : BESKRIVNING_KORT_RADER}>{beskrivning}</Text>
                    {läsMer ? (
                        <Pressable onPress={() => setHelText(h => !h)} hitSlop={8}>
                            <Text style={styles.läsMer}>{helText ? 'Visa mindre' : 'Läs mer'}</Text>
                        </Pressable>
                    ) : null}
                </View>
            ) : null}
            <RsvpToppRad event={event} cta={cta} anmälan={anmälan} />
        </View>
    );
}

const styles = StyleSheet.create({
    yta: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, gap: 10, backgroundColor: '#ffffff' },
    värdRad: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    avatar: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarEget: { backgroundColor: '#10b981' },
    favicon: { width: 14, height: 14 },
    initial: { fontSize: 11, fontWeight: '900', color: '#475569' },
    initialEget: { color: '#ffffff' },
    värdFlex: { flex: 1, minWidth: 0 },
    värd: { fontSize: 13, fontWeight: '700', color: '#334155' },
    värdLänk: { textDecorationLine: 'underline' },
    /** Webbens navPill: h-8, rundad, vit med grå kant, versaler. */
    piller: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pill: {
        height: 32,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    pillTryckt: { borderColor: '#bae6fd', backgroundColor: '#f0f9ff' },
    pillText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8, color: '#475569' },
    beskrivningYta: { gap: 4 },
    beskrivning: { fontSize: 13, lineHeight: 19, color: '#334155' },
    läsMer: { fontSize: 12, fontWeight: '800', color: '#006AA7' },
});
