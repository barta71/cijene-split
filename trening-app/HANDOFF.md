# Forma — kompletan kontekst aplikacije (za novog agenta)

> Pročitaj ovo cijelo prije rada. Opisuje stanje na grani `claude/training-mobility-image-app-of4bd3` (prosinac 2026).
> Gdje se stariji zapisi razlikuju, vrijedi ovaj dokument.

## 1. Korisnik
- Ivan. Govori hrvatski (dalmatinski), **ne programira**: odgovaraj na hrvatskom, kratko, korak po korak.
- iPhone, Safari, app je instaliran na početni zaslon (PWA). Nakon svake promjene reci mu: **„zatvori i ponovno otvori app (nekad 2–3×)“** — PWA cache često drži staru verziju.
- Smjene na poslu: **samo jutarnja (07–15) i popodnevna (15–00; pet/sub 15–01)**, nema noćne.
- Sport: pickleball, padel, futsal/nogomet kao **golman** (zato aduktori/Kopenhagen, bočno kretanje).
- **Diskus hernija C5–C6** — TVRDA PRAVILA za svaku vježbu:
  - bez opterećenja vrata (nema mosta na glavi, shrugova s teškim teretom, pritiska na vrat),
  - **bez ičega iznad glave** (nema overhead pressa, ni teških potisaka iznad glave),
  - **bez aksijalne kompresije** (nema tereta na leđima/ramenima, nema back squata),
  - zgibovi i dips nisu u zadanom programu.
- Oprema (podrum): **vlastita težina (BW)**, **girja 12 kg**, **jedna podesiva bučica do ~15 kg** (korak 1 kg), **žuta Decathlon traka**, **klupa** sa šipkom (~10 kg), prostirka, roler.
- Stil: trenutno faza vlastite težine/hibrid, kratki odmori, želi se zadihati; serije do tehničkog otkaza (RIR 0–1).
- Prehrana: post **12:12**, prozor jela se pomiče prema smjeni; cilj **skinuti mast + graditi mišić**; prati **protein i vlakna**; **ne voli tunu iz konzerve ni brokulu**; protein u prahu samo u zobenoj kaši; tijekom posta voda, crna kava, čaj.

## 2. Gdje je kod i kako se objavljuje
- Repo `barta71/cijene-split`, mapa `trening-app/`. Radna i deploy grana: **`claude/training-mobility-image-app-of4bd3`** (`main` ima samo README).
- `npm run build` (= `tsc --noEmit && vite build`) piše u **`docs/` u rootu repoa** — commitaj i `docs/`, GitHub Pages servira `/docs` s te grane.
- Javni link: https://barta71.github.io/cijene-split/ (Pages je korisnik uključio ručno; Claude nema Pages API). Cloud sesija često ne može otvoriti taj link (proxy 403) — testiraj lokalno.
- Postupak: `cd trening-app && npm install && npm run build` → `git add -A && git commit` (poruka na hrvatskom + traileri okruženja) → `git push -u origin claude/training-mobility-image-app-of4bd3`.
- Dev: `npx vite --port 5173`. Test: Playwright s emulacijom iPhonea 13 (Chromium je predinstaliran, `require('playwright')`). Prvo pokretanje: klikni „Spremi i otvori kalendar“, pričekaj ~1 s.

## 3. Stack
- Vite 8, React 19, TypeScript; Dexie 4 (IndexedDB baza `forma`); fflate (ZIP backup); vite-plugin-pwa (offline).
- Hash router u `src/App.tsx`; `useLive` = Dexie `liveQuery` hook (`src/db.ts`).
- **Nema AI poziva u appu** (Claude API je uklonjen). „AI“ ide preko **Geminija ručno**: app kopira upit → korisnik ga zalijepi u svoj Gemini Gem → zalijepi odgovor natrag; tolerantni parseri u `lib/gemini.ts`.

