/**
 * Delad region-state: GPS-staden ur useRegion som grund, med MANUELLT stadsval
 * ovanpå (stadssidans "Visa på kartan", sökets stadsrad). Manuellt val vinner
 * över GPS tills det nollställs - samma princip som webbens users.city
 * ("manual vinner"), men bara under besöket.
 *
 * Startstaden (lib/startstad): kartan öppnar i staden man senast var i och
 * står still; GPS-svaret gör ETT hopp om man flyttat sig. `klar` är false tills
 * lagringen lästs - kartan väntar på den så första bildrutan redan ligger rätt
 * (ingen hoppande kamera från Stockholm).
 *
 * VALD startstad (lib/startval, webbens utils/startChoice - ägarbeslut 8/10
 * 2026): introts stadsval VINNER över GPS:en och Stockholm-fallbacken, och
 * med en vald stad ställs ingen platsfråga vid start alls (webbens "Vald
 * stad = ingen fråga alls") - GPS:en begärs först när användaren ber om den
 * ("Använd min plats" / "Återgå till min plats"). Hela prioritetskedjan bor
 * i lib/startval (utgångsStad) så den kan testas rent.
 *
 * STAD OCH PLATS (josefanderberg/VADKUL#275): startvalet är en av de 291
 * orterna. `city` är staden som bär flödet (länet, stadssidans länkar),
 * `plats` är var kameran står. Med GPS:en är platsen närmaste ort; annars
 * står kameran över staden.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { City, CityPoint } from '@vadkul/kontrakt';
import { läs, NYCKEL, skriv, useLagrad } from './lagring';
import type { Plats, Ställe } from './plats';
import { DEFAULT_CITY } from './regionVal';
import { sparadStartstad, tolkaStartstad } from './startstad';
import { lagratStartval, tolkaStartval, utgångsStad } from './startval';
import { useRegion } from './useRegion';

export interface RegionState {
    /** Staden flödet utgår från (prioriteten i lib/startval) - med en
     *  startort närmaste stad, Mora läser Dalarna via Leksand. */
    city: City;
    /** Där kameran står och vad plattan heter innan kartan rapporterat sin
     *  vy: startorten, annars stadens egen plats. Stabilt objekt. */
    plats: Plats;
    /** Flödets region (län-slug). */
    region: string;
    /** true när staden kommer ur en riktig GPS-fix (och varken manuellt val
     *  eller startval står i vägen). */
    fromGps: boolean;
    /** true när användaren valt stad själv (under besöket). */
    manuell: boolean;
    /** true när användaren själv bett om GPS-staden ("Återgå till min plats")
     *  - kartan räknar det som ett eget val och flyger dit, även när GPS:en
     *  landar i staden som redan visas (lib/startstad stadsbyteFlyger). */
    gpsValt: boolean;
    /** Startstaden och startvalet är inlästa - kartan kan ritas. */
    klar: boolean;
    /** Användarens position (första GPS-fixen), null utan behörighet. */
    minPos: { lat: number; lng: number } | null;
    väljStad: (city: City) => void;
    /** Hoppa till GPS-staden nu (begär plats om den saknas). Rör INTE
     *  startvalet - kartan öppnar fortfarande i den valda staden nästa start. */
    tillGpsStad: () => void;
    /** Den valda startorten (introts val), null = "där jag är"/aldrig frågat. */
    valdStartstad: CityPoint | null;
    /** Välj startort (null = "där jag är") - sparas och vinner över GPS:en. */
    väljStartstad: (ort: CityPoint | null) => void;
    /** Introt är klart (eller hoppat) - null tills lagringen lästs. */
    introKlar: boolean | null;
    /** Markera introt klart. Hoppade man över platsfrågan ställs den först
     *  vid nästa start - inte direkt efter att man sagt nej till den. */
    avslutaIntro: () => void;
    /** Ställ platsfrågan nu (introts "Använd min plats"). */
    begärPlats: () => void;
}

const RegionContext = createContext<RegionState | null>(null);

export function RegionProvider({ children }: { children: ReactNode }) {
    const [introKlar, setIntroKlar, introLaddad] = useLagrad(NYCKEL.välkomstKlar, false);
    const [platsBegärd, setPlatsBegärd] = useState(false);
    const [vald, setVald] = useState<City | null>(null);
    const [gpsVald, setGpsVald] = useState(false);
    const [valdStart, setValdStart] = useState<CityPoint | null>(null);
    const [start, setStart] = useState<Ställe | null>(null);
    const [klar, setKlar] = useState(false);

    // Med en vald startstad ställs platsfrågan ALDRIG vid start - bara när
    // användaren själv ber om platsen (begärPlats/tillGpsStad).
    const gps = useRegion(platsBegärd || (introLaddad && introKlar && klar && !valdStart));

    useEffect(() => {
        let aktiv = true;
        Promise.all([
            läs<unknown>(NYCKEL.startstad, null),
            läs<unknown>(NYCKEL.startval, null),
        ]).then(([rawStart, rawVal]) => {
            if (!aktiv) return;
            setStart(tolkaStartstad(rawStart, Date.now()));
            setValdStart(tolkaStartval(rawVal));
            setKlar(true);
        });
        return () => { aktiv = false; };
    }, []);

    const { city, plats, fromGps } = utgångsStad({
        manuell: vald,
        gps: gps.fromGps ? { city: gps.city, plats: gps.plats } : null,
        gpsVald,
        startval: valdStart,
        sparad: start,
        standard: DEFAULT_CITY,
    });

    // Staden och orten man landat i skrivs ner för nästa start (GPS eller eget val) -
    // aldrig när det är startvalet/fallbacken som visas, de är inga landningar.
    useEffect(() => {
        if (!klar) return;
        if (!vald && !fromGps) return;
        void skriv(NYCKEL.startstad, sparadStartstad({ city, plats }, Date.now()));
    }, [klar, city, plats, vald, fromGps]);

    const value = useMemo<RegionState>(() => ({
        city,
        plats,
        region: city.region,
        fromGps,
        manuell: vald !== null,
        gpsValt: gpsVald,
        klar,
        minPos: gps.pos,
        väljStad: setVald,
        tillGpsStad: () => {
            setVald(null);
            setGpsVald(true);
            setPlatsBegärd(true);
        },
        valdStartstad: valdStart,
        väljStartstad: (ort: CityPoint | null) => {
            setValdStart(ort);
            setVald(null);
            setGpsVald(false);
            void skriv(NYCKEL.startval, lagratStartval(ort));
        },
        introKlar: introLaddad ? introKlar : null,
        avslutaIntro: () => setIntroKlar(true),
        begärPlats: () => setPlatsBegärd(true),
    }), [city, plats, vald, fromGps, gpsVald, valdStart, gps.pos, klar, introLaddad, introKlar, setIntroKlar]);

    return <RegionContext.Provider value={value}>{children}</RegionContext.Provider>;
}

export function useRegionVal(): RegionState {
    const ctx = useContext(RegionContext);
    if (!ctx) throw new Error('useRegionVal kräver RegionProvider (rotlayouten).');
    return ctx;
}
