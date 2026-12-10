# Forma — sažetak projekta za sljedećeg agenta

## Korisnik
- Govori hrvatski (dalmatinski), **ne programira**: upute mu daj korak po korak i jednostavno. Odgovaraj na hrvatskom.
- Koristi **iPhone**, Safari, app instaliran na početni zaslon (PWA).
- Ima smjene na poslu (**samo jutarnja i popodnevna, NEMA noćne**), igra sport (pickleball, padel, nogomet; pretpostavka: golman).
- Ima **diskus herniju C5–C6**: bez opterećenja vrata, bez teških potisaka iznad glave i bez aksijalne kompresije.
- Oprema: girja 12 kg, jedna podesiva bučica do ~15 kg, klupa sa šipkom, prostirka, žuta Decathlon traka, roler. Trenira u podrumu.
- Trenutno je u **fazi vlastite težine**: kratki odmori, krugovi, želi se zadihati.
- Prehrana:
  - post **12:12**, prozor se pomiče prema smjeni;
  - cilj: **skinuti mast i graditi mišić**;
  - prati protein i vlakna;
  - **ne voli tunu iz konzerve ni brokulu**;
  - protein u prahu koristi samo u zobenoj kaši;
  - tijekom posta pije vodu, crnu kavu i čaj.

## Gdje je kod
- Repo: `barta71/cijene-split`, grana `claude/training-mobility-image-app-of4bd3`, mapa `trening-app/`.
- Build ide u `docs/` u rootu repoa. Commitaj i taj izlaz: GitHub Pages servira `/docs` s te grane.
- Javni link: https://barta71.github.io/cijene-split/
- Korisnik je Pages uključio ručno; Claude nema dozvolu za Pages API.

## Stack
- Vite 8, React 19, TypeScript (`tsc --noEmit`).
- Dexie 4 (IndexedDB, baza `forma`), fflate (ZIP backup), vite-plugin-pwa (offline).
- Build: `cd trening-app && npm install && npm run build` (radi `tsc --noEmit && vite build`).
- Dev: `npx vite --port 5173`.
- Hash router u `src/App.tsx`. Donji izbornik ima tabove Danas, Kalendar, Prehrana, Vježbe, Snimke i Napredak.
- `useLive` je Dexie `liveQuery` hook (`src/db.ts`).

## Glavne datoteke (`trening-app/src/`)

**`db.ts`**
- Tipovi i Dexie shema, trenutno verzija 3. Tablice: `kv` (postavke), `days`, `checkins`, `logs`, `media`, `exstate`, `events` i `meals`.
- `Settings` i `DEFAULT_SETTINGS`:
  - smjene `shiftJ/P` (stare postavke mogu još imati `shiftN`, ignorira se);
  - prehrana: `kg, cm, age, protPerKg, fiberT, fastH, fastShift, eatStart, dislikes`;
  - `geminiSetup`: je li korisnik postavio Gemini (vodič u 3 koraka ili kompaktni gumbi).
- Spremljeni obroci: `FavMeal {id, name, items}` u `kv` ključu `favs` (ulazi u backup); `getFavs`, `saveFavs`, `useFavs`.
- `MealItem`: `p` protein, `f` vlakna, `k` kcal, opcionalno `c` ugljikohidrati i `m` masti (iz Geminija; `FOODS` ih nema). `Meal.src` može biti `'gemini'`. `regram` skalira i `c`/`m`.

**Podaci (`data/`)**
- `data/exercises.ts` + `exercises2.ts`: 81 vježba s parametrima SVG animacije (`anim/figure.tsx`).
- `data/sessions.ts`: predlošci treninga:
  - vlastita težina: BW_A/B/C/U;
  - s opremom: A/B/C/G;
  - mobilnost i istezanje: HIPS, MOB, STRETCH, NECK;
  - reseti R_*; utakmica MATCH_*.
- `data/foods.ts`: `FOODS` (90 namirnica, vrijednosti na 100 g: p, f = vlakna, k = kcal) i `IDEAS` (20 ideja za obroke).

