/**
 * Privata event (josefanderberg/VADKUL#460/#461) - REN logik. Port av
 * huvudrepots apps/web/src/utils/privateEvent.ts: id-prefixet,
 * inbjudningslänken, svaren och gästlistan. Ändras webben ska kopian följa.
 * Dokumenttolkningen bor i lib/anvandarEvent (tolkaPrivataEvent).
 */
export const PRIVAT_PREFIX = 'privat_';
/** Speglas i firestore.rules (invitedUids.size() <= 100). */
export const MAX_INBJUDNA = 100;
export const KOD_LÄNGD = 32;

const KOD_TECKEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const DOC_ID = /^[A-Za-z0-9]{10,40}$/;

export function ärPrivatId(id: string | null | undefined): boolean {
    return typeof id === 'string' && id.startsWith(PRIVAT_PREFIX);
}

/** Dokument-id:t bakom ett klient-id: prefixet och ett ev. serie-suffix av. */
export function privatDocId(id: string): string {
    const bar = id.startsWith(PRIVAT_PREFIX) ? id.slice(PRIVAT_PREFIX.length) : id;
    return bar.split('__')[0];
}

export function nyInbjudningskod(slump: (n: number) => Uint8Array): string {
    const b = slump(KOD_LÄNGD);
    let ut = '';
    for (let i = 0; i < KOD_LÄNGD; i++) ut += KOD_TECKEN[b[i] % KOD_TECKEN.length];
    return ut;
}

export function giltigKod(k: unknown): k is string {
    return typeof k === 'string' && k.length === KOD_LÄNGD && /^[A-Za-z0-9]+$/.test(k);
}

/** Länken man delar - samma som webbens (vadkul.se öppnar appen via universella länkar). */
export function inbjudningslänk(docId: string, kod: string): string {
    return `https://vadkul.se/?privat=${encodeURIComponent(docId)}&k=${encodeURIComponent(kod)}`;
}

/** Routerns parametrar (?privat=&k=) → inbjudan, eller null. */
export function läsInbjudan(privat: unknown, k: unknown): { docId: string; kod: string } | null {
    const p = Array.isArray(privat) ? privat[0] : privat;
    const kod = Array.isArray(k) ? k[0] : k;
    if (typeof p !== 'string' || !DOC_ID.test(p) || !giltigKod(kod)) return null;
    return { docId: p, kod };
}

export type PrivatSvar = 'kommer' | 'kanske' | 'kan-inte';
export const PRIVATA_SVAR: readonly PrivatSvar[] = ['kommer', 'kanske', 'kan-inte'];
export const SVAR_ETIKETT: Record<PrivatSvar, string> = { kommer: 'Kommer', kanske: 'Kanske', 'kan-inte': 'Kan inte' };

export function tolkaSvar(v: unknown): PrivatSvar | null {
    return typeof v === 'string' && (PRIVATA_SVAR as readonly string[]).includes(v) ? (v as PrivatSvar) : null;
}

export interface GästRad {
    uid: string;
    ärVärd: boolean;
    svar: PrivatSvar | null;
}

/** Värden först, sedan kommer, kanske, inte svarat, kan inte (webbens privateGuestRows). */
export function gästlista(värdUid: string | undefined, inbjudna: string[], svar: Record<string, PrivatSvar>): GästRad[] {
    const rang = (s: PrivatSvar | null) => (s === 'kommer' ? 0 : s === 'kanske' ? 1 : s === null ? 2 : 3);
    const gäster = inbjudna
        .filter(u => u !== värdUid)
        .map((uid, i) => ({ uid, ärVärd: false, svar: svar[uid] ?? null, i }))
        .sort((a, b) => rang(a.svar) - rang(b.svar) || a.i - b.i)
        .map(({ uid, ärVärd, svar: s }) => ({ uid, ärVärd, svar: s }));
    return värdUid ? [{ uid: värdUid, ärVärd: true, svar: svar[värdUid] ?? 'kommer' }, ...gäster] : gäster;
}

/** "3 kommer · 1 kanske" - gästerna, inte värden. */
export function svarSammanfattning(rader: GästRad[]): string {
    const g = rader.filter(r => !r.ärVärd);
    const n = (s: PrivatSvar) => g.filter(r => r.svar === s).length;
    const delar: string[] = [];
    if (n('kommer')) delar.push(`${n('kommer')} kommer`);
    if (n('kanske')) delar.push(`${n('kanske')} kanske`);
    if (n('kan-inte')) delar.push(`${n('kan-inte')} kan inte`);
    return delar.join(' · ');
}

export function ejInbjudnaVänner<T extends { uid: string }>(vänner: T[], inbjudna: string[], värdUid?: string): T[] {
    const tagna = new Set(inbjudna);
    if (värdUid) tagna.add(värdUid);
    return vänner.filter(v => !tagna.has(v.uid));
}

/** Fält som bara de publika eventen i linkEvents bär - privateEvents-reglernas hasOnly saknar dem. */
const BARA_PUBLIKA = ['userCreated', 'status', 'hidden', 'url', 'isLocationVerified', 'isTip', 'anonTip'];

/** lib/skapaEvent:s nyttEventDok → ett privateEvents-dokument (utan Firebase-typerna). */
export function privatDok(dok: Record<string, unknown>, inbjudna: string[], kod: string): Record<string, unknown> {
    const ut: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dok)) if (!BARA_PUBLIKA.includes(k)) ut[k] = v;
    const värd = typeof dok.hostUid === 'string' ? dok.hostUid : '';
    ut.invitedUids = [...new Set(inbjudna.filter(u => u && u !== värd))].slice(0, MAX_INBJUDNA);
    ut.inviteCode = kod;
    return ut;
}

/** lib/skapaEvent:s ändratEventDok → samma ändring för ett privat event. */
export function privatÄndring(ä: { sätt: Record<string, unknown>; radera: string[] }): { sätt: Record<string, unknown>; radera: string[] } {
    const sätt: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(ä.sätt)) if (!BARA_PUBLIKA.includes(k)) sätt[k] = v;
    return { sätt, radera: ä.radera.filter(k => !BARA_PUBLIKA.includes(k)) };
}
