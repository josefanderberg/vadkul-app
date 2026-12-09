/**
 * Väljarlistans rad (josefanderberg/VADKUL#424) - port av webbens
 * EventCardGroupList timeLabel och utils/groupRowMeta. Ren modul.
 */
import type { AppFeedEvent } from '@vadkul/kontrakt';

/** Tidskolumnen (webbens #376): "19:00", tom utan klockslag. */
export function väljarRadTid(e: Pick<AppFeedEvent, 'time' | 'hasSpecificTime'>): string {
    if (e.hasSpecificTime === false) return '';
    const t = new Date(e.time);
    if (Number.isNaN(t.getTime())) return '';
    return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

/** Webbens groupRowMeta: arrangören (blanktecken hopslagna), annars
 *  kategorins namn, och priset som etikett. */
export function väljarRadInfo(
    e: Pick<AppFeedEvent, 'hostName'>,
    kategori: string,
    pris: string | null,
): { vem: string; pris: string | null } {
    const värd = (e.hostName ?? '').replace(/\s+/g, ' ').trim();
    return { vem: värd || kategori, pris };
}