## 4. Navigacija i ekrani
Donji tab bar (usidren, samo ikone): **Danas · Šalabahter · Prehrana · Napredak**. Ostalo se otvara iz njih.

| Ruta | Ekran | Što radi |
|---|---|---|
| `#/` | `Today.tsx` (Danas) | Kontekst pill (tip dana/smjena + prozor jela → kalendar), traka protein/vlakna (→ Prehrana), **Hero kartica**: brzi check-in (Energija 1–5, Vrat & noge OK/Zategnuto), popis opcija treninga s „zašto“ (`opt-<key>`), 4 prekidača dijelova treninga, izbor odmora (`RestPick` 40/60/80/100 %), jedan „▶ Kreni“. Kartica „Nedovršeno“ (nastavi / 🗑 obriši). |
| `#/salabahter[/t/<key>]` | `Cheat.tsx` (Šalabahter) | Gornji segment **Hibrid AB / Krugovi / S opremom**, donji tabovi treninga (rotacija + gornji + brzi). Za svaki trening: kartica „📌 Kako se radi“ (`Guide`), 4 numerirana dijela (zagrijavanje, mobilnost kukova, glavni, istezanje), kartice vježbi s 4 stupnja ljestvi, „− Lakša / Teža +“, „✓ Svladano“. Linkovi na Otkaz, Vježbe, Snimke, Ciljeve, „Ostali treninzi“. |
| `#/start/<key>` | `PreStart.tsx` | Pregled prije treninga, `Guide`, prekidači dijelova, verzija (puna/kratka/min). |
| `#/run` | `Runner.tsx` | Timer, hrvatski glas, zvuk/vibra, unos kg/ponavljanja/RIR. „✕ Izlaz“: ⏸ Nastavi kasnije · 🏁 Završi i spremi · 🗑 Izbriši. Stanje u kv `runner`. |
| `#/checkin` | `CheckIn.tsx` | Puni check-in (san, energija, vrat, noge, upala, stres, crvena zastavica → score). |
| `#/raspored` | `Calendar.tsx` | Kalendar Dan/Tjedan/Lista (`TimeGrid` kao Google Calendar), događaji (posao/smjena, faks, trening, osobno, „Termin“ = sport…), ponavljanje, bilješke; iz događaja se izvodi tip dana. |
| `#/prehrana` | `Nutrition.tsx` | Spremljeni obroci (jedan tap „✓ Pojeo sam“), Gemini kartica (obrok iz Geminija), ručni unos (`FoodPicker` iz 90 namirnica), `MealEditor` (datum+vrijeme), ciljevi (`GoalsSheet`), ideje za obroke, status posta. |
| `#/napredak` | `Stats.tsx` | Povijest treninga, statistika, check-in trendovi. |
| `#/otkaz` | `Fail.tsx` | „Otkaz i progresija“: 10 vježbi s opremom/kg/tempo/serijama, prijedlog sljedećeg koraka, Gemini Sync plana. |
| `#/vjezbe`, `#/vjezba/<id>` | `Library.tsx` | 84 vježbe sa SVG animacijom (`anim/figure.tsx`), varijante, upute. |
| `#/snimke`, `#/snimka/<id>`, `#/usporedi/<a>/<b>` | `Media.tsx` | Video/slike forme, anotacije (olovka, strelice, kutovi, tekst), usporedba dvije snimke. |
| `#/ciljevi` | `Goals.tsx` | 16 testova s razinama 🥉🥈🥇, kartica „Spreman za bench?“ (20 sklekova + plank 60 s). |
| `#/slozi[/<key>]` | `Builder.tsx` | Slagač vlastitog treninga (krug ili serije) + „Pitaj Gemini“ (JSON). Spremljeno u kv `customTpl`, ključevi `U_*`. |
| `#/postavke` | `Settings.tsx` | Faza, oprema (dbMaxKg, kbKg…), odmori, glas/zvuk, smjene, prehrana, tema (tamna/svijetla), backup/izvoz. |
| — | `Welcome.tsx` | Prvo pokretanje (onboarding). |

