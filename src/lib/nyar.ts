/**
 * Nyårshälsningen (VADKUL#511): när den visas. Nyårsafton till och med
 * 2 januari i telefonens egen tid, varje år. Utanför fönstret = null.
 */

/** Året man önskar, eller null när det inte är nyår. */
export function nyårsÅr(nu: Date): number | null {
    const månad = nu.getMonth();
    const dag = nu.getDate();
    if (månad === 11 && dag === 31) return nu.getFullYear() + 1;
    if (månad === 0 && dag <= 2) return nu.getFullYear();
    return null;
}

export type NyårsBeslut = 'vänta' | 'visa' | 'hoppa';

/**
 * Ska hälsningen visas vid den här starten? Aldrig före eller ovanpå introt,
 * och aldrig när en länk eller notis öppnade appen: då är man på väg till ett
 * event. `introKlar` är null tills lagringen lästs.
 */
export function nyårsBeslut(val: { år: number | null; introKlar: boolean | null; påKartan: boolean; harLänk: boolean }): NyårsBeslut {
    if (val.år === null || !val.påKartan || val.harLänk) return 'hoppa';
    if (val.introKlar === null) return 'vänta';
    return val.introKlar ? 'visa' : 'hoppa';
}
