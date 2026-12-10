/** Ciljevi kondicije za muškarca ~24 god., prilagođeno opremi i herniji C5–C6 (bez šipke na leđima i potisaka iznad glave). */
export type GUnit = 'pon' | 's' | 'kg';
export interface Goal {
  id: string; name: string; emoji: string; unit: GUnit; ex?: string; group: string;
  /** razine: osnova / dobro / odlično; za 'kg' su to množitelji tjelesne težine */
  lv: [number, number, number];
  how: string; why: string;
}

export const LEVELS = ['Osnova', 'Dobro', 'Odlično'] as const;
export const LV_EMOJI = ['🥉', '🥈', '🥇'];

export const GOALS: Goal[] = [
  // Guranje
  { id: 'pushup', group: 'Guranje', name: 'Sklekovi u nizu', emoji: '💪', unit: 'pon', ex: 'pushup', lv: [20, 35, 50],
    how: 'Strogo: tijelo ravno kao daska, prsa do ~5 cm od poda, laktovi ~45°, bez pauze na vrhu duže od 2 s. Glava u produžetku tijela — ne kljucaj vratom.',
    why: '20 strogih = spreman za bench. 50 = odlična izdržljivost gornjeg dijela.' },
  { id: 'pushup_1min', group: 'Guranje', name: 'Sklekovi u 1 min', emoji: '⏱️', unit: 'pon', ex: 'pushup', lv: [30, 45, 60],
    how: 'Smiješ stati i odmoriti u gornjem položaju, sat ide dalje.', why: 'Kondicija + snaga — vojni test.' },
  { id: 'bench', group: 'Guranje', name: 'Bench 5 ponavljanja', emoji: '🏋️', unit: 'kg', ex: 'bench_press', lv: [0.75, 1, 1.25],
    how: 'Tek kad prođeš „Spreman za bench“. Glava cijelo vrijeme na klupi, lopatice stisnute, bez izvijanja vrata. Zadnje ponavljanje čisto. Uvijek s nekim ili sa sigurnosnim osloncima.',
    why: 'Mjeri se kao dio tvoje težine: 1× tjelesna za 5 = jako solidno za rekreativca.' },
  // Noge
  { id: 'squat', group: 'Noge', name: 'Čučnjevi u nizu', emoji: '🦵', unit: 'pon', ex: 'air_squat', lv: [40, 60, 100],
    how: 'Kukovi ispod razine koljena, pete na podu, bez odmora dužeg od 2 s gore.', why: 'Izdržljivost nogu za padel i nogomet.' },
  { id: 'goblet', group: 'Noge', name: 'Goblet čučanj s 15 kg', emoji: '🏺', unit: 'pon', ex: 'goblet_squat', lv: [15, 25, 35],
    how: 'Bučica 15 kg uz prsa, puna dubina, kontrolirano.', why: 'Snaga nogu bez opterećenja kralježnice.' },
  { id: 'bulg', group: 'Noge', name: 'Bugarski čučanj (po nozi)', emoji: '🦿', unit: 'pon', ex: 'split_squat', lv: [10, 15, 20],
    how: 'Stražnja noga na klupi, koljeno lagano dodirne pod. Slabija noga se broji.', why: 'Jednonožna snaga = manje ozljeda, brži start.' },
  { id: 'wallsit', group: 'Noge', name: 'Zidni čučanj', emoji: '🧱', unit: 's', ex: 'wall_sit', lv: [60, 120, 180],
    how: 'Bedra paralelno s podom, leđa uz zid, ruke ne na koljenima.', why: 'Golmanski stav — izdržljivost bedara.' },
  { id: 'slbridge', group: 'Noge', name: 'Jednonožni most (po nozi)', emoji: '🍑', unit: 'pon', ex: 'sl_glute_bridge', lv: [15, 25, 35],
    how: 'Puni ispruženi kuk gore, 1 s zadrži. Slabija strana se broji.', why: 'Gluteus štiti koljena i donja leđa.' },
  { id: 'calf', group: 'Noge', name: 'Podizanje na prste na jednoj nozi', emoji: '🦶', unit: 'pon', ex: 'calf_raise', lv: [15, 25, 30],
    how: 'Puni opseg, s ruba stube ako možeš. Slabija noga.', why: 'Ahilova tetiva i listovi — sprint i skokovi bez ozljede.' },
  // Trup
  { id: 'plank', group: 'Trup', name: 'Plank na podlakticama', emoji: '🪵', unit: 's', ex: 'plank', lv: [60, 120, 180],
    how: 'Ravna linija, stisnut gluteus, pogled u pod (vrat neutralan).', why: '60 s je minimum za stabilan trup pod benchom.' },
  { id: 'sideplank', group: 'Trup', name: 'Bočni plank (po strani)', emoji: '📐', unit: 's', ex: 'side_plank', lv: [30, 60, 90],
    how: 'Kukovi gore, tijelo u liniji. Slabija strana.', why: 'Bočna stabilnost za promjene smjera.' },
  { id: 'copen', group: 'Trup', name: 'Kopenhagen plank (po strani)', emoji: '🧤', unit: 's', ex: 'copenhagen', lv: [15, 30, 45],
    how: 'Gornja noga na klupi. Slabija strana.', why: 'Aduktori — golmani i nogometaši ih najčešće istegnu.' },
  // Kondicija
  { id: 'swing', group: 'Kondicija', name: 'Zamah girjom 12 kg u nizu', emoji: '🔔', unit: 'pon', ex: 'kb_swing', lv: [30, 50, 100],
    how: 'Zamah iz kukova do visine prsa, bez pauze.', why: 'Stražnji lanac + kondicija u jednom.' },
  { id: 'burpee', group: 'Kondicija', name: 'Burpee (bez skoka) u 2 min', emoji: '🔥', unit: 'pon', ex: 'burpee_lite', lv: [20, 30, 40],
    how: 'Prsa do poda nisu obavezna, ali ustajanje do kraja jest.', why: 'Koliko brzo se oporavljaš između akcija.' },
  { id: 'carry', group: 'Kondicija', name: 'Nošenje 12 kg u jednoj ruci', emoji: '🧳', unit: 's', ex: 'suitcase_carry', lv: [60, 90, 120],
    how: 'Ravno, ramena u ravnini, slabija ruka. Ramena NE podižeš prema ušima.', why: 'Stisak + trup + držanje.' },
  // Pokretljivost
  { id: 'deepsquat', group: 'Pokretljivost', name: 'Duboki čučanj — zadržavanje', emoji: '🧘', unit: 's', ex: 'deep_squat_hold', lv: [60, 120, 300],
    how: 'Pete na podu, leđa što ravnija, opušteno disanje.', why: 'Zdravi kukovi i gležnjevi = manje bolova u leđima.' },
];