## 5. Treninzi (`data/sessions.ts`)
Faza (`Settings.phase`, default `hibrid`) bira rotaciju; planner **uvijek predlaže sljedeći po redu** (strogo), posao/utakmica/noge su samo napomene.

| Faza | Rotacija (slobodan dan) | Gornji | Brzi 25′ (radni dan) |
|---|---|---|---|
| **Hibrid** (glavna) | `FB_A` Trening A → `FB_B` Trening B → `FB_X` Gornji AB | `FB_X` | `FB_K` Brzi AB • 25 min |
| Krugovi (`bw`) | `BW_A` → `BW_B` → `BW_C` | `BW_U` | `BW_K` Brzi krug • 25 min |
| S opremom (`oprema`) | `A` → `B` → `C` | `G` | `SK` Brza snaga • 25 min |

- **Trening A** (`FB_A`): goblet čučanj 12 kg, sklekovi, jednoručno veslanje 12 kg, Kopenhagen — 2 serije 8–15 do otkaza.
- **Trening B** (`FB_B`): jednonožni RDL, dijamantni sklekovi, face pull trakom, most s bučicom 15 kg.
- **Gornji AB** (`FB_X`): sklekovi → dijamantni → leđnjaci na podu → laktovi u pod, dead bug, bočni plank (noge odmaraju).
- **Brzi AB 25′** (`FB_K`): supersetovi goblet+sklek ×2, veslanje+most ×2, završetak face pull + laktovi + Kopenhagen.
- Ostalo: `HIPS`, `MOB` (PAILs/RAILs), `STRETCH`, `NECK` (njega vrata), `MOB10`, `MOBST` (samo mobilnost/istezanje), reseti `R_*`, utakmica `MATCH_*`, prilagođeni `U_*`.
- Zagrijavanja: `FB_WARM` (4 min), `BW_WARM`, `WARM`.

**4 dijela treninga** (korisnik želi točno ovo, tim redom): 1 Zagrijavanje · 2 Mobilnost kukova · 3 Glavni · 4 Istezanje.
- Ključ: `<base>~<flags>`, flags iz `z m k g s` (z zagrijavanje, k kukovi `HIP_MOB`, g glavni, s istezanje `STRETCH_FOR[base]`; `m` = opća mobilnost, više se ne nudi u UI ali radi). Stari `_M/_S/_MS` su aliasi. Bez `g` → kind `mobilnost` (ne pomiče rotaciju).
- `secKey`, `splitAddon`, `parseFlags`, `secFlags`, `ADDON_BASES`, `SEC_DEFAULT` u `sessions.ts`; UI `components/AddOns.tsx` (testid `sec-z/k/g/s`), izbor pamti localStorage `secs_<base>`.
- Upute „Kako se radi“: `data/guides.ts` (`GUIDE[base] = {kako, opt, fokus}`), `components/Guide.tsx`.

## 6. Progresija
- **Ljestve opterećenja** (`lib/ladder.ts`, Šalabahter): 1 Volumen (dođi do vrha raspona) → 2 Tempo (spuštanje do 4 s) → 3 Pauza (do 2 s) → 4 Poluga/kg. „Svladano“ na 4. stupnju → +1 kg (do 15 kg) ili teža varijanta, natrag na 1. Stupanj u `ExState.lvl`.
- **Otkaz i progresija** (`lib/fail.ts`, kv `fail`): `suggest()` — vrh raspona + čista forma + RIR≤1 → tempo → pauza → +`dbStep` kg (do `dbMaxKg`) → teža varijanta; 2× ispod minimuma → korak natrag. Gemini: `geminiExport()` / `parseGeminiPlan()` / `applyPlan()`.
- `engine/build.ts`: puna/kratka/min verzija, prilagodba energiji, krugovi (`adapt`, `adaptCircuit`), `restSec()` skalira odmore prema `Settings.restPct` (default 60 %), `estimateMin`.
- `engine/planner.ts` `plan()` → glavni prijedlog + `options` (`{key, why, rec, avoid}`); kad je trening iz rotacije odrađen danas → „odrađen ✓ — sutra na redu: X“.

