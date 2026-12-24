/**
 * Vänner - port av webbens src/services/friendService.ts (spår 3, sociala
 * lagret). Datamodell + övergångar bor i lib/vanStatus (REN, testad) - här är
 * bara Firestore-rören. Varje åtgärd skriver BÅDA sidornas dokument i EN
 * writeBatch så relationen aldrig blir halv; firestore.rules (friends-
 * undersamlingen, deployade 7/10) låser samma övergångar på serversidan, så
 * en skrivning som lib-logiken vägrar nekas även där.
 *
 * Kräver riktigt konto (anonyma sessioner stoppas redan i UI:t - `användare`
 * ur kontoContext är null för dem - och av !isAnonymous() i reglerna).
 */
import {
    collection,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    increment,
    limit as qLimit,
    query,
    serverTimestamp,
    setDoc,
    writeBatch,
} from '@react-native-firebase/firestore';
import { spåra } from '@/data/matning';
import {
    friendAcceptWrites, friendRemoveWrites, friendRequestWrites, parseFriendRow,
    type FriendDocStatus, type FriendPerson, type FriendRow, type FriendWrite,
} from '@/lib/vanStatus';
import { FRIEND_PROFILES, PUBLIC_PROFILES, readTrophies, type TrophyMirror } from '@vadkul/kontrakt';
import { friendRsvpVisible, pickFriendEventIds, type FriendRsvpPick } from '@/lib/vanEvent';

function rowRef(owner: string, friend: string) {
    return doc(getFirestore(), 'users', owner, 'friends', friend);
}

async function commitWrites(writes: FriendWrite[]): Promise<void> {
    if (writes.length === 0) throw new Error('Ogiltig vänåtgärd');
    const batch = writeBatch(getFirestore());
    for (const w of writes) {
        const ref = rowRef(w.owner, w.friend);
        if (w.data === null) {
            batch.delete(ref);
        } else if (w.data.status === 'accepted') {
            // Acceptera är en UPPDATERING av befintliga rader - reglerna
            // släpper bara diffen ['status'].
            batch.update(ref, { status: 'accepted' });
        } else {
            batch.set(ref, { ...w.data, createdAt: serverTimestamp() });
        }
    }
    await batch.commit();
}

// Sessionscache för andras namn/bild (publicProfiles, VADKUL#477) - en läsning
// per person och appsession. Delas av inbjudningsbannern och vänförfrågan.
export interface UserLite {
    uid: string;
    name: string | null;
    photoURL: string | null;
}
const userLiteCache = new Map<string, Promise<UserLite>>();

export function hämtaAnvändareLite(uid: string): Promise<UserLite> {
    let p = userLiteCache.get(uid);
    if (!p) {
        p = getDoc(doc(getFirestore(), PUBLIC_PROFILES, uid))
            .then(snap => {
                const d = snap.exists() ? snap.data() as { displayName?: unknown; photoURL?: unknown } : null;
                return {
                    uid,
                    name: typeof d?.displayName === 'string' && d.displayName.trim() ? d.displayName.trim() : null,
                    photoURL: typeof d?.photoURL === 'string' && d.photoURL ? d.photoURL : null,
                } satisfies UserLite;
            })
            .catch(() => ({ uid, name: null, photoURL: null }));
        userLiteCache.set(uid, p);
    }
    return p;
}

/** Skicka vänförfrågan. Motpartens namn/bild slås upp (cachat) så bådas
 *  rader blir läsbara utan extra uppslag sen. Kastar vid fel. */
export async function skickaVänförfrågan(me: FriendPerson, otherUid: string): Promise<void> {
    const other = await hämtaAnvändareLite(otherUid);
    await commitWrites(friendRequestWrites(me, other));
}

/** Acceptera en förfrågan - myCurrent är MIN rads status (måste vara
 *  'incoming', annars kastar vi innan Firestore ens tillfrågas). */
export async function accepteraVänförfrågan(
    myUid: string,
    otherUid: string,
    myCurrent: FriendDocStatus | null,
): Promise<void> {
    await commitWrites(friendAcceptWrites(myUid, otherUid, myCurrent));
}

