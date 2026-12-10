/** Kratke upute na početku treninga: kako se radi, kako raste opterećenje i na što paziti (fokus). */
export interface Guide { kako: string; opt: string; fokus: string }

const LJESTVE = 'Ljestve u 4 koraka: 1) dodaj ponavljanja do gornje granice → 2) spuštaj sporo 3–4 s → 3) 2 s pauze u najtežoj točki → 4) +1 kg ili teža varijanta, pa opet od koraka 1. Kad korak ide čisto, tapni „✓ Svladano“ u Šalabahteru.';
const KRUG_OPT = 'Prvo više ponavljanja u krugu, zatim kraći odmor (Odmor: Kratko), pa teža varijanta (npr. sklek → sklek s nogama na klupi). Kad sva 3 kruga prođu na gornjoj granici — korak dalje.';
const SNAGA_OPT = 'Dvostruka progresija: kad u svim serijama dođeš do gornje granice ponavljanja, dodaj kilažu (bučica +1 kg, šipka +2,5 kg) i vrati se na donju granicu. Ili tapni „Teža +“.';

export const GUIDE: Record<string, Guide> = {
  // ---- Hibrid AB ----
  FB_A: {
    kako: '4 vježbe, svaka 2 radne serije. Svaka serija ide do tehničkog otkaza (RIR 0–1 = ostane ti najviše 1 ponavljanje u rezervi). Malo serija, ali svaka je teška.',
    opt: LJESTVE,
    fokus: 'Čista tehnika do zadnjeg ponavljanja: duboki goblet čučanj ravnih leđa, sklek s tijelom kao daska, veslanje s laktom uz tijelo.',
  },
  FB_B: {
    kako: '4 vježbe, svaka 2 radne serije do tehničkog otkaza (RIR 0–1). Naglasak na stražnjem lancu: kuk, gluteus, stražnje rame.',
    opt: LJESTVE,
    fokus: 'Kod jednonožnog RDL-a kuk ide unatrag, leđa ravna. Kod dijamantnih sklekova laktovi uz tijelo. Face pull: lopatice nazad, ne ramena gore.',
  },
  FB_X: {
    kako: 'Gornji dio i core, noge odmaraju. Po 1 radna serija do otkaza: sklekovi → dijamantni → leđnjaci → laktovi u pod, pa dead bug i bočni plank.',
    opt: LJESTVE,
    fokus: 'Lopatice dolje i nazad, brada lagano uvučena (vrat neutralan — C5–C6), trbuh stegnut cijelo vrijeme.',
  },
  FB_K: {
    kako: 'Supersetovi: 2 vježbe zaredom bez odmora, pa kratki odmor; 2 kruga. Svaka serija do otkaza. Gotovo za ~25 min — za dan s poslom.',
    opt: 'Isto kao Trening A: kad u oba kruga dođeš do gornje granice, sporije spuštanje, pauza, pa +1 kg ili teža varijanta.',
    fokus: 'Brzo prelaziš između vježbi, ali svako ponavljanje je kontrolirano — žuriš s odmorom, ne s tehnikom.',
  },
  // ---- Krugovi (vlastita težina) ----
  BW_A: {
    kako: 'Kružni trening: sve vježbe zaredom s ~15 s prijelaza, 3 kruga, odmor između krugova. Cilj je zadihati se.',
    opt: KRUG_OPT,
    fokus: 'Diši ritmično i ne staj usred kruga. Čučanj do kraja, sklek punim opsegom — kvaliteta prije brzine.',
  },
  BW_B: {
    kako: 'Kružni trening na jednoj nozi i guranje: 3 kruga s kratkim prijelazima, odmor između krugova.',
    opt: KRUG_OPT,
    fokus: 'Kod iskoraka i step-upa koljeno prati prste stopala. Kod propadanja ramena dolje od ušiju (štedi vrat).',
  },
  BW_C: {
    kako: 'Kružni trening za golmana: bočni pokreti i skokovi, 3 kruga s kratkim prijelazima.',
    opt: KRUG_OPT,
    fokus: 'Meko i tiho doskakanje, koljena ne upadaju prema unutra. Bočni čučanj kontrolirano, do dna.',
  },
  BW_U: {
    kako: 'Krug samo za gornji dio i trup, 3 kruga — noge odmaraju (teška smjena, dan prije utakmice).',
    opt: KRUG_OPT,
    fokus: 'Sklekovi i veslanje punim opsegom, trup stegnut. Vrat neutralan, bez zabacivanja glave.',
  },
  BW_K: {
    kako: 'Dva para vježbi × 3 kruga s kratkim prijelazima, pa kratki trup. Gotovo za ~25 min — za dan s poslom.',
    opt: KRUG_OPT,
    fokus: 'Visok tempo, ali čisti pokreti. Ako se tehnika raspada — uzmi par sekundi i nastavi.',
  },
  // ---- S opremom ----
  A: {
    kako: 'Klasične serije: 2 radne serije po 6–10 ponavljanja, odmor između serija, ostavi 1–2 ponavljanja u rezervi.',
    opt: SNAGA_OPT,
    fokus: 'Kontrolirano spuštanje. Bench bez odbijanja od prsa, lopatice stisnute. Nikad potisak iznad glave (C5–C6).',
  },
  B: {
    kako: 'Klasične serije za kuk i vuču: zamasi girjom, bugarski čučanj, hip thrust, veslanje trakom.',
    opt: SNAGA_OPT,
    fokus: 'Zamah dolazi iz kukova, ne iz ruku. Leđa neutralna. Kod bugarskog prednje koljeno stabilno.',
  },
  C: {
    kako: 'Golmanski dan: bočni skokovi, kozački čučanj, rad na jednoj nozi, nošenje utega.',
    opt: SNAGA_OPT,
    fokus: 'Eksplozivno, ali meko doskakanje. Jaka i stabilna jedna noga, trup ne pada u stranu.',
  },
  G: {
    kako: 'Samo gornji dio i trup, klasične serije — noge odmaraju.',
    opt: SNAGA_OPT,
    fokus: 'Lopatice dolje i nazad, brada uvučena. Bez ičega iznad glave i bez tereta na vratu.',
  },
  SK: {
    kako: 'Supersetovi s opremom: 2 vježbe zaredom, kratki odmor, 2 kruga, svaka serija do tehničkog otkaza. Gotovo za ~25 min.',
    opt: SNAGA_OPT,
    fokus: 'Brz prijelaz, spora i čista ponavljanja. Zamah iz kukova, bench bez odbijanja.',
  },
};