## 7. Prehrana
- `engine/nutrition.ts`: `targets()` (protein `protPerKg` default 1,8 g/kg, vlakna 35 g), `eatWindow()` (12:12 prema smjeni), `fastStatus()`, `suggestIdeas()`, `itemFrom()`, `regram()`.
- `data/foods.ts`: 90 namirnica (`p` protein, `f` vlakna, `k` kcal na 100 g), 20 ideja; `dislikes` default `tuna_k`, `brokula`.
- Gemini obrok: `geminiPrompt(dislikes)` → korisnik pošalje sliku/tekst Gemu → `parseGemini()` (JSON, tablica ili obični redovi). `MealItem` može imati i `c`/`m` (UH/masti).
- Spremljeni obroci: kv `favs` (`FavMeal {id, name, items}`).

## 8. Podaci (`db.ts`, Dexie verzija 3)
Tablice: `kv` (postavke i razno), `days` (DayPlan), `checkins`, `logs` (SessionLog sa SetLog), `media`, `exstate` (kg, varijanta, `lvl`), `events` (CalEvent), `meals`.
Važni kv ključevi: `settings` (migracije preko `sv`, sada 5), `runner`, `fail`, `goals`, `favs`, `customTpl`, `faksNames`.
`Settings`: `dbMaxKg 15, dbStep 1, kbKg 12, barKg 10`, glas/zvuk/vibra, odmori + `restPct`, `phase`, `wake/sleep`, smjene `shiftJ/shiftP`, prehrana (`kg, cm, age, protPerKg, fiberT, fastH, fastShift, eatStart, dislikes`), `geminiSetup`, `weeklyTarget 3`.

**Backup** (`lib/backup.ts`): ZIP svih tablica (uklj. `meals`, `exstate`, kv), uvoz natrag; izvoz CSV i ICS. Podaci postoje SAMO na korisnikovom iPhoneu — nikad ne mijenjaj shemu bez Dexie migracije.

## 9. Dizajn — „Forma Sport“ (od 2026-12-10, korisnik izričito tražio)
- Tamno, sirovo, sportski: pozadina #0A0A0A, površine #141414/#1D1D1D, linije #262626, bijela slova; **jedna jaka boja: narančasta `--acc` #FF5A1F** (gumbi, napredak, aktivni tab). `--warn` žuta #F5C518 samo za upozorenja; vlakna = bijela traka.
- Blok „FORMA SPORT“ na dnu `src/styles.css` vrijedi iznad svega gore (stari tirkiz i „Dime OLED“ ostaju ispod, ali su pregaženi). Bez sjena, bez okvira; liste s linijama; radijusi 8–12 px; naslovi h2 = mala VELIKA slova.
- Glavne brojke velike i `tabular-nums` globalno (ne poskakuju): `.bignum`, `.mbar-l b`, `.runner .kpi`, `.ring .t b`, `.stepper .v`.
- Glavni gumb za palac: `.thumb` (sticky dno, 64 px) na Danas („▶ Kreni · <trening>“) i PreStart („▶ Kreni · 22′“); Runner gumbi 72 px.
- Samo sistemski fontovi (bez vanjskih linkova). Svijetla tema i dalje postoji (narančasti akcent). Ne mijenjaj paletu bez izričitog zahtjeva.
- `Sheet` i FAB idu preko `createPortal` u `<body>` (iOS tap bug unutar `.scroller`).

