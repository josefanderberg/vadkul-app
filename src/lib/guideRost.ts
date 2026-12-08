/**
 * Guidens röst (josefanderberg/VADKUL#384, som herotagz GuideVoice): varje
 * steg har en inspelad replik i assets/guide/, som heter efter textens avtryck
 * (lib/guide textAvtryck, scripts/guiderost.mjs spelar in). En text utan fil
 * är tyst.
 *
 * EXPO-AUDIO ÄR EN NATIVE-MODUL som kom med guiden. Byggen från före den får
 * guiden via OTA men har inte modulen, och `import 'expo-audio'` kastar då
 * redan när filen laddas. Därför importeras paketet ALDRIG överst i en fil:
 * `ljud()` frågar först om native-modulen finns och läser paketet först
 * då. Saknas den är guiden tyst och högtalarknappen göms.
 *
 * Ljudet följer telefonens ljudlös-läge (playsInSilentMode: false) och sänker
 * musik som spelas medan rösten pratar (duckOthers).
 */
import { requireOptionalNativeModule } from 'expo';
import type { AudioPlayer } from 'expo-audio';
import { textAvtryck } from './guide';
import { RÖST_FILER } from './guideRost.generated';

type Ljud = typeof import('expo-audio');

let ljudModul: Ljud | null | undefined;

/** expo-audio, eller null i ett bygge utan modulen. Frågas en gång. */
function ljud(): Ljud | null {
    if (ljudModul === undefined) {
        try {
            ljudModul = requireOptionalNativeModule('ExpoAudio')
                ? // eslint-disable-next-line @typescript-eslint/no-require-imports
                  (require('expo-audio') as Ljud)
                : null;
        } catch {
            ljudModul = null;
        }
    }
    return ljudModul;
}

/** Går texten att höra? Kräver både native-modulen och en inspelning. */
export function harRöst(text: string): boolean {
    return RÖST_FILER[textAvtryck(text)] !== undefined && ljud() !== null;
}

type Lyssnare = () => void;

let spelare: AudioPlayer | null = null;
let prenumeration: { remove(): void } | null = null;
let talar = false;
let lägeSatt = false;
const lyssnare = new Set<Lyssnare>();

function sättTalar(v: boolean) {
    if (talar === v) return;
    talar = v;
    lyssnare.forEach(l => l());
}

/** Läser texten. Tystar det som pratar först. */
export function spela(text: string): void {
    stoppa();
    const fil = RÖST_FILER[textAvtryck(text)];
    const m = ljud();
    if (fil === undefined || !m) return;
    try {
        if (!lägeSatt) {
            lägeSatt = true;
            m.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'duckOthers', shouldPlayInBackground: false })
                .catch(() => { /* ljudläget är en finess - rösten spelas ändå */ });
        }
        const p = m.createAudioPlayer(fil);
        spelare = p;
        prenumeration = p.addListener('playbackStatusUpdate', status => {
            if (status.didJustFinish && spelare === p) sättTalar(false);
        });
        p.play();
        sättTalar(true);
    } catch {
        stoppa();
    }
}

/** Tystar rösten och släpper spelaren. */
export function stoppa(): void {
    const p = spelare;
    spelare = null;
    prenumeration?.remove();
    prenumeration = null;
    if (p) {
        try {
            p.pause();
            p.remove();
        } catch {
            /* redan släppt */
        }
    }
    sättTalar(false);
}

/** För useSyncExternalStore: pratar rösten just nu? */
export function prenumerera(l: Lyssnare): () => void {
    lyssnare.add(l);
    return () => { lyssnare.delete(l); };
}

export function talarNu(): boolean {
    return talar;
}