/** Kriteriji „spreman za bench“: iz rezultata ciljeva + ručne kvačice. */
export const BENCH_AUTO: { goal: string; min: number; label: string }[] = [
  { goal: 'pushup', min: 20, label: '20 strogih sklekova u nizu' },
  { goal: 'plank', min: 60, label: 'Plank 60 s' },
];
export const BENCH_CHECK: { id: string; label: string }[] = [
  { id: 'nopain', label: 'Sklekovi bez boli, trnaca ili utrnulosti u vratu i rukama' },
  { id: 'scap', label: '15 razvlačenja trake s mirnim ramenima (ne idu prema ušima)' },
  { id: 'ytw', label: 'Ležeći Y/T/W 8 ponavljanja svakog slova, bez boli' },
  { id: 'doc', label: 'Fizioterapeut / liječnik nema ništa protiv potiska na klupi' },
];

export const BENCH_INFO = [
  'Zašto 20 sklekova? U skleku guraš otprilike 2/3 svoje težine (oko 64 %). Ako si 80 kg, to je ~50 kg — otprilike kao početnički bench. 15–20 čistih sklekova znači da su ramena, tetive i trup spremni i za šipku.',
  'Većina trenera traži 10–15 dobrih sklekova kao apsolutni minimum. Zbog hernije C5–C6 tražimo strožih 20 + plank 60 s, da trup i lopatice drže posao umjesto vrata.',
  'Kako krenuti: prvo bučica jednom rukom ili dvije lakše bučice na klupi (manje opterećuje rame i lakše staneš), onda prazna šipka 3×10. Dodaj 2,5 kg tjedno dok zadnje ponavljanje ostaje čisto.',
  'Na klupi: glava cijelo vrijeme na klupi, brada lagano uvučena, ne izvijaj vrat i ne guraj glavu u klupu. Bez maksimalnih pokušaja (1RM). Trnci ili bol u ruci = odmah stani.',
];