## 10. Pravila rada
- Ne čitaj cijele velike datoteke: `grep -n`, pa `sed -n 'a,bp'`. Najveće: `exercises.ts`, `exercises2.ts`, `sessions.ts`, `Nutrition.tsx`, `Runner.tsx`.
- Svaka nova vježba mora poštovati C5–C6 pravila iz §1 i postojeću opremu.
- Testiraj samo ono što si mijenjao (jedna Playwright skripta, iPhone 13).
- Nakon promjene: build → commit (`docs/` uključen) → push na deploy granu → reci korisniku da 2–3× zatvori i otvori app.
- Otvoreno pitanje: korisnik je jednom poslao sliku iOS biranja vremena u obroku bez opisa — ako se javi, pitaj što ne radi.

## 2026-12-10 (9): Nadogradnja prehrane (5 točaka)
- **Danas → „Što fali“** (`components/NutriToday.tsx` `NeedCard`, testid `need`, `need-pick`, `water-add`): fali protein/vlakna, 2 prijedloga (`quickPicks` u nutrition.ts: ideje + spremljeni obroci, bez `dislikes`, i po imenu tuna/brokula), tap = obrok upisan odmah. Za vrijeme posta piše „Post do HH:MM“. Red vlakna/voda s narančastim kad kasni.
- **Omiljene namirnice**: kv `foodPrefs {fav, g}`; u biraču tab „⭐ Moje“ = ★ Omiljene · 🕘 Zadnje (8) · Često; ☆ uz svaku namirnicu (`star-<id>`); spremanje obroka pamti zadnju gramažu po namirnici.
- **⚡ Brzo od oka** (`QuickSheet` u Nutrition.tsx, `quick-open`, `qk-<id>`, `qk-save`): 8 vrsta × ½/1/2 porcije, vrijednosti iz prosječne namirnice; `Meal.src = 'brzo'`, stavke bez `id`.
- **Traka posta** (`FastStrip`, `fstrip`, `eat-win`, `adj-plus/minus`): 00–24, smjena iznad, Danas/Sutra, ručni pomak ±1 h po danu u kv `eatAdj` (date → min). `eatWindow(date, ev, s, adj)` vraća i `fastBefore`/`short`; kad post prije prozora < `fastH` → „⚠️ Skraćeni post zbog smjene (X h)“ (`short-fast`), ne nudi nemoguće vrijeme.
- **Vlakna i voda** (`ScheduleCard`, `sched`): vlakna u 3 točke kroz prozor, voda svaka 2 h od buđenja (`nutriSchedule`, `waterTarget` = kg×35 ml / 250, inače 10); brojač čaša kv `water` (date → čaše). Gumb `nutri-ics` → `exportNutriIcs()` u backup.ts: 7 dana, 4 podsjetnika/dan, sve s prefiksom **[Forma]**, kalendar „Forma prehrana“.

## 2026-12-10 (10): Kalendar — vrijeme treninga + odrađeno
- Tap na isprekidani prijedlog treninga u kalendaru otvara Sheet (`sug-sheet`, `sug-time`, `sug-save`): biraš početak → sprema se događaj `type: 'trening'` s `CalEvent.tpl` = ključ predloška. U uređivanju takvog događaja je gumb „▶ Kreni sad“.
- `plannedTrain(date, ev)` u engine/calendar.ts; `suggestSlot` ga vraća prvog, pa Danas, Lista i .ics koriste korisnikovo vrijeme. Kad postoji trening-događaj, prijedlog se ne crta.
- Odrađeni treninzi (`logs`) se crtaju u mreži kao sivi blok „✓ <naziv>“ (kraj = `ts`, trajanje = `durationSec`). Minimalna visina bloka 24 px.
- 2026-12-10 (11): `.shell` je `position: fixed; inset: 0` — iOS PWA je ostavljao prazninu ispod tab bara (100% visine ne doseže dno u standalone modu).

