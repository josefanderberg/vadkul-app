# vadkul-app

React Native/Expo-appen för VADKUL — eventkartan för Sverige i fickformat.
Huvudrepot (github.com/josefanderberg/VADKUL) äger pipelinen, webben och
API:t; det här repot äger BARA appen. Plattformsplanen bor i huvudrepots
`docs/app-plattform-plan.md`, bootstrap-receptet i `docs/app-repo-bootstrap.md`.

@AGENTS.md

## Hårda regler

- **APPEN SÄLJER INGENTING.** Ingen boost-knapp, inga priser, ingen länk till
  köp. Betalningar sker på webben (Apples IAP-regler; hela resonemanget i
  plattformsplanen). STATUSORDET "Boostad" får däremot stå på boostade event
  (pillen på kortet, "Boostade"-blocket i listan) - ägarbeslut 4/11 2026,
  Josef: "jag ser hellre att det står boostad" (ersätter "Utvald"). Det
  berättar bara vad som hänt på webben och säljer inget.
- **Eventflödet läses ALDRIG ur Firestore.** Event kommer via CDN-flödet
  (`https://vadkul.se/api/events/app-<region>`) och `/api/event?id=` - samma
  egress-regel som huvudrepots CLAUDE.md. Läs aldrig hela kollektioner.
- **Användardata går via Firestore direkt** (ägarbeslut 8/10 2026, ersätter
  den gamla "allt via /v1-API:t"-regeln): `@react-native-firebase/firestore`,
  `/storage` och `/messaging` mot SAMMA dokument och rules som webben - konton,
  skapa/önska event, gilla, RSVP, vänner, chatt, push-tokens. Porta webbens
  `apps/web/src/services/*` och ange webbfilen i huvudkommentaren; ändras
  webbens dataform ska appen följa (EAS Update når gamla installationer).
  Aldrig firebase-js-SDK:t - bara RN Firebase (native). /v1-API:t
  (src/api/konto.ts) finns kvar men är inte längre vägen framåt.
  Firebase-apparna för `se.vadkul.app` är registrerade;
  GoogleService-Info.plist/google-services.json är publika värden och
  committas.
- **App Store först vid paritet med webben** (ägarbeslut 8/10 2026): appen
  går till TestFlight nu men skickas inte till granskning förrän konton,
  skapa event, push och det sociala lagret är med. Gaplistan bor i
  huvudrepots `docs/app-plattform-plan.md` §10.
- **KONTON_PÅ** i `src/lib/funktioner.ts` styr intro-sidan om konto,
  profilens kontosektion och /konto. Den slås på när profilen sparas via
  Firestore (8/10-beslutet) i stället för /v1/me. Riv inte koden.
- **Rapportvägen måste finnas** (App Store 1.2, appen visar användarskapade
  event): `components/Rapportera` under beskrivningen i eventkortet, mejl till
  hej@vadkul.se via `lib/rapportera`. Tas den bort faller granskningen.
  Samma regel för chatten (12/10 2026): långtryck på någon annans bubbla
  (publik och privat) öppnar `components/ChattMeny` - anmäl till
  `reports` + blockera till `users/{uid}/blocked` (`lib/moderering`,
  `data/moderering`); Vänner i profilen har Blockera och Häv. Riv inte.
- När kontot är på igen gäller: det är FRIVILLIGT (ägarbeslut 29/9), introt erbjuder det men
  "Fortsätt utan konto" finns alltid - Apples regel 5.1.1. Inloggning: e-post
  + Google överallt, Sign in with Apple bara på iOS (regel 4.8). Kontot
  raderas inifrån appen (Profil → Radera konto → DELETE /v1/me).
- **@vadkul/kontrakt är sanningen** för typer, stadslistan (regionvalet!),
  kategori-nycklarna och eventShareSlug. Definiera aldrig egna kopior.
  **Sedan 7/10 2026 ligger kontraktet INBAKAT i `kontrakt/`** i stället för att
  installeras från npm: 0.2.0 (konto.ts + organizer.ts) är aldrig publicerat,
  och EAS-molnbyggen kör `npm install` på Expos servrar där varken registryt
  eller en workspace-länk utanför projektet finns. Importerna ser likadana ut
  (`@vadkul/kontrakt` → tsconfig paths + vitest-alias), så ingen appkod ändras.
  **Redigera ALDRIG `kontrakt/` här.** Ändra i huvudrepots `packages/kontrakt`
  och kör `npm run kontrakt:sync`; `npm run kontrakt:check` faller om kopian
  glidit isär. Publiceras 0.2.0 på npm någon gång kan mappen och aliaset tas
  bort och beroendet läggas tillbaka.
