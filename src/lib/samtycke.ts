/**
 * Regeln för statistiken (VADKUL#478, webbens utils/samtycke): mätningen är
 * av tills man sagt ja. null = inte svarat.
 */
export type Samtycke = 'ja' | 'nej' | null;

export function tolkaSamtycke(v: unknown): Samtycke {
    return v === 'ja' || v === 'nej' ? v : null;
}

/** Firebase raderar bara konton med en inloggning nyare än fem minuter
 *  (webbens utils/kontoRadering). Okänd tid räknas som gammal. */
export function inloggningFärsk(authTime: string | undefined, nu: number): boolean {
    const t = Date.parse(authTime ?? '');
    return Number.isFinite(t) && nu - t < 4.5 * 60 * 1000;
}