## 2026-12-10 (12): Zadaci (to-do) u kalendaru
- `lib/todo.ts`: zadaci u kv `todos` (ulazi u backup, bez promjene sheme): `{id, title, note, date, time, rep, done: datumi, until}`; `rep` = ne · dan · radni (Pon–Pet) · tjedan · dvatj · mjesec · god. `occursOn`, `todosOn`, `overdue` (jednokratni neodrađeni iz prošlosti), `toggleTodo(id, date)` (ponavljajući se kvače po danu), `stopTodo` (završi ponavljanje od danas, povijest ostaje).
- `components/Todos.tsx`: `TodoBoard` (4. prikaz kalendara „✓ Zadaci“: Kasni, Danas, Sutra, idućih 6 dana bez dnevnih, Ponavljajući), `DayTodos` (u dnevnom prikazu ispod tipa dana; na Danas `compact` = samo ako ima zadataka), `TodoSheet` (naziv, datum, vrijeme, ponavljanje, bilješka, Završi ponavljanje, Obriši). Testid `todo`, `todo-check`, `todo-add`, `todo-title`, `todo-save`.

## 2026-12-10 (13): Jutarnja i popodnevna rutina = vježbe u krevetu
- Korisnik tražio: rutine samo ležeći u krevetu, 3–4 vježbe, kukovi/aduktori. Nove vježbe (exercises.ts): `bed_legs_wall`, `bed_straddle`, `bed_butterfly` (anim = legs_up_wall).
- `R_MORNING` „Jutro u krevetu“: noge uza zid 60 s → raširene noge 60 s → leptir na leđima 60 s → rotacija u ležanju 30 s/str.
- `R_SHIFT` „Popodne u krevetu · noge gore“: noge uza zid 120 s → raširene noge 60 s → figura 4 40 s/str → sretna beba 45 s. Planner je sad nudi **svaki dan** (radni dan: „odmah poslije smjene“).
- Korisnik pojasnio: misli na „Dnevni reseti“ na Danas — SVI reseti su u krevetu. `R_EVENING` „Večer u krevetu“: leptir na leđima 60 s → figura 4 40 s/str → rotacija 30 s/str → noge uza zid 90 s. Dnevni reseti = Jutro · Popodne · Večer.

## 2026-12-10 (14): Tab bar na samom dnu (iOS PWA)
- Korisnik i dalje vidio prazninu ispod tab bara (~47 pt = visina gornje safe-area → iOS skrati prozor). `lib/viewport.ts` (`initViewport()` u main.tsx, samo standalone): sakrij/pokaži `#root` za ponovno mjerenje (pri pokretanju, povratku u app, nakon tipkovnice), `--vgap` = screen − innerHeight; uz `html[data-vshort]` tab bar ne dodaje safe-area razmak. Ako i dalje ne valja — pitaj za novi screenshot.
- (15) iPhone 15 Pro (393×852). U PWA tab bar više ne dodaje safe-area razmak: `padding-bottom: var(--tb-pad)` (default 12 px, kv nije — localStorage `tbPad`). Postavke → „📱 Donji izbornik“: stepper 0–40 px + dijagnostika (ekran/prozor/donji rub/PWA) — ako i dalje ne valja, traži screenshot te kartice.
- (16) 2026-12-11: na iPhone 15 Pro praznina ispod izbornika = točno 59 pt (visina status bara). `.shell` u PWA ima `height: var(--app-h)` = najveći izmjereni `innerHeight` (ne screen.height — da izbornik ne ode izvan prozora). `--tb-pad` default 24 px, novi ključ `tbPad2`. Dijagnostika u Postavkama sad pokazuje i `fixed` (gdje završava fixed bottom:0) i `app` (dno shella).
- Prehrana: gumb „💾 Spremljeni obroci ›“ (`favs-open`) ispod Brzo/Po namirnicama otvara `FavsSheet`: popis svih (traži ako >5), tap = otvori u MealEditoru (promijeni grame, spremi), „✓ Pojeo“, ✏️ brisanje.