**Logika (`engine/`)**
- `engine/build.ts`: priprema treninga za izvođenje: kratka ili minimalna verzija, energija, krugovi.
- `engine/planner.ts`: prijedlog za danas.
- `engine/calendar.ts`:
  - slobodni prozori i predloženi termin;
  - `deriveDay`: tip dana iz događaja;
- `engine/nutrition.ts`:
  - `targets()` računa ciljeve;
  - `eatWindow()` daje prozor jela prema smjeni (jutarnja / popodnevna / slobodan dan; noćna je uklonjena);
  - `fastStatus()`, `suggestIdeas()`, `itemFrom()`, `regram()`.

**Ekrani (`screens/`)**
- `screens/Nutrition.tsx`: ekran Prehrana, `GeminiCard` (vrh ekrana), `PasteSheet` (textarea rezerva), `MealEditor` (ima datum `data-testid="meal-date"` + vrijeme; spremanje mijenja `date` i `ts`), `FoodPicker`, `GoalsSheet` (ima i „Kopiraj upute“), `NutritionCard` (na ekranu Danas), `FavCard` (odjeljak „💾 Spremljeni obroci“ na vrhu ekrana Prehrana, iznad GeminiCard; prikazuje i namirnice: „✓ Pojeo sam“ = jedan tap upiše obrok sada; ✏️ za brisanje). U `MealEditor` gumb „💾 Spremi u Spremljene obroke“ (pita ime).
- `screens/Calendar.tsx` (ruta `#/raspored`): prikazi **Dan / Tjedan / Lista** (spremljeno u `localStorage.calView`). Dan i Tjedan koriste `components/TimeGrid.tsx` (mreža po satima kao Google Calendar: blokovi s preklapanjem, crvena crta „sad“, prijedlog treninga isprekidano, obroci kao 🍽️ oznake). Tap na prazno = novi događaj u to vrijeme; FAB ＋ dolje desno. Ponavljanje: svaki dan 1/4 tj., Pon–Pet 4 tj., tjedno 4/8/12 (`addEventDates` u `engine/calendar.ts`). Bilješka na događaju (`CalEvent.note`). Novi tipovi događaja: `trening`, `osobno`, `faks` (🎓; imena kolegija pamti u kv `faksNames`, novi faks po defaultu tjedno 12 tj.). `utakmica` se ne nudi; `sport` se zove „Termin“ (Pickleball, Padel…), tip dana `ekipa` = „Termin“. Smjene: jutro 07–15, popodne 15–00, pet/sub 15–01 (`shiftTimes()` u `engine/calendar.ts`; postavke migrirane na `sv: 4`).
- `Sheet` (components/ui.tsx) i FAB idu preko `createPortal` u `<body>` (iOS: fixed unutar .scroller krivo prima tapove).
- `screens/Goals.tsx` (`#/ciljevi`, gumb u Vježbe i Napredak): ciljevi iz `data/goals.ts` (16 testova, razine 🥉🥈🥇; bench u množiteljima tjelesne težine), kartica „Spreman za bench?“ (auto: 20 sklekova + plank 60 s; ručne kvačice). Rezultati u kv `goals` `{res, check}`.
- `screens/Builder.tsx` (`#/slozi`, `#/slozi/<key>`): slagač vlastitog treninga (kružno ili serije, zagrijavanje `BW_WARM`, ↑↓, picker vježbi) + „Pitaj Gemini“ (kopiraj upit → zalijepi JSON). Logika u `lib/custom.ts`: `toTemplate/fromTemplate`, `trainingPrompt`, `parseTraining` (tolerantan), spremanje u kv `customTpl`; `loadCustom()` u `App.tsx` pri startu upisuje ih u `TPL` (ključ `U_*`), pa rade `#/start/<key>` i Runner.
- Ostali ekrani: Runner (timer, hr glas), Calendar, Today, Library, Media (video, anotacije, kutovi, usporedba), Stats i Settings.