- **Kartbesluten ärvs från huvudrepots `.claude/skills/kart-ui/`** — borttagna
  features återuppstår inte i appen. Kartan är MapLibre RN (aldrig Mapbox).
  Webbparitetens regler bor i lib/ med webbfilen angiven i huvudkommentaren
  (kartFilter ← matchesFilterFor/sources/optInZoom, harVarit ← isEventPast/autoDayBump,
  vy ← viewportTour/popularList, sok ← eventSearch, stadsPeriod/stadsHero/
  stadsSpotlight/stadsTopplista ← stadssidornas app/(v1)/evenemang/) - ändras
  webben ska kopian följa. `HERO_STÄDER` i lib/stadsHero är en KOPIA av
  webbens utils/cityPages (kartbildernas mittpunkter) - ny stadssida på
  webben = ny rad här, annars hamnar brickorna fel på bilden.
- **Titlarna står där webben ställer dem** (josefanderberg/VADKUL#261, 19/11
  2026, Josef: "titlarna både över, under och höger och vänster om
  eventmarkörerna ... och att de inte hamnar bakom något", på iOS och
  Android). `src/lib/etikettLagen.ts` är en PORT av webbens
  `apps/web/src/components/v2/v2MapLabel.ts` (lägena i webbens ordning,
  krockytorna över kropp och "+N"). MapLibre RN saknar
  `text-variable-anchor-offset`, så `components/KartBrickor` har ett
  titellager per läge plus en osynlig spärr mitt i kroppen som hindrar att en
  bricka får titel i två lager - ta inte bort spärren eller springan i
  krockytan, då dubbleras titlarna. Bilderna i `assets/hinder/` är
  genomskinliga och har exakt måtten i `HINDER_BILDER` (testat). Utzoomat
  sprids de tända brickorna med kontraktets `pickSpreadRevealKeys`, SAMMA kod
  som webben (#200), och hålet vid tryck/långtryck tänder kontraktets
  `CLOUD_REVEAL_MAX` (10 sedan VADKUL#315). Bytet går en och en som på
  webben (#309): förra hålets brickor släcks och de nya poppar fram i steg
  (`src/lib/halByte.ts`). Hålets brickor ligger därför i tio småkällor med en
  bricka var (`components/KartBrickor`, `HålPlats`): ny data i en källa tonar
  in alla dess symboler, så en gemensam källa hade blinkat i varje steg - slå
  inte ihop dem. Sedan #262 (19/11): lägena och deras ordning per
  sida av bilden bor i kontraktets `mapTitles` (titlarna växer mot mitten,
  brickans `side` sätts av lib/kartUrval.medSida), inga brickor tänds i
  `KARTANS_RAM` längs kanterna (kontraktets brickmått + appens krom - ändras
  kromet i src/app/index.tsx ska `KROM_RAM` följa), och titlarna är Open Sans
  Bold som på webben.
- **Brickorna och "+N" ligger i ett lager per `sort`-steg**
  (josefanderberg/VADKUL#351, 6/12 2026, Josef: "efter jag stannar [...]
  blinkar de till när titeln ska visas"). MapLibre Native har en bugg
  (maplibre/maplibre-native#5194): ett symbollager med symbol-sort-key
  placeras en gång per sorteringsvärde, och nyss omladdade symboler slipper
  intoningen bara i det första. Med alla brickor i ett lager visades de
  direkt när kartan stannat, gömdes ~0,3 s senare och tonades in igen. Stegen
  är `BRICK_SORT_STEG` i lib/kartlager (ett nytt `sort`-värde måste få ett
  steg där, annars ritas brickan inte - testat). Slå inte ihop lagren och ta
  inte bort sort-nyckeln ur brickornas stil (utan den ritar MapLibre efter
  skärmens y-led) förrän buggen är rättad i den MapLibre appen kör.
- **Brickorna bakas med WEBBENS ritkod**: `node scripts/baka-brickor.mjs`
  (headless Chrome ur huvudrepots node_modules) skriver assets/brickor/ +
  src/lib/brick*.generated.ts och emoji*.generated.ts. Redigera aldrig de
  genererade filerna. Markören visar eventets EGEN emoji som kortet (1/11
  2026): kropp + emoji sätts ihop i appen (lib/emojiBricka). Skriptet bakar
  emojierna som finns i appflödena just nu (scripts/brick-emojier.json
  krymper aldrig) - kör det då och då, en obakad emoji visar kategorins
  bricka. Lägg aldrig till ett npm-script för det: `scripts` i package.json
  ingår i OTA-avtrycket. **Den valda brickan är bakad i dubbel upplösning**
  (josefanderberg/VADKUL#340, 3/12 2026, Josef: "skitsvårt att se vilken man
  är på nu på apparna" -> "Baka 2x först"): vald-varianterna, en 2x-uppsättning
  av emojierna och `antal-*-2x` bakas i DPR 5 och ritas med vanliga
  `BRICKA_ICON_SIZE`, så den valda blir dubbelt så stor som webbens
  (`VALD_SKALA` i lib/brickor, samma tal i bakskriptet) utan uppskalning.
  **2x-emojierna ligger i ARK** (`assets/brickor/emoji2x-<n>.png`, 36 per
  ark, cellen i `EMOJI_LÄGE_2X`): EAS Update tar högst 1000 bilder per
  uppdatering, och 357 enskilda 2x-filer gav 1146 (publiceringen nekades
  3/12). Sammansättningen (lib/useEmojiBrickor) läser arket och klipper ut
  cellen (`emojiBricka.klipp`) för en vald kropp. Kolla antalet bilder i
  `eas update`-utskriften när nya emojier kommer in - taket är hårt.
  Skriptet kodar om PNG:erna förlustfritt med sharp ur huvudrepots
  node_modules (inte palett - appens PNG-läsare tar bara RGBA) och faller
  tillbaka på installerade Google Chrome när puppeteers egen saknas.
- **Symbolen är en egen ikon, inte emojin** (josefanderberg/VADKUL#371,
  ägarbeslut 8/12 2026, Josef: "skitbra ikoner. ha dem nu istället. byt på
  både app och web" och "byt dem i alla kategorier och framför titeln på
  eventen på alla sidor"). Webbens brickor ritar en vit linjeikon där emojin
  stod, och bakskriptet följer med: de färdiga brickorna bär kategorins ikon,
  och `ikonark.png` / `ikonark-2x.png` bär varje ikon för sammansättningen
  (vit med skugga för färgade kroppar, en mask som appen färgar med kroppens
  bläck för de ljusa och de valda - `emojiBricka.ikonLager`, `KROPP_BLÄCK`).
  Vilken emoji som får vilken ikon skrivs av ur webbens
  `apps/web/src/utils/brickaIcons.ts` till `src/lib/ikonNycklar.generated.ts`
  - ändra aldrig tabellerna här, ändra på webben och baka om. `lib/symbol`
  är porten av uppslaget (emojins egen ikon, annars kategorins, annars
  `RESERVIKON` = Övrigts glitter - aldrig emojin, VADKUL#421/#439).
  I listor, kort och kategorirader ritar `components/SymbolIkon` den lösa ikonen
  (`assets/ikoner/<namn>.png`, vit, färgad med tintColor): appen har ingen
  SVG-modul, och en ny native-modul går inte ut som OTA. Lägg inte tillbaka
  emojin på brickor, i kategorirader eller framför titlar. Guldtestet i
  `emojiBricka.test` (kropp + ikon = webbens bricka) håller ihop kedjan.
- **Inga emojis någonstans** (josefanderberg/VADKUL#439, ägarbeslut 9/12
  2026, Josef: "jag vill inte ha några emoji ikoner kvar någonstans, på varken
  webb eller app"). Gränssnittets symboler ritas med `components/Ikon` (SF
  Symbols / Material Symbols) eller `SymbolIkon`, vädret via `lib/vaderIkon`.
  Alert-titlar, delningstexter och tomtexter har ingen emoji. Emojin lever bara
  kvar som DATA som väljer ikonen (eventens emoji, `kategorier`, `kartFilter`).
  Textglyfer som ✕ ✓ ★ ♥ ← → räknas inte som emoji. Stjärnbrickorna
  (`bricka-*-stjarna*`, `kropp-*-stjarna*`) är bakade med webbens ritade
  guldstjärna (VADKUL 8af3d017). Webben ritar märket FÖRE ikonen, samma
  ordning som sammansättningen här - annars går guldtestet rött där stjärnan
  når in i ikonens hörn (Fest, Familj).
- **Bildbrickorna är webbens** (josefanderberg/VADKUL#443, 9/12 2026, Josef:
  "ser inga bildeventmarkörer"; webbens #383/#389/#393/#404/#407/#411). Från
  zoom 13 visar en tänd bricka eventets bild när det pågår eller börjar inom
  2 h, och när det är populärt eller bland de fem högst rankade i kartans
  bild (appflödets `rs`, aggregatets `ps ?? rs`) - på alla dagar, även idag
  sedan VADKUL#449.
  Reglerna är en port i `lib/bildBrickor` (testad, webbfilerna i
  huvudkommentaren). Bilden är en vy på kartan (`components/BildBricka`,
  samma droppe som den valda i `components/BildDroppe`) ovanpå platsens
  GL-bricka, lika stor som den valda symbolbrickan; den valda med bild är
  alltid störst. Krockytorna ritas i källan `events-bild` i
  `components/KartBrickor`, så grannarnas titlar viker undan. Brickkällan
  rörs inte (#187). Högst `BILDBRICKOR_MAX` (12) samtidigt, närmast mitten -
  varje bildbricka är en egen vy med en bild att ladda. Högens bilder växlar
  i brickan (4 s per bild, 0,8 s övertoning, VADKUL#445 - webbens #410), och
  bildbrickor närmare än droppens bredd slås ihop till en hög på ledarens
  plats (`slåIhopHögar`, webbens #399), räknat i världspunkter vid zoomen.
  Grannarnas vanliga GL-brickor står kvar under droppen. ETIKETTEN under
  spetsen - titeln och raden med tiden som gul chip, Gratis som grön och
  "Arrangör · pris" (webbens #425, `lib/bildEtikett`, testad) - ritas i
  bildbrickans vy, inte i kartans titellager. Den står DÄR DEN FÅR PLATS
  (#446, webbens #406): under, inåt mot mitten, utåt eller över, och står
  kvar så länge läget är fritt (`lib/bildEtikettLage`, testad) - lägena
  räknas med kartans projektion när kartan stannat, bland de andra
  bildbrickorna, brickornas kroppar och den valda. SOM WEBBEN (VADKUL#454,
  12/12, Josef: "Tycker webbversionen placerar dem mycket bättre"): sidans
  ordning är kontraktets `TITLE_PLACEMENTS_BY_SIDE` med de raka lägena (vid
  kanterna inåt först), krockrutan är titelns och radens uppskattade mått
  (`etikettMått`, största över högen) och RYMS INGET LÄGE GÖMS ETIKETTEN
  (`'dold'`, som när webbens krockmotor släpper en text) - den tvingas
  aldrig fram bakom en droppe eller ovanpå brickor. Texten har en riktig
  kontur (`components/KonturText`, åtta förskjutna kopior - en textskugga
  syntes för dåligt på telefonen). Titeln läggs ut i en FAST bredd
  (`bredd={BILDETIKETT_B}`): kopiornas `width: '100%'` räknades mot
  etikettens tillgängliga bredd, och korta titlar fick sina mörka kopior
  långt till höger (VADKUL#454, Josef 12/12: "De konstiga skuggorna"). Krockytan `hinder-bildetikett` (källan
  events-bild) följer läget och håller undan grannarnas titlar och platsens
  vanliga titel; ändras etikettens mått ska bilden göras om
  (etikettLagen.test kontrollerar den).
- **Platserna beror aldrig på kartans ruta** (josefanderberg/VADKUL#454, 11/12
  2026, Josef: "Appen laggar asmycket så fort man zoomar ut och in"). `platser`
  i src/app/index.tsx är HELA landets brickor; allt som beror på rutan
  (dagens bästa i bild, urvalet kring mitten) läggs på de tända brickorna
  efteråt (`medDagensBästa`, `väljBrickor`). #449 lade rutans urval i
  byggBrickor, och då byggdes alla platser i Sverige om vid varje zoomstopp.
  Bildbrickornas vy RASTRERAS INTE: det prövades 11/12 och backades 12/12
  (Josef: "textskuggorna till titlarna helt off") - en rastrerad vy klipps
  vid sin kant, och konturtextens kopior och droppens skugga kladdade.
  Urvalet kring mitten räknas från KAMERANS mitt (`kameraMitt` från
  `vy.center` när kartan stannat), aldrig från den omslutande rutans mitt:
  lutad sträcker sig rutan långt uppåt, och då blev allt i nedre halvan
  prickar (Josef 12/12: "om de är under 50% av skärmen, så minimeras de
  till prickar"). Fotobrickornas plats får ingen karttitel (`utanTitel`,
  `lib/titelUttryck.medUtanTitel`) - titeln står i fotobrickans vy, och
  annars kom platsens titel med under spetsen (dubbla titlar).
  Bildbrickorna släpps in en i taget (Josef 12/12: "Det laggar när jag
  zoomar ut och in"): vid zoom 13 monterades upp till tolv på en gång, och
  sedan #449 är de fler även idag. `useBildInslapp` (lib/bildInslapp, testad)
  låter de som står stå kvar, tar bort de som fallit direkt och släpper in
  de nya med `BILD_INSLÄPP_MS` emellan. Bara vyerna väntar - etikettlägena
  och krockytorna räknas på hela `bildPlatser`. Rendera inte `bildPlatser`
  direkt igen.
  Kartans bildregister är DELAT (`lib/bildDelar`, 12/12): ett ändrat
  `<Images>` skickas om helt till den native kartan (JS löser varje bild,
  iOS bygger om registret på huvudtråden), så de fasta bilderna
  (`FASTA_KARTBILDER`), chipen och brickbilderna (delar om högst 64) har var
  sitt. Lägg aldrig ihop dem i ett register igen.
- **Gränsen vid zoom 13 bygger inget om** (josefanderberg/VADKUL#454, 11/12
  2026, Josef: "Det laggar fortfarande för mycket på kartan på appen"). Från
  `OPT_IN_KARTA_MIN_ZOOM` (13, #386) ritar kartan även kyrkan, PRO och Korpen.
  Förut räknades underlaget om när zoomen passerade 13, och då byggdes hela
  landets platser om och prickarna (upp till ~1 MB) skickades om till den
  native kartan vid varje passage. Nu räknas inzoom-läget fram innan gränsen
  (från zoom 12, sedan står det kvar), underlaget delas i gemensamma platser
  och de platser källorna ändrar (`lib/inzoomPlatser`), och prickarna går i
  tre källor - de två delarna tänds och släcks av kartan själv
  (`maxzoom`/`minzoom` på lagren). Gör inte kartans platser, prickar eller
  moln (`KartMoln` får `iPeriod`) beroende av `inzoom` igen. Prickkällornas
  `data` är färdiga strängar och lagrens `style` konstanter (`PRICK_STIL`):
  `GeoJSONSource` gör annars `JSON.stringify` på hela landet vid varje
  rendering. Minuten (useNu) bygger bara det som syns: perioderna behåller
  samma lista när eventen är desamma (`useSammaLista`), och den dolda sidans
  del står still tills gränsen passeras (`useKlockaNärSynlig`,
  lib/useStillaUnderlag).
- **Tidsraden under titlarna är webbens** (josefanderberg/VADKUL#446, webbens
  #270/#383/#389/#393/#415/#419/#425). Under varje titel: det som pågår
  eller börjar inom 2 h har tiden som GUL CHIP, Gratis som GRÖN CHIP och
  sedan bara ett pris som inte är gratis; 2-5 h står "om 3 h" ljusgrått; de
  populära och de bästa i bild som inte börjar snart får klockslaget som chip
  (på alla dagar, även idag sedan VADKUL#449).
  Raden räknas i `lib/brickRad` (testad) och står i brickans egenskaper
  (chip, chipText, gratisChip, rad, radGul, harRad). **Kartans titlar ritar
  raden som FÄRGAD TEXT, inte som chipbilder** (josefanderberg/VADKUL#454,
  12/12 2026, Josef med felsökningspanelen: "Det är Chip i titlarna som är
  felet. Slår jag av det så går det perfekt igen"): bilder i titeltexten
  (`image` i format-uttrycket) fick kartan att lagga vid varje zoom på
  iPhone. `TITEL_TEXT_SOM_TEXT` i `lib/titelUttryck` (testat med MapLibres
  egen tolk): tiden varmt gul, Gratis grön, priset ljusgrått. Lägg aldrig
  tillbaka bilder i titlarnas text-field. Det gamla uttrycket med chipen som
  BILDER (`TITEL_TEXT`) finns bara bakom felsökningens brytare "Chip som
  bilder" (`lib/felsokning`, av som standard). Chipen är förbakade med webbens ritkod:
  `node scripts/baka-chip.mjs` skriver assets/chip/ + `chipBilder.generated`
  (arken, cellerna och de fasta) + `chipTexter.generated` (texterna, utan
  require - logiken och testerna läser dem). 25 tidstexter och klockslag i
  femminuterssteg ligger i TVÅ ARK (EAS Update tar HÖGST 1000 bilder per
  uppdatering - 316 lösa chip gav 1199 och nekades 9/12) som
  `lib/useChipBilder` klipper ut till cachemappen och registrerar i skala 2
  (webbens CHIP_PIXEL_RATIO); båda arken direkt (klockslagen behövs idag).
  Gratis och den genomskinliga bildplatsen (chip:none) är vanliga bilder som
  finns från start. Ett klockslag utanför stegen står som gul text. Inget npm-script (OTA-avtrycket). Brickor med
  rad får bara de raka titellägena (#415). Den valda har sin inforad
  "19:00 · Arrangör · pris" under titeln (#377, `valdInfo`). Bildbrickornas
  etikett ritas i vyn (se ovan).
- **Döp aldrig något till `Symbol`** (josefanderberg/VADKUL#378, 8/12 2026).
  Appen byggs med React Compiler, som skriver `Symbol.for(...)` i varje
  memoiserad komponent. En import eller funktion som heter `Symbol` skuggar
  den globala, och då kraschar varje komponent i filen med "undefined is not
  a function" (eventkortet visade "Något gick fel" efter #371-OTA:n). tsc och
  vitest ser det inte - `src/lib/globalaNamn.test.ts` läser källkoden och
  vaktar. Ikonkomponenten heter därför `SymbolIkon`.
- **Molnen är webbens molnlager** (josefanderberg/VADKUL#233, ägarbeslut 14/11
  2026, Josef: "ta hela moln designen. alltså den för webb. alltså exakt så
  likt som möjligt"). Var molnen står, zoomkurvan, knuffen och skuggan räknas
  av kontraktets `eventClouds` - SAMMA kod som webben, så en molnkonstant
  ändras i huvudrepot och hämtas med `npm run kontrakt:sync`, aldrig här.
  `src/lib/moln.ts` + `src/lib/molnMotor.ts` + `src/components/KartMoln.tsx`
  är en port av webbens ritlager (`apps/web/src/components/v2/v2MapClouds.ts`)
  - ändras det ska kopian följa. Molnbilderna bakas med webbens ritkod:
  `node scripts/baka-moln.mjs` skriver assets/moln/ + src/lib/moln*.generated.ts
  (redigera aldrig de genererade filerna, och inget npm-script - se brickorna).
  **Ändras molnlagret här eller på webben: kör `node scripts/jamfor-moln.mjs`**
  (15/11 2026, Josef: "molnen ska ut på apparna och se och fungera likadant").
  Det kör webbens riktiga ritlager på en MapLibre-karta och appens motor
  bredvid varandra i headless Chrome, på samma klocka, och jämför bild för
  bild: start, tryck, valt event, zoom, panorering, vriden och lutad karta.
  Det är sättet att SE molnen utan simulator. Det mäter inte hur fort
  telefonen hinner med eller hur långt molnen släpar efter kartan.
  Lagret ligger OVANPÅ kartan, alltså även ovanpå brickorna (på webben ligger
  de emellan): därför tunnas molnen ut över tända brickor (`brickTunning`).
  Ta inte bort det, då hamnar brickorna i dimma. Besluten om molnen (glesa,
  sidomoln i majoritet, mjuk knuff, solen i mitten) står i huvudrepots
  `.claude/skills/kart-ui/`.
- **Platsskyltarna och marktäcket är webbens** (josefanderberg/VADKUL#234,
  14/11 2026, Josef: apparna ska bli som webben, "med moln och skyltar för
  badplats osv"). Skyltarna (vilka som finns, zoomstegen, lagren i stilen,
  vilken skylt ett tryck träffar) räknas av kontraktets `poiSigns` - SAMMA kod
  som webben, så en ändring görs i huvudrepot och hämtas med
  `npm run kontrakt:sync`, aldrig här. `src/lib/kartSkyltar.ts` lägger lagren i
  stilen och `src/components/SkyltRuta.tsx` är rutan vid tryck. Skyltbilderna
  bakas med webbens ritkod: `node scripts/baka-skyltar.mjs` skriver
  assets/skyltar/ + src/lib/skylt*.generated.ts (redigera aldrig de genererade
  filerna, och inget npm-script - se brickorna). `src/lib/kartMarktacke.ts`
  (skog och öppna fält utzoomat) är en PORT av webbens
  `apps/web/src/utils/mapLandcover.ts` - ändras webben ska kopian följa.
  Webbens djupare kakel (utils/deepTiles) finns inte här: appens MapLibre har
  inget eget kakelprotokoll. Bara huvudkartan ber om skyltarna
  (`fetchThemeParkStyle({ skyltar: true })`) - en karta som inte laddar
  SKYLT_BILDER i Images ska inte göra det, då står bara namnen kvar.
- **Hyrda hus och mindre prickar** (josefanderberg/VADKUL#488 och #487, 29/12
  2026): båda ur kontraktet (`hyrdaHus`, `prickar`). Husen läggs i stilen av
  `medLoggskyltar`, trycket räknas av `hyrtHusVid`. Varorna och priserna tas
  bort i `läsLoggskyltar`: appen säljer inget. Lägg inte in dem utan ägarbeslut.
- **Loggskyltarna är webbens** (josefanderberg/VADKUL#333, 21/12 2026, Josef:
  "bygg skyltarna i appen också"). Listan är webbens `/api/skyltar` och lagren
  kontraktets `loggskyltLayers` (en per nivå, ett steg före webben), lagda i
  stilen av `lib/kartLoggskyltar` (`medLoggskyltar`, samma stil tillbaka utan
  skyltar). Appen har ingen canvas, så webben ritar varje skylt färdig på
  `/api/skyltar/bild` (kontraktets `loggskyltBildHref`, 3x) och kartans eget
  `<Images>`-register hämtar den - inga bilder i appbunten (EAS-taket). Ändras
  ritningen på webben höjs kontraktets `LOGGSKYLT_BILD_VERSION`. Rutan vid
  tryck (`components/SkyltRuta`) märker skylten Annons; husskyltarna säger
  bara att platsen är ledig - inget pris, ingen länk (appen säljer inget).
  Husskyltarna är en serie, en åt gången (Josef 21/12): webbens Gatan bär
  priset, appen byter dess text mot "Din skylt här?" (`läsLoggskyltar`).
  Husskyltarna följer webbens zoom (10, 12, 14; `HUSSKYLT_APP_MIN_ZOOM`), inte
  ett steg före (Josef 22/12: "så man ser den första skylten när kartan laddas
  på appen" - kartan öppnar på zoom 11). De tecknade tänds ett steg före.
  Loggskyltarna krockar inte (VADKUL#465, Josef 21/12: "alltid synas, men med
  ett lägre z-index"): kontraktets lager har allow-overlap + ignore-placement,
  och de ligger i stilen under brickornas lager, så brickorna ritas ovanpå.
- **Kartan lutar sig nära inpå och husen blir 3D, som på webben**
  (josefanderberg/VADKUL#296, 27/11 2026, Josef: "när man zoomar in så ska
  kartan vinklas och visas i 3d när man kommer nära, med en mjuk övergång,
  precis som på webben"). Kurvan och huslagret är kontraktets `cameraTilt` -
  ändras i huvudrepot och hämtas med `npm run kontrakt:sync`. Appens MapLibre
  saknar webbens `transformCameraUpdate`, så `src/app/index.tsx` sätter
  lutningen själv med `src/lib/kartLutning.ts`: löpande medan fingrarna nyper,
  med i varje eget kamerahopp (`kameraMål(zoom)` - ett nytt `flyTo`/`easeTo`
  med zoom ska använda den, annars landar iOS på fel zoom) och en kort
  utjämning när kartan stannat. `touchPitch` är av: kartan äger lutningen.
  Bara huvudkartan ber om husen (`hus3d: true`).
- **Stadssidans kartbild har en veckoversion i adressen**
  (josefanderberg/VADKUL#297): bildcachen frågar aldrig om en adress den redan
  har, så utan `?v=` nådde omrenderade bilder (skyltarna, #267) aldrig gamla
  installationer. Ta inte bort den.
- **Vädret i stadsplattan är webbens** (josefanderberg/VADKUL#237, 15/11 2026;
  webbens #202 och #221). Dagchipet visar SMHI-vädret för ORTEN i plattan
  på samma rad som dagen, i liten stil ("IDAG", vädersymbol och "3°", VADKUL#344; stod på
  egen rad under dagen 3/12, #342) - aldrig användarens position, och inte i "Sverige" eller
  veckovyn. Veckomärket "1v+" står upphöjt efter dagen i plattan och i
  dagväljaren från 7 dagar fram (`lib/veckorFram`, `components/VeckoMarke`,
  port av webbens utils/weeksAhead + WeeksAheadBadge, #311). Tolkningen av prognosen, valet av timme, vad som visas medan en ny
  ort laddas och minnet kring hämtningen räknas av kontraktets `smhiWeather` -
  SAMMA kod som webben, så en ändring görs i huvudrepot och hämtas med
  `npm run kontrakt:sync`, aldrig här. `src/api/smhi.ts` hämtar,
  `src/lib/useStadsVader.ts` är hooken (port av webbens
  `apps/web/src/hooks/useCityWeather.ts`), `src/lib/stadsVader.ts` väljer orten
  och `src/components/PlattVader.tsx` ritar. **Vädret håller sin plats vid
  ortsbyte** (Josef 13/11: "kan du inte ha en placeholder"): medan den nya
  ortens prognos hämtas står förra ortens väder kvar nedtonat, och före första
  svaret ritas en osynlig utfyllnad - dagchipet får aldrig byta bredd under
  laddningen. Töm aldrig vädret medan en ny ort laddas. SMHI:s data är CC BY
  4.0: krediten "Väder SMHI" i profilens Om-ruta ska stå kvar.
- **Vädret över kartan är webbens** (josefanderberg/VADKUL#308, 3/12 2026,
  Josef: "den visuella effekten på moln och sol, snö och regn som är på
  webben. det ska ju vara på apparna också"). Snö och regn faller över kartan
  när dagchipets väder säger det, solglöden tänds i klart väder dagtid, molnen
  blir tunnare i klart väder och tätare i mulet, utzoomat följer varje moln
  SMHI:s molnighet för sin trakt (webbens #314), och vid dagbyte spelas
  dygnssvepet (kl 12 dagen före till kl 12) så molnen, nederbörden och solen
  följer timme för timme. Plattans väder sveper INTE med - det hoppar direkt
  till den nya dagen (VADKUL#344, Josef 3/12: "tempen och den väderikonen kan
  ju bara direkt hoppa till dagen efter, så rör det sig inte så mycket där
  uppe"). Vad symbolen betyder,
  partiklarna, solstyrkan, molntjockleken, svepets ramar och rutnätets
  tolkning räknas av kontraktets `weatherPrecip`, `smhiWeather` och
  `cloudCover` - SAMMA kod som webben, så en ändring görs i huvudrepot och
  hämtas med `npm run kontrakt:sync`, aldrig här. Portarna med webbfilen i
  huvudkommentaren: `components/KartVader` (← MapPrecipitation, Animated på
  native-tråden, ingen JS per bildruta), `lib/vaderPartiklar` (← CSS-fallet),
  `lib/useVaderSvep` + `lib/vaderSvep` (← useWeatherSweep), `lib/useMolnighet`
  (← useCloudCover), och tjockleken i `lib/moln` + `lib/molnMotor` (←
  v2MapClouds setThickness/setCover). Solglöden är webbens `.map-sun`-gradient
  bakad till `assets/vader/sol.png` med `node scripts/baka-sol.mjs` (inget
  npm-script - se brickorna); React Native har inga CSS-gradienter och ett
  gradientpaket vore en native-modul. Ingen dygnsklocka under plattan (webbens
  #317) och ingen testknapp i appen (webbens är bara i dev). Med minskad
  rörelse döljs nederbörden och svepet hoppar till slutet, som på webben.
- **Kartvalet i profilen är webbens** (josefanderberg/VADKUL#459, 16/12 2026,
  Josef: "kan du göra så man har alternativ för vilka skyltar som man visar,
  och om man vill ha väder och moln. så man kan bestämma det själv i
  profilen."). "Kartan visar" i profilen (`components/KartValSektion`, port
  av webbens KartValSection) slår av vädret, molnen och skylttyperna. Valet
  tolkas av kontraktets `kartVal` - SAMMA kod som webben, ändras i huvudrepot
  och hämtas med `npm run kontrakt:sync`. `lib/kartValContext` håller och
  sparar valet (enheten + users.kartval, kontot vinner). Appens MapLibre kan
  inte byta filter på ett lager som kom med stilen, så skyltvalet läggs i
  stilens JSON (`lib/kartSkyltar` medSkyltVal): inget avslaget = samma stil,
  så kartan laddar bara om stilen när någon faktiskt ändrar valet.
- **EAS dev build, aldrig Expo Go** — kartan/push är native-moduler.
- Inga tokens i AsyncStorage (lib/lagring är bara för inställningar) — RN
  Firebase håller sessionen i nyckelringen/Keystore själv.

## Test & verifiering

- `npx tsc --noEmit` + `npm test` (vitest, ren logik — inget nät i tester)
  före varje "klart". Ny ren logik (lib/, api/-hjälpare) får tester direkt.
- **UI verifieras genom att granska koden, aldrig i simulatorn** (ägarbeslut 11/10 2026, Josef: "det tar så mycket på min dator. kontrollera koden istället"). Starta inte iOS-simulatorn, Android-emulatorn eller `expo run:*` om Josef inte uttryckligen ber om det. Josef testar själv på telefonen via TestFlight. Aldrig Expo Go.
