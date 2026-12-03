/**
 * Kartan lutar sig nära inpå och husen blir 3D (josefanderberg/VADKUL#296,
 * Josef 27/11 2026: "när man zoomar in så ska kartan vinklas och visas i 3d
 * när man kommer nära, med en mjuk övergång, precis som på webben").
 *
 * Kurvan (plan till zoom 12, 50 grader vid 14,5) och 3D-huslagret är
 * kontraktets `cameraTilt` - SAMMA kod som webben (#286, #288), så en ändring
 * görs i huvudrepot och hämtas med `npm run kontrakt:sync`, aldrig här.
 *
 * EN SKILLNAD MOT WEBBEN, påtvingad: webben sätter lutningen i MapLibres
 * `transformCameraUpdate`, en krok inne i kartmotorn som körs i varje
 * bildruta. Appens MapLibre har ingen sådan krok. Här gör skärmen det i tre
 * delar (src/app/index.tsx):
 *  1. Medan fingrarna nyper sätts kurvans lutning vid varje rörelsehändelse
 *     (`lutningsSteg`), utan animation.
 *  2. Egna kamerahopp (stadsbyte, hopp till ett event, zoomknapparna) skickar
 *     med målzoomens lutning (`stoppMedLutning`), så kartmotorn tonar lutningen
 *     längs hela flygningen.
 *  3. När kartan stannat efter en glidning rättas det sista med en kort
 *     utjämning (`LUTNING_UTJÄMNING_MS`). En kameraändring mitt i glidningen
 *     hade stoppat den.
 * Användaren lutar aldrig själv (`touchPitch` av på kartan) - kartan äger
 * lutningen, som på webben.
 *
 * Steg 1 gäller bara nypet. Kartmotorns DUBBELTRYCK zoomar med en egen
 * animation, och en kamerauppdatering mitt i den bryter den (dubbeltrycket
 * zoomade bara ett hack per tryck från zoom 12, VADKUL#338). Skärmen känner
 * igen dubbeltrycket ur rotvyns touch-händelser (lib/dubbeltryck) och byter
 * ut animationen mot ett eget hopp enligt steg 2 (zoom och lutning tonas
 * tillsammans); hinner punkten inte räknas om lutar steg 3 efteråt.
 *
 * Ren, React-fri modul (testas i vitest).
 */
import { addBuilding3dLayer, pitchForZoom, type TiltStyle } from '@vadkul/kontrakt';
import type { StyleJson } from './themeParkStyle';

/** Mindre avvikelser än så här (grader) rättas inte - annars jagar kameran sig själv. */
export const LUTNING_TRÖSKEL = 0.5;
/** Utjämningen när kartan stannat med en annan lutning än kurvans. */
export const LUTNING_UTJÄMNING_MS = 250;

/**
 * Så länge efter ett löpande lutningssteg räknas nypet som pågående: kartans
 * "stannat"-händelser däremellan kommer från lutningsstegen själva och får
 * vänta, annars räknas urvalet om i varje bildruta.
 */
export const LUTNING_GEST_MS = 180;

/**
 * Lutningen kameran ska flyttas till, eller null när den redan ligger på
 * kurvan (inom tröskeln). Avrundad till en decimal så samma zoom alltid ger
 * samma värde.
 */
export function lutningsSteg(zoom: number, pitch: number, tröskel = LUTNING_TRÖSKEL): number | null {
    if (!Number.isFinite(zoom)) return null;
    const mål = Math.round(pitchForZoom(zoom) * 10) / 10;
    const nu = Number.isFinite(pitch) ? pitch : 0;
    return Math.abs(mål - nu) < tröskel ? null : mål;
}

/**
 * Zoom och lutning för ett kamerastopp på `zoom`: lutningen är kurvans, och
 * zoomen är den som ska SKICKAS för att kartan ska landa på `zoom`.
 *
 * iOS behöver en rättad zoom: MapLibre RN räknar där om zoomen till en
 * kamerahöjd med den lutning kartan har NU (`pitchNu`) och sätter den nya
 * lutningen efteråt (ios/components/camera/CameraUpdateItem.m). Höjden över
 * marken är avståndet gånger cos(lutning), så utan rättning landar ett hopp
 * från plan karta till zoom 14 på ungefär 13,6. Android tar zoom och lutning
 * var för sig och behöver ingen rättning.
 */
export function stoppMedLutning(zoom: number, pitchNu: number, plattform: string): { zoom: number; pitch: number } {
    const pitch = Math.round(pitchForZoom(zoom) * 10) / 10;
    if (plattform !== 'ios') return { zoom, pitch };
    const rad = (grader: number) => ((Number.isFinite(grader) ? grader : 0) * Math.PI) / 180;
    return { zoom: zoom + Math.log2(Math.cos(rad(pitchNu)) / Math.cos(rad(pitch))), pitch };
}

/** Lägg 3D-husen i stilen (muterar den - anropas på transformens egen kopia). */
export function läggTillHus3d(style: StyleJson): boolean {
    return addBuilding3dLayer(style as unknown as TiltStyle);
}