**Pomoćno (`lib/`)**
- `lib/gemini.ts`: tok „Obrok iz Geminija“ (Claude API/SDK je uklonjen, app nema AI poziva):
  - `geminiPrompt(dislikes)`: hrvatske upute za Gem (JSON format + popis ID-jeva iz `FOODS`);
  - `parseGemini(text)`: tolerantan parser (```json blok, JSON u tekstu, pametni navodnici, zarezi na kraju, hr/en ključevi, markdown tablica, obični redovi tipa „Piletina 150 g – 46 g proteina…“). Vraća `{ title, items, comment }` ili `null`;
  - ako je `id` iz `FOODS`, emoji i „često“ se vežu uz namirnicu, ali se koriste Geminijeve vrijednosti.
- `lib/backup.ts`: ZIP backup koji uključuje `meals` (stari `aiKey` izbacuje); zatim CSV i ICS izvoz.

**Otkaz i progresija** (`#/otkaz`, gumb na Danas i Vježbe)
- `lib/fail.ts`: stanje u kv `fail` = `{ex: FEx[], log: FLog[], status}` (ulazi u backup). `FEx`: oprema `eq` bw/db/kb/band, `kg`, `reps`, tempo `ecc`-`pause`-X-0, `sets`, `variant` + `ladder`, `day` A/B. `DEFAULT_EX` = 10 vježbi bez zgibova/dipsa, vrat-sigurno.
- `suggest()`: vrh raspona + čista forma + RIR≤1 → spuštanje do 4 s → pauza do 2 s → +`dbStep` kg (do `dbMaxKg`, tempo reset) → teža varijanta. 2× ispod min → korak natrag.
- Gemini: `geminiExport()` (tekst + traženi JSON `{changes, add, remove, comment}`), `parseGeminiPlan()` (koristi `jsonCandidates/tryJson` iz `lib/gemini.ts`), `applyPlan()`.
- `screens/Fail.tsx`: kartica stanja (umor, smjena, utakmica, bol), Gemini Sync (testid `gem-copy`, `gem-paste`, `gem-ta`, `gem-plan`, `gem-apply`), kartica po vježbi (`fx-<id>`, `log`, `sug`), EditSheet.

## Redizajn 2026-12 (Šalabahter + Danas)
- Novi predlošci `FB_A` (Trening A), `FB_B` (Trening B), `FB_X` (Gornji BW ekspres) u `data/sessions.ts`; zagrijavanje `FB_WARM` (4 min). Faza `hibrid` (default, migracija `sv: 5`) → rotacija A↔B, `upperFor` = `FB_X`. Stari BW_* preimenovani u „Krug A/B/C“.
- Nove vježbe u `exercises2.ts`: `diamond_pushup`, `band_face_pull`, `back_ext_floor`, `elbow_press`, `loaded_bridge`. Varijante za goblet/sklek/veslanje/RDL preimenovane (bez tempo/pauza varijanti — to su sad stupnjevi).
- `lib/ladder.ts`: „Ljestve opterećenja“ 1 Volumen · 2 Tempo · 3 Pauza · 4 Poluga/kg; stupanj u `ExState.lvl` (exstate, ulazi u backup). `levelUp` s 4. → +1 kg (do 15) ili teža varijanta i natrag na 1.
- `screens/Cheat.tsx`: `#/salabahter` (zadnji viđeni ili FB_A): segment A/B/Gornji BW, sklopivo zagrijavanje, kartice s badgeom, 4 stupnja, − Lakša / Teža +, „✓ Svladano“; linkovi na Otkaz, Vježbe, Snimke, Ciljeve; „Ostali treninzi“ sklopivo.
- `screens/Today.tsx`: kontekst pill (tip dana/smjena + prozor za jelo → kalendar), traka proteini/vlakna (→ prehrana), Hero kartica s brzim check-inom (Energija 1–5, Vrat & noge OK/Zategnuto = legs 4 → planner daje Gornji BW), jedan „▶ Kreni“ + čipovi. Planner: `checkin.legs >= 4` → gornji dio.
- Dodaci (`components/AddOns.tsx`): uz A/B/Gornji BW tap „Mobilnost kukova“ (~9 min, `MOB_HIPS`) i „Istezanje“ (`STRETCH_FOR[base]`, ciljano za taj trening). Kombinacije su `TPL` ključevi `FB_A_M`, `FB_A_S`, `FB_A_MS` (`addonKey`/`splitAddon` u sessions.ts); stavke `role: 'fin', addon: true` ostaju i u Kratkoj/Min verziji. Izbor se pamti u localStorage `addons_<base>` i koristi ga Kreni na Danas i Šalabahteru; prekidači su i na PreStart ekranu. Planner/Danas gledaju bazni ključ. Samostalni `MOB10` u „Ostali treninzi“.
- Tab bar: Danas, Šalabahter, Prehrana, Napredak (SVG ikone + labele). Kalendar preko pilla, Vježbe/Snimke iz Šalabahtera.

## Kako se testiralo
- Playwright skripte s emulacijom iPhonea 13 nad `http://localhost:5173`.
- Chromium je predinstaliran: `require('playwright')`, bez `playwright install`.
- Prvo pokretanje: klikni „Spremi i otvori kalendar" (pričekaj ~1 s), zatim radi na `#/prehrana` itd.
- Kalendar: stupci `data-testid="col-YYYY-MM-DD"`, klik na koordinatu = novi događaj.
- Gemini tok: „✍️ ručno“ → `data-testid="paste-ta"` → „Učitaj obrok“ → „Spremi obrok“; ili dozvola `clipboard-read` + „Zalijepi odgovor“. Zbroj u editoru: `data-testid="meal-total"`. Spremljeni obrok: gumb `data-testid="fav-ate"`.

## Konvencije
- Commit poruke su na hrvatskom i završavaju trailerima koje zada okruženje.
- Nakon promjene: `npm run build` (osvježava `docs/`), commit, `git push -u origin claude/training-mobility-image-app-of4bd3`.
- Korisniku na kraju reci: „zatvori i ponovno otvori app (nekad 2×)".

## Tema / boje (tirkiz/amber — VRIJEDI, korisnik izričito odabrao)
- Boje: `:root` u `src/styles.css` (tamna: #0E1116 / #171B22 / #1E242E / #2A313D, tekst #F3F6FA / #9AA4B2, akcent `--acc` #2DD4BF s `--acc-ink` #06201D, amber `--warn` #F59E0B za PAILs/RAILs, reset/mobilnost, kratki/min mod). Svijetla tema `:root[data-theme="light"]` (#F8FAFC / #FFFFFF / #0F172A / #0D9488), prekidač u Postavkama, `lib/theme.ts`.
- Monokrom (crno-siva) i sivi emoji filter su UKLONJENI. Boje kalendara `EV_META` su opet šarene. Ne mijenjaj paletu bez izričitog zahtjeva.

## Dizajn-sustav „Dime OLED“ (najnovije, vrijedi iznad gornjeg)
- Na dnu `styles.css` blok „Dime OLED dizajn-sustav“: novi tokeni (`--bg-card, --border, --text-1`…) su aliasi na boje (`--bg2, --line, --tx`…) iz vrha datoteke; oblici Dime ostaju, boje su tirkiz/amber.
- Komponente po specifikaciji: kartice s obrubom 18 px, hero 20 px, gumbi 12 px (pri 14, big 16, sm kapsula), chip 32 px, badge 6 px, input 46 px, progress 6 px.
- Tabbar je usidren (docked, 54 px, blur), samo ikone + točkica ispod aktivnog; natpisi skriveni (`font-size:0`), ostali kao `aria-label`. Toast je sad gore.

## Stanje (zadnja sesija)
- Monokromatska crno-siva paleta (tamna + svijetla) primijenjena.
- Napravljeno: Spremljeni obroci, datum obroka, kalendar Dan/Tjedan/Lista (TimeGrid), Sheet preko portala (iOS tapovi), Ciljevi + „Spreman za bench“, slagač treninga + Gemini za trening.
- Dodano: „Otkaz i progresija“ + Gemini Sync za trening.
- Otvoreno: korisnik je poslao sliku iOS biranja vremena u obroku bez opisa problema. Ako se javi, pitaj što točno ne radi.
- Korisnik često vidi staru verziju (PWA cache). Uvijek mu reci da zatvori i ponovno otvori app 2–3×.

## Štedi tokene
- Ne čitaj cijele velike datoteke: `grep -n` pa `sed -n 'a,bp'`.
- Prije buildanja na novom stroju: `npm install`.
- Testiraj samo ono što si mijenjao (jedna kratka Playwright skripta, screenshot samo kad treba).
- Odgovaraj korisniku kratko, na hrvatskom, korak po korak.

## 2026-12-10: Opcije na Danas + Kratki 25′
- Novi predložak `FB_K` „Kratki do otkaza · 25 min“ (`SHORT_KEY` u sessions.ts): 3 min zagrijavanje, superset goblet + sklek ×2, superset veslanje + most ×2, završetak face pull + laktovi + Kopenhagen. Ima dodatke (ADDON_BASES, `STRETCH_FOR.FB_K`), u Šalabahteru je 4. tab.
- `plan()` vraća `options: Option[]` (`{key, why, rec, avoid}`) za A, B, Gornji BW, Kratki 25′; svaka ima „zašto“ (rotacija, zadnji trening prije X dana, utakmica jučer/sutra, teška smjena, zategnute noge). Dan `smjena` (hibrid) → glavni prijedlog je `FB_K`, A/B rotacija ostaje za slobodan dan.
- Danas: Hero ima popis opcija (`data-testid="opt-<key>"`), tap mijenja odabir i „▶ Kreni“. CSS `.opt` na dnu styles.css.
- `adaptCircuit`: dodaci (`addon`) ostaju i u Kratkoj/Min verziji kružnih treninga.

## 2026-12-10 (2): Danas — 4 opcije + „+ Mobilnost i istezanje“
- Preimenovano: `FB_X` = „Gornji AB“ (gornji dio + core; dodani `dead_bug` 2× i `side_plank`), `FB_K` = „Brzi AB • 25 min“.
- Planner ignorira `s.phase` za Danas: uvijek opcije Trening A, Trening B, Gornji AB, Brzi AB. Rotacija slobodnih dana `HYBRID_ROTATION` = A → B → Gornji AB.
- Radni dan (`smjena` ili `teska`) → glavni prijedlog Brzi AB, osim ako su noge zategnute ili je sutra utakmica (tada Gornji AB). Slobodan dan → sljedeći po redu; „snaga jučer“ / „tjedni cilj ispunjen“ su sad samo napomene, ne mijenjaju prijedlog.
- Novi predložak `MOBST` (`MOB_ONLY`) „Samo mobilnost / istezanje“ (torakalni dio + MOB_HIPS + opće istezanje); glavni prijedlog za dan `odmor`, i zadnja opcija u popisu na Danas (`opt-MOBST`).
- Hero na Danas: jedan prekidač „Mobilnost i istezanje“ (`data-testid="add-mobstr"`) = oba dodatka (M+S) za odabrani trening; trajanje u naslovu se odmah ažurira, Kreni pokreće `<base>_MS`. Dijeli localStorage `addons_<base>` s AddOns.

## 2026-12-10 (3): Danas po fazi (Krugovi / S opremom isto kao Hibrid)
- Planner opet gleda `s.phase`: `rotationFor` (Hibrid A→B→Gornji AB; Krugovi BW_A→B→C; Oprema A→B→C), `upperFor`, novi `quickFor` (Hibrid `FB_K`, Krugovi `BW_K` „Brzi krug • 25 min“, Oprema `SK` „Brza snaga • 25 min“). Radni dan → quick, slobodan → sljedeći po redu. Opisi opcija u `OPT_DESC`.
- Dodaci (mobilnost + istezanje) za sve: `ADDON_BASES` uključuje BW_A/B/C/U/K i A/B/C/G/SK; `STRETCH_FOR` za njih (dijele FB setove + `C_STRETCH` za C). `splitAddon` je generički (`<base>_M|S|MS`, base mora biti u ADDON_BASES).

## 2026-12-10 (4): strogi redoslijed + 4 dijela treninga + odmor
- Planner: prijedlog je UVIJEK sljedeći po redu (`rotationFor`, Hibrid A → B → Gornji AB). Kad je trening iz rotacije odrađen danas → „odrađen ✓ — sutra na redu: X“. Posao/utakmica/noge su samo napomene; app više NE predlaže sam mobilnost/odmor (korisnik to bira sam).
- Dijelovi treninga: ključ `<base>~<zmgs>` (z zagrijavanje, m mobilnost, g glavni, s istezanje); `secKey`/`splitAddon` u sessions.ts, stari `_M/_S/_MS` su aliasi. Bez `g` → kind `mobilnost` (ne pomiče rotaciju). Redoslijed: zagrijavanje → mobilnost (`role: 'mob'`, `MOB_FOR`: cijelo tijelo, za gornje dane prsni/ramena) → glavni → istezanje (`STRETCH_FOR`). `adapt`/`adaptCircuit` drže `mob` odmah nakon zagrijavanja.
- `components/AddOns.tsx`: 4 prekidača (`sec-z/m/g/s`), pamti u localStorage `secs_<base>`; koristi se na Danas, PreStart, Šalabahter.
- Odmor: `Settings.restPct` (default 60 %), `restSec()` u build.ts skalira sve odmore (i u `estimateMin`). Izbor `RestPick` (Kratko 40 / 60 / 80 / Puno 100) na Danas i u Postavkama.

## 2026-12-10 (5): Mobilnost kukova kao 5. dio + Šalabahter za sve faze
- Dijelovi: `z m k g s` (k = mobilnost kukova `HIP_MOB`, ide iza opće mobilnosti, prije glavnog). Ključ `<base>~<zmkgs>`; stari `_M` = kukovi. `parseFlags`/`secFlags` u sessions.ts.
- Šalabahter: gornji segment Hibrid AB / Krugovi / S opremom (`GROUPS` = rotacija + gornji + brzi po fazi), donji tabovi treninga. `PlanCheat` ima `key={id}` (runKey se resetira pri promjeni taba).
- `lib/ladder.ts` META proširen za vježbe iz BW_* i A/B/C/G/SK (4 stupnja, Lakša/Teža, ✓ Svladano).

## 2026-12-10 (6): točno 4 dijela za sve treninge
- Korisnik želi SAMO: 1 Zagrijavanje · 2 Mobilnost kukova · 3 Glavni · 4 Istezanje (tim redom). Opća mobilnost (`m`) se više ne nudi u UI (`getSecs`/AddOns je gase); ključevi s `m` i dalje rade zbog kompatibilnosti.
- Šalabahter za sve ADDON_BASES prikazuje 4 numerirana dijela (✓/○ prema odabiru): sklopivo zagrijavanje, `SecList` mobilnost kukova, „3. Glavni trening“ + kartice, `SecList` istezanje (testid `cs-z/k/g/s`).

## 2026-12-10 (7): Upute na početku treninga
- `data/guides.ts`: `GUIDE[base] = {kako, opt, fokus}` za svih 14 baza (Hibrid, Krugovi, S opremom). `components/Guide.tsx` prikazuje karticu „📌 Kako se radi ovaj trening“ (fokus podebljan) na PreStart i u Šalabahteru (`data-testid="guide"`).
- Deploy: korisnik je odobrio slanje na `claude/training-mobility-image-app-of4bd3`; radna grana sesije je `claude/bold-cray-37jzyy`.

## 2026-12-10 (8): Izlaz / brisanje treninga
- Runner: „✕ Izlaz“ otvara Sheet: ⏸ Nastavi kasnije · 🏁 Završi i spremi · 🗑 Izbriši (2 tapa; briše kv `runner`, ništa ne sprema). Testid `run-exit/run-later/run-finish/run-discard`.
- Danas: na kartici „Nedovršeno“ gumb 🗑 (`runner-discard`, confirm) briše nedovršeni trening.
