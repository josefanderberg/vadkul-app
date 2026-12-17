/**
 * Privata event (josefanderberg/VADKUL#460/#461) - Firestore-rören. Port av
 * huvudrepots apps/web/src/services/privateEventService.ts, SAMMA dokument
 * och rules: privateEvents/{id} (+ intrade/{uid} beviset för länken,
 * svar/{uid} gästernas svar). Den rena logiken bor i lib/privatEvent och
 * lib/anvandarEvent (tolkaPrivataEvent).
 *
 * LÄSNINGAR: en delad prenumeration för hela appen (två onSnapshot: mina
 * som värd + de jag är bjuden till), bara för inloggade konton. Det är
 * ens egna event - några få dokument, aldrig en hel samling.
 */
import {
    addDoc,
    arrayRemove,
    arrayUnion,
    collection,
    deleteDoc,
    deleteField,
    doc,
    getDoc,
    getFirestore,
    onSnapshot,
    query,
    serverTimestamp,
    setDoc,
    Timestamp,
    updateDoc,
    where,
    writeBatch,
} from '@react-native-firebase/firestore';
import * as Crypto from 'expo-crypto';
import { spåra } from '@/data/matning';
import type { AppEvent } from '@/lib/appEvent';
import { tolkaPrivataEvent } from '@/lib/anvandarEvent';
import { nyttEventDok, ändratEventDok, type EventInmatning } from '@/lib/skapaEvent';
import { nyInbjudningskod, privatDok, privatÄndring, tolkaSvar, type PrivatSvar } from '@/lib/privatEvent';

const SAMLING = 'privateEvents';
const db = () => getFirestore();
// expo-crypto är native; skulle ett gammalt bygge sakna den faller vi
// tillbaka på Math.random (koden är 190 bitar, gissningen ändå orimlig).
const nyKod = () => nyInbjudningskod(n => {
    try { return Crypto.getRandomBytes(n); } catch { return Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)); }
});

/** Skapa. Returnerar dokument-id:t (utan prefix). */
export async function skapaPrivatEvent(input: EventInmatning & { hostUid: string }, inbjudna: string[]): Promise<string> {
    const dok = privatDok(nyttEventDok(input), inbjudna, nyKod());
    const ref = await addDoc(collection(db(), SAMLING), {
        ...dok,
        time: Timestamp.fromDate(input.time),
        createdAt: serverTimestamp(),
    });
    spåra('event_create', { typ: 'privat', kategori: input.category || 'other' });
    return ref.id;
}

export async function uppdateraPrivatEvent(docId: string, input: EventInmatning): Promise<void> {
    const { sätt, radera } = privatÄndring(ändratEventDok(input));
    const payload: Record<string, unknown> = { ...sätt, time: Timestamp.fromDate(input.time), updatedAt: serverTimestamp() };
    for (const k of radera) payload[k] = deleteField();
    await updateDoc(doc(db(), SAMLING, docId), payload);
}

export async function raderaPrivatEvent(docId: string): Promise<void> {
    await deleteDoc(doc(db(), SAMLING, docId));
}

export async function bjudInGäster(docId: string, uids: string[]): Promise<void> {
    if (uids.length === 0) return;
    await updateDoc(doc(db(), SAMLING, docId), { invitedUids: arrayUnion(...uids), updatedAt: serverTimestamp() });
}

/** Värden tar bort en gäst - och beviset, så att gamla länken inte räcker för att komma tillbaka. */
export async function taBortGäst(docId: string, uid: string): Promise<void> {
    const b = writeBatch(db());
    b.update(doc(db(), SAMLING, docId), { invitedUids: arrayRemove(uid), updatedAt: serverTimestamp() });
    b.delete(doc(db(), SAMLING, docId, 'intrade', uid));
    await b.commit();
}

export async function lämnaPrivatEvent(docId: string, uid: string): Promise<void> {
    await updateDoc(doc(db(), SAMLING, docId), { invitedUids: arrayRemove(uid) });
    await deleteDoc(doc(db(), SAMLING, docId, 'intrade', uid)).catch(() => {});
    await deleteDoc(doc(db(), SAMLING, docId, 'svar', uid)).catch(() => {});
}

/** Ny kod: gamla länkar slutar fungera. */
export async function bytInbjudningskod(docId: string): Promise<void> {
    await updateDoc(doc(db(), SAMLING, docId), { inviteCode: nyKod(), updatedAt: serverTimestamp() });
}

export type GåMedSvar = 'gick-med' | 'redan' | 'nekad';

