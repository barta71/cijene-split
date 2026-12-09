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
  - smjene `shiftJ/P/N`;
  - prehrana: `kg, cm, age, protPerKg, fiberT, fastH, fastShift, eatStart, dislikes, aiKey`.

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
  - ima logiku za noćnu smjenu.
- `engine/nutrition.ts`:
  - `targets()` računa ciljeve;
  - `eatWindow()` daje prozor jela prema smjeni (ima i granu za noćnu);
  - `fastStatus()`, `suggestIdeas()`, `itemFrom()`, `regram()`.

**Ekrani (`screens/`)**
- `screens/Nutrition.tsx`: ekran Prehrana, `MealEditor`, `FoodPicker`, `GoalsSheet`, `NutritionCard` (na ekranu Danas).
- Ostali ekrani: Runner (timer, hr glas), Calendar, Today, Library, Media (video, anotacije, kutovi, usporedba), Stats i Settings.

**Pomoćno (`lib/`)**
- `lib/ai.ts`: prepoznavanje slike preko Claude API-ja s korisnikovim ključem. Korisnik ga **neće koristiti** (vidi zadatak dolje).
- `lib/backup.ts`: ZIP backup koji uključuje `meals`, a `aiKey` iz njega izbacuje; zatim CSV i ICS izvoz.

## Kako se testiralo
- Playwright skripte s emulacijom iPhonea 13 nad `http://localhost:5173`.
- Chromium je predinstaliran: `require('playwright')`, bez `playwright install`.
- Prvo pokretanje: klikni „Spremi i otvori kalendar", zatim radi na `#/prehrana` itd.

## Konvencije
- Commit poruke su na hrvatskom i završavaju trailerima koje zada okruženje.
- Nakon promjene: `npm run build` (osvježava `docs/`), commit, `git push -u origin claude/training-mobility-image-app-of4bd3`.
- Korisniku na kraju reci: „zatvori i ponovno otvori app (nekad 2×)".