/** Avböj förfrågan, ångra skickad eller ta bort vän - raderar båda raderna. */
export async function taBortVän(myUid: string, otherUid: string): Promise<void> {
    await commitWrites(friendRemoveWrites(myUid, otherUid));
}

/** MIN vänlista - en engångsläsning när sektionen fälls ut (ingen stående
 *  lyssnare: reads-budgeten). Fel → tom lista (sektionen visar tomläget i
 *  stället för att krascha skärmen). */
export async function hämtaMinaVänner(uid: string): Promise<FriendRow[]> {
    try {
        const snap = await getDocs(query(collection(getFirestore(), 'users', uid, 'friends'), qLimit(200)));
        return snap.docs
            .map(d => parseFriendRow(d.id, d.data()))
            .filter((r): r is FriendRow => r !== null);
    } catch {
        return [];
    }
}

/** MIN rad för en enskild person (inbjudningsbannern: är vi redan vänner?).
 *  null = ingen relation. */
export async function hämtaMinVänrelation(myUid: string, otherUid: string): Promise<FriendRow | null> {
    try {
        const snap = await getDoc(rowRef(myUid, otherUid));
        return snap.exists() ? parseFriendRow(snap.id, snap.data()) : null;
    } catch {
        return null;
    }
}

/** Vännens profilunderlag: namn/bild + eventurvalet (om hen visar det).
 *  Två läsningar (publika spegeln + vänspegeln, VADKUL#477) - eventen slås upp av anroparen (laddade listan eller
 *  /api/event, aldrig Firestore per event). */
export interface FriendProfileData {
    name: string | null;
    photoURL: string | null;
    /** false = vännen har stängt av synligheten (integritetsgrinden). */
    visible: boolean;
    picks: FriendRsvpPick[];
    /** users.trophies (servergiven spegel) - visas även när eventen är dolda. */
    trophies: TrophyMirror[];
}

/** Inbjudningstratten (18/10): friendInviteStats/{uid}.shared - port av
 *  webbens recordInviteShared (services/friendService.ts). Best-effort som
 *  eventStats: fire-and-forget, fel sväljs - statistik får aldrig störa
 *  delningsflödet. Anropas bara med det inloggade kontots uid (reglerna
 *  kräver isOwner för shared). Ingen landed-räknare i appen: ?van=-länken
 *  landar alltid i webben, som räknar den. */
export function räknaInbjudanDelad(uid: string): void {
    spåra('invite_share'); // webbens friendService
    try {
        setDoc(doc(getFirestore(), 'friendInviteStats', uid), { shared: increment(1) }, { merge: true })
            .catch(() => { /* nätverk/regler nere - släpp räknaren */ });
    } catch {
        /* defensivt - en trasig räknare får aldrig fälla delningen */
    }
}

export async function hämtaVänprofil(uid: string): Promise<FriendProfileData> {
    try {
        const [snap, vänSnap] = await Promise.all([
            getDoc(doc(getFirestore(), PUBLIC_PROFILES, uid)),
            // Nekas om vänskapen tagits bort - namn och bild visas ändå.
            getDoc(doc(getFirestore(), FRIEND_PROFILES, uid)).catch(() => null),
        ]);
        const d = snap.exists() ? snap.data() as Record<string, unknown> : null;
        const svar = vänSnap?.exists() ? vänSnap.data() as Record<string, unknown> : null;
        const visible = friendRsvpVisible(svar);
        return {
            name: typeof d?.displayName === 'string' && (d.displayName as string).trim() ? (d.displayName as string).trim() : null,
            photoURL: typeof d?.photoURL === 'string' && d.photoURL ? d.photoURL as string : null,
            visible,
            picks: visible ? pickFriendEventIds(svar?.goingEventIds, svar?.interestedEventIds) : [],
            trophies: readTrophies(d?.trophies),
        };
    } catch {
        return { name: null, photoURL: null, visible: false, picks: [], trophies: [] };
    }
}