/** Öppnad inbjudningslänk (webbens joinPrivateEvent): läsbart = redan med; annars bevis + uid i en batch. */
export async function gåMed(docId: string, kod: string, uid: string): Promise<GåMedSvar> {
    try {
        const snap = await getDoc(doc(db(), SAMLING, docId));
        if (snap.exists()) return 'redan';
    } catch {
        // permission-denied: inte med än.
    }
    try {
        const b = writeBatch(db());
        b.set(doc(db(), SAMLING, docId, 'intrade', uid), { code: kod, at: serverTimestamp() });
        b.update(doc(db(), SAMLING, docId), { invitedUids: arrayUnion(uid) });
        await b.commit();
        spåra('privat_inbjudan', { steg: 'gick_med' });
        return 'gick-med';
    } catch {
        return 'nekad';
    }
}

/** Ett privat event (efter gå med) - för att öppna det direkt. */
export async function hämtaPrivatEvent(docId: string): Promise<AppEvent | null> {
    try {
        const snap = await getDoc(doc(db(), SAMLING, docId));
        if (!snap.exists()) return null;
        return tolkaPrivataEvent([{ id: snap.id, data: snap.data() as Record<string, unknown> }], new Date())[0] ?? null;
    } catch {
        return null;
    }
}

// ── Den delade prenumerationen ──────────────────────────────────────────────

export interface PrivataLäge {
    events: AppEvent[];
    /** Inbjudningskoden per dokument-id - bara för mina egna (värden). */
    koder: Record<string, string>;
}

const TOMT: PrivataLäge = { events: [], koder: {} };
let läge: PrivataLäge = TOMT;
let aktivUid: string | null = null;
let riv: (() => void) | null = null;
const lyssnare = new Set<() => void>();

const meddela = () => lyssnare.forEach(f => f());

function starta(uid: string) {
    riv?.();
    aktivUid = uid;
    let värd: { id: string; data: Record<string, unknown> }[] = [];
    let bjuden: { id: string; data: Record<string, unknown> }[] = [];
    const bygg = () => {
        const sedda = new Set<string>();
        const docs = [...värd, ...bjuden].filter(d => (sedda.has(d.id) ? false : (sedda.add(d.id), true)));
        const koder: Record<string, string> = {};
        for (const d of värd) if (typeof d.data.inviteCode === 'string') koder[d.id] = d.data.inviteCode;
        läge = { events: tolkaPrivataEvent(docs, new Date()), koder };
        meddela();
    };
    const tillDocs = (snap: { docs: { id: string; data: () => unknown }[] }) =>
        snap.docs.map(d => ({ id: d.id, data: d.data() as Record<string, unknown> }));
    const a = onSnapshot(
        query(collection(db(), SAMLING), where('hostUid', '==', uid)),
        snap => { värd = tillDocs(snap); bygg(); },
        () => { värd = []; bygg(); },
    );
    const b = onSnapshot(
        query(collection(db(), SAMLING), where('invitedUids', 'array-contains', uid)),
        snap => { bjuden = tillDocs(snap); bygg(); },
        () => { bjuden = []; bygg(); },
    );
    riv = () => { a(); b(); };
}

/** Byt konto (null = utloggad/anonym): startar om eller stänger prenumerationen. */
export function sättPrivatKonto(uid: string | null): void {
    if (uid === aktivUid) return;
    riv?.();
    riv = null;
    aktivUid = null;
    läge = TOMT;
    meddela();
    if (uid) starta(uid);
}

export function privataLäge(): PrivataLäge {
    return läge;
}

export function lyssnaPrivata(f: () => void): () => void {
    lyssnare.add(f);
    return () => { lyssnare.delete(f); };
}

/** Svaren (live medan kortet är öppet). */
export function lyssnaSvar(docId: string, cb: (svar: Record<string, PrivatSvar>) => void): () => void {
    return onSnapshot(
        collection(db(), SAMLING, docId, 'svar'),
        snap => {
            const ut: Record<string, PrivatSvar> = {};
            for (const d of snap.docs) {
                const s = tolkaSvar((d.data() as { svar?: unknown }).svar);
                if (s) ut[d.id] = s;
            }
            cb(ut);
        },
        () => cb({}),
    );
}

export async function sättSvar(docId: string, uid: string, svar: PrivatSvar | null): Promise<void> {
    const r = doc(db(), SAMLING, docId, 'svar', uid);
    if (svar === null) await deleteDoc(r);
    else await setDoc(r, { svar, at: serverTimestamp() });
}
