export type Role = 'warm' | 'main' | 'acc' | 'core' | 'fin' | 'mob';

export interface Item {
  ex: string;
  role: Role;
  sets?: number; // default 1
  reps?: [number, number];
  sec?: number;
  rest?: number; // sekunde; undefined = iz postavki
  kg?: number; // početni teret
  v?: number; // početna varijanta (indeks u exercise.variants)
  lower?: boolean; // opterećuje noge
  jump?: boolean;
  log?: boolean; // bilježi kg/ponavljanja (default za main/acc/core reps)
  g?: number; // krug: uzastopne vježbe s istim g rade se kružno
  rounds?: number; // broj krugova (samo prva vježba u krugu)
  groupRest?: number; // odmor nakon kruga (samo prva vježba u krugu)
  addon?: boolean; // dodatak (mobilnost/istezanje) — ostaje i u kratkoj verziji
}

export type Kind = 'snaga' | 'reset' | 'mobilnost' | 'utakmica' | 'oporavak' | 'vrat';

export interface Template {
  key: string; title: string; short: string; kind: Kind; emoji: string; desc: string; items: Item[];
}

const WARM: Item[] = [
  { ex: 'breath_90_90', role: 'warm', sec: 60 },
  { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
  { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
  { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
  { ex: 'wgs', role: 'warm', reps: [3, 3] },
  { ex: 'glute_bridge', role: 'warm', reps: [10, 10] },
];

export const BW_WARM: Item[] = [
  { ex: 'breath_90_90', role: 'warm', sec: 45 },
  { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
  { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
  { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
  { ex: 'wgs', role: 'warm', reps: [3, 3] },
  { ex: 'jumping_jack', role: 'warm', sec: 30, v: 0 },
];

/** Zagrijavanje 4 min — ključno za C5–C6 i kukove. */
export const FB_WARM: Item[] = [
  { ex: 'breath_90_90', role: 'warm', sec: 60 },
  { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
  { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
  { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
];

export const TEMPLATES: Template[] = [
  // ---- Hibrid: Full Body A / B + Gornji BW ekspres (visoka frekvencija, mali volumen) ----
  {
    key: 'FB_A', title: 'Trening A · čučanj + potisak + povlačenje', short: 'Trening A', kind: 'snaga', emoji: '🅰️',
    desc: 'Goblet čučanj, sklekovi, jednoručno veslanje, Kopenhagen. 1–2 radne serije do tehničkog otkaza (RIR 0–1).',
    items: [
      ...FB_WARM,
      { ex: 'goblet_squat', role: 'main', sets: 2, reps: [8, 15], kg: 12, v: 1, lower: true, rest: 120 },
      { ex: 'pushup', role: 'main', sets: 2, reps: [8, 15], v: 1, rest: 90 },
      { ex: 'db_row', role: 'main', sets: 2, reps: [8, 15], kg: 12, v: 1, rest: 75 },
      { ex: 'copenhagen', role: 'core', sets: 2, sec: 20, v: 0, rest: 45 },
    ],
  },
  {
    key: 'FB_B', title: 'Trening B · hinge + uski potisak + stražnje rame', short: 'Trening B', kind: 'snaga', emoji: '🅱️',
    desc: 'Jednonožni RDL, dijamantni sklekovi, face pull trakom, most s bučicom. 1–2 radne serije do tehničkog otkaza.',
    items: [
      ...FB_WARM,
      { ex: 'sl_rdl', role: 'main', sets: 2, reps: [8, 15], kg: 12, v: 1, lower: true, rest: 90 },
      { ex: 'diamond_pushup', role: 'main', sets: 2, reps: [6, 15], v: 2, rest: 90 },
      { ex: 'band_face_pull', role: 'acc', sets: 2, reps: [12, 20], v: 1, rest: 60 },
      { ex: 'loaded_bridge', role: 'acc', sets: 2, reps: [10, 15], kg: 15, v: 1, lower: true, rest: 75 },
    ],
  },
  {
    key: 'FB_X', title: 'Gornji AB · gornji dio + core', short: 'Gornji AB', kind: 'snaga', emoji: '💪',
    desc: 'Fokus na gornji dio tijela i core (noge odmaraju). Po 1 radna serija do otkaza: sklekovi → dijamantni → leđnjaci → laktovi u pod, pa dead bug i bočni plank.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'pushup', role: 'main', sets: 1, reps: [8, 15], v: 1, rest: 60 },
      { ex: 'diamond_pushup', role: 'main', sets: 1, reps: [6, 15], v: 2, rest: 60 },
      { ex: 'back_ext_floor', role: 'acc', sets: 1, reps: [10, 15], v: 0, rest: 45 },
      { ex: 'elbow_press', role: 'acc', sets: 1, reps: [6, 8], v: 0, rest: 30 },
      { ex: 'dead_bug', role: 'core', sets: 2, reps: [8, 10], rest: 30 },
      { ex: 'side_plank', role: 'core', sets: 1, sec: 25, rest: 30 },
    ],
  },
  {
    key: 'FB_K', title: 'Brzi AB · 25 min', short: 'Brzi AB • 25 min', kind: 'snaga', emoji: '⏱️',
    desc: 'Za dan s poslom: cijelo tijelo u 25 min. Dva para (supersetovi) × 2 kruga, svaka serija do tehničkog otkaza (RIR 0–1), pa kratki završetak: stražnje rame + Kopenhagen (aduktori za golmana). Bez ičega iznad glave i bez tereta na leđima.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'goblet_squat', role: 'main', reps: [8, 15], kg: 12, v: 1, lower: true, g: 1, rounds: 2, groupRest: 90, rest: 45 },
      { ex: 'pushup', role: 'main', reps: [8, 15], v: 1, g: 1, rest: 45 },
      { ex: 'db_row', role: 'main', reps: [8, 15], kg: 12, v: 1, g: 2, rounds: 2, groupRest: 90, rest: 45 },
      { ex: 'loaded_bridge', role: 'acc', reps: [10, 15], kg: 15, v: 1, lower: true, g: 2, rest: 45 },
      { ex: 'band_face_pull', role: 'acc', reps: [12, 20], v: 1, g: 3, rounds: 1, groupRest: 0, rest: 20 },
      { ex: 'elbow_press', role: 'acc', reps: [6, 8], v: 0, g: 3, rest: 20 },
      { ex: 'copenhagen', role: 'core', sec: 20, v: 0, g: 3, rest: 0 },
    ],
  },
  {
    key: 'BW_K', title: 'Brzi krug · 25 min', short: 'Brzi krug • 25 min', kind: 'snaga', emoji: '⏱️',
    desc: 'Za radni dan: vlastita težina u 25 min. Dva para × 3 kruga s kratkim prijelazima (zadišeš se), pa kratki trup. Bez ičega na vratu.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'air_squat', role: 'main', reps: [15, 25], v: 0, lower: true, g: 1, rounds: 3, groupRest: 60, rest: 15 },
      { ex: 'pushup', role: 'main', reps: [8, 20], v: 1, g: 1, rest: 15 },
      { ex: 'reverse_lunge', role: 'main', reps: [8, 12], v: 0, lower: true, g: 2, rounds: 3, groupRest: 60, rest: 15 },
      { ex: 'towel_row', role: 'acc', reps: [10, 15], v: 0, g: 2, rest: 15 },
      { ex: 'plank', role: 'core', sec: 30, v: 0, g: 3, rounds: 1, groupRest: 0, rest: 15 },
      { ex: 'dead_bug', role: 'core', reps: [6, 6], v: 1, g: 3, rest: 0 },
    ],
  },
  {
    key: 'BW_A', title: 'Tijelo A · čučanj + sklek (krug)', short: 'Krug A', kind: 'snaga', emoji: '🔥',
    desc: 'Vlastita težina, kružno: čučnjevi, sklekovi, jednonožni most, veslanje ručnikom, plank. Kratki prijelazi — zadišeš se. Završava 90/90 PAILs/RAILs.',
    items: [
      ...BW_WARM,
      { ex: 'air_squat', role: 'main', reps: [15, 25], v: 0, lower: true, g: 1, rounds: 3, groupRest: 60, rest: 15 },
      { ex: 'pushup', role: 'main', reps: [8, 20], v: 1, g: 1, rest: 15 },
      { ex: 'sl_glute_bridge', role: 'acc', reps: [10, 15], v: 1, lower: true, g: 1, rest: 15 },
      { ex: 'towel_row', role: 'acc', reps: [10, 15], v: 0, g: 1, rest: 15 },
      { ex: 'plank', role: 'core', sec: 30, v: 0, g: 1, rest: 15 },
      { ex: 'mountain_climber', role: 'fin', sets: 2, sec: 20, v: 1, rest: 20, log: false },
      { ex: 'pails_90_90', role: 'fin' },
    ],
  },
  {
    key: 'BW_B', title: 'Tijelo B · jedna noga + guranje (krug)', short: 'Krug B', kind: 'snaga', emoji: '⚡',
    desc: 'Iskoraci, step-up na klupu, propadanja na klupi, sklekovi s nogama gore, Y-T-W, obrnuti trbušnjaci. Završava fleksorom kuka.',
    items: [
      ...BW_WARM,
      { ex: 'reverse_lunge', role: 'main', reps: [8, 12], v: 0, lower: true, g: 1, rounds: 3, groupRest: 60, rest: 15 },
      { ex: 'pushup', role: 'main', reps: [6, 15], v: 2, g: 1, rest: 15 },
      { ex: 'step_up', role: 'acc', reps: [8, 12], v: 1, lower: true, g: 1, rest: 15 },
      { ex: 'bench_dip', role: 'acc', reps: [8, 15], v: 0, g: 1, rest: 15 },
      { ex: 'prone_ytw', role: 'acc', reps: [8, 10], v: 0, g: 1, rest: 15 },
      { ex: 'reverse_crunch', role: 'core', reps: [10, 15], v: 0, g: 1, rest: 15 },
      { ex: 'burpee_lite', role: 'fin', sets: 2, sec: 30, v: 0, rest: 30, log: false },
      { ex: 'pails_hip_flexor', role: 'fin' },
    ],
  },
  {
    key: 'BW_C', title: 'Tijelo C · bočno, eksplozivno (krug)', short: 'Krug C', kind: 'snaga', emoji: '🧤',
    desc: 'Kozački čučanj, skokovi iz čučnja, sklekovi, bočni plank, medvjed, zidni čučanj. Završava stražnjom ložom.',
    items: [
      ...BW_WARM,
      { ex: 'cossack', role: 'main', reps: [5, 8], v: 1, lower: true, g: 1, rounds: 3, groupRest: 60, rest: 15 },
      { ex: 'squat_jump', role: 'main', reps: [6, 10], v: 0, lower: true, jump: true, g: 1, rest: 15 },
      { ex: 'pushup', role: 'main', reps: [8, 20], v: 1, g: 1, rest: 15 },
      { ex: 'towel_row', role: 'acc', reps: [10, 15], v: 1, g: 1, rest: 15 },
      { ex: 'side_plank', role: 'core', sec: 25, v: 1, g: 1, rest: 15 },
      { ex: 'wall_sit', role: 'fin', sets: 1, sec: 45, v: 1, lower: true, rest: 20, log: false },
      { ex: 'high_knees', role: 'fin', sets: 2, sec: 20, v: 1, rest: 20, log: false, jump: true },
      { ex: 'pails_hamstring', role: 'fin' },
    ],
  },
  {
    key: 'BW_U', title: 'Tijelo · gornji dio + trup (noge odmaraju)', short: 'Krug gornji', kind: 'snaga', emoji: '💪',
    desc: 'Za tešku smjenu ili dan prije utakmice: sklekovi, veslanje, propadanja, trup — bez nogu.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'pushup_incline', role: 'warm', reps: [8, 8] },
      { ex: 'pushup', role: 'main', reps: [8, 20], v: 1, g: 1, rounds: 3, groupRest: 50, rest: 15 },
      { ex: 'towel_row', role: 'main', reps: [10, 15], v: 0, g: 1, rest: 15 },
      { ex: 'bench_dip', role: 'acc', reps: [8, 15], v: 0, g: 1, rest: 15 },
      { ex: 'shoulder_taps', role: 'core', sec: 30, v: 0, g: 1, rest: 15 },
      { ex: 'dead_bug', role: 'core', reps: [6, 6], v: 1, g: 1, rest: 15 },
      { ex: 'legs_up_wall', role: 'fin', sec: 120 },
    ],
  },
  {
    key: 'HIPS', title: 'Kukovi · unlock', short: 'Kukovi', kind: 'mobilnost', emoji: '🔓',
    desc: 'Sve smjerove kuka: CARs, 90/90 s podizanjem, žaba, kozački, duboki čučanj, golub PAILs/RAILs, avion. ~15–20 min.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'hip_cars', role: 'warm', reps: [3, 3] },
      { ex: 'standing_hip_cars', role: 'mob', reps: [3, 3] },
      { ex: 'hip_90_90', role: 'mob', reps: [8, 8] },
      { ex: 'lift_offs', role: 'mob', reps: [5, 5] },
      { ex: 'frog_rockback', role: 'mob', reps: [10, 10] },
      { ex: 'cossack', role: 'mob', reps: [5, 5], v: 0 },
      { ex: 'deep_squat_hold', role: 'mob', sec: 60 },
      { ex: 'pails_pigeon', role: 'mob' },
      { ex: 'hip_airplane', role: 'mob', reps: [4, 4] },
      { ex: 'butterfly', role: 'mob', sec: 45 },
    ],
  },
  {
    key: 'STRETCH', title: 'Istezanje (samo zagrijan)', short: 'Istezanje', kind: 'oporavak', emoji: '🤸',
    desc: 'Poslije treninga ili navečer kad si topao: stražnja loža, kvadriceps, fleksor kuka, golub, list, prsa, leđa.',
    items: [
      { ex: 'hamstring_strap', role: 'mob', sec: 40 },
      { ex: 'quad_stretch', role: 'mob', sec: 30 },
      { ex: 'couch_stretch', role: 'mob', sec: 40 },
      { ex: 'pigeon', role: 'mob', sec: 45 },
      { ex: 'figure4', role: 'mob', sec: 30 },
      { ex: 'butterfly', role: 'mob', sec: 40 },
      { ex: 'calf_stretch', role: 'mob', sec: 30 },
      { ex: 'doorway_pec', role: 'mob', sec: 30 },
      { ex: 'thread_needle', role: 'mob', reps: [5, 5] },
      { ex: 'sphinx', role: 'mob', sec: 40 },
      { ex: 'lying_twist', role: 'mob', sec: 30 },
      { ex: 'childs_pose', role: 'mob', sec: 45 },
    ],
  },
  {
    key: 'SK', title: 'Brza snaga · 25 min', short: 'Brza snaga • 25 min', kind: 'snaga', emoji: '⏱️',
    desc: 'Za radni dan: s opremom u 25 min. Dva para (supersetovi) × 2 kruga, svaka serija do tehničkog otkaza, pa stražnje rame i bočni plank. Bez potisaka iznad glave.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 45 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'goblet_squat', role: 'main', reps: [6, 10], kg: 12, v: 1, lower: true, g: 1, rounds: 2, groupRest: 90, rest: 45 },
      { ex: 'bench_press', role: 'main', reps: [6, 10], v: 1, g: 1, rest: 45 },
      { ex: 'kb_swing', role: 'main', reps: [12, 15], v: 1, lower: true, g: 2, rounds: 2, groupRest: 90, rest: 45 },
      { ex: 'db_row', role: 'acc', reps: [8, 12], kg: 12, g: 2, rest: 45 },
      { ex: 'band_pullapart', role: 'acc', reps: [15, 25], g: 3, rounds: 1, groupRest: 0, rest: 20 },
      { ex: 'side_plank', role: 'core', sec: 30, v: 1, g: 3, rest: 0 },
    ],
  },
  {
    key: 'A', title: 'Snaga A · čučanj + potisak', short: 'Snaga A', kind: 'snaga', emoji: '🏋️',
    desc: 'Goblet čučanj, bench, jednonožno RDL, veslanje, Kopenhagen. Završava 90/90 PAILs/RAILs.',
    items: [
      ...WARM,
      { ex: 'goblet_squat', role: 'main', sets: 2, reps: [6, 10], v: 1, lower: true },
      { ex: 'bench_press', role: 'main', sets: 2, reps: [6, 10], v: 1 },
      { ex: 'sl_rdl', role: 'acc', sets: 2, reps: [8, 10], v: 1, lower: true },
      { ex: 'db_row', role: 'acc', sets: 2, reps: [8, 12], kg: 12, rest: 45 },
      { ex: 'copenhagen', role: 'core', sets: 2, sec: 20, v: 0, lower: true, rest: 30 },
      { ex: 'dead_bug', role: 'core', sets: 1, reps: [6, 6], v: 1 },
      { ex: 'pails_90_90', role: 'fin' },
    ],
  },
  {
    key: 'B', title: 'Snaga B · kuk + vuča', short: 'Snaga B', kind: 'snaga', emoji: '🔥',
    desc: 'Zamasi girjom, bugarski čučanj, sklekovi, hip thrust, veslanje trakom, bočni plank. Završava fleksorom kuka.',
    items: [
      ...WARM,
      { ex: 'kb_swing', role: 'main', sets: 3, reps: [12, 15], v: 1, rest: 45, lower: true },
      { ex: 'split_squat', role: 'main', sets: 2, reps: [6, 10], kg: 8, v: 2, lower: true },
      { ex: 'pushup', role: 'main', sets: 2, reps: [6, 15], v: 1, rest: 60 },
      { ex: 'hip_thrust', role: 'acc', sets: 2, reps: [10, 15], v: 2, lower: true },
      { ex: 'band_row', role: 'acc', sets: 2, reps: [15, 25], v: 1, rest: 45 },
      { ex: 'side_plank', role: 'core', sets: 2, sec: 30, v: 1, rest: 15 },
      { ex: 'pails_hip_flexor', role: 'fin' },
    ],
  },
  {
    key: 'C', title: 'Snaga C · golman, bočno, jedna noga', short: 'Snaga C', kind: 'snaga', emoji: '🧤',
    desc: 'Bočni skokovi, kozački čučanj, iskorak unatrag, jednoručni bench, trake, stražnja loža, nošenje. Završava stražnjom ložom.',
    items: [
      ...WARM,
      { ex: 'lateral_bound', role: 'main', sets: 2, reps: [4, 4], v: 0, rest: 30, lower: true, jump: true, log: false },
      { ex: 'cossack', role: 'main', sets: 2, reps: [5, 8], v: 2, rest: 45, lower: true },
      { ex: 'reverse_lunge', role: 'acc', sets: 2, reps: [8, 10], kg: 10, v: 1, lower: true },
      { ex: 'db_bench_1arm', role: 'main', sets: 2, reps: [8, 12], kg: 12 },
      { ex: 'band_pullapart', role: 'acc', sets: 2, reps: [15, 25], v: 0, rest: 30 },
      { ex: 'ham_curl_towel', role: 'acc', sets: 2, reps: [8, 12], v: 0, rest: 40, lower: true },
      { ex: 'suitcase_carry', role: 'core', sets: 2, sec: 30, v: 0, rest: 15 },
      { ex: 'pails_hamstring', role: 'fin' },
    ],
  },
  {
    key: 'G', title: 'Snaga G · gornji dio + trup (noge odmaraju)', short: 'Gornji + trup', kind: 'snaga', emoji: '💪',
    desc: 'Za dane teške smjene ili dan prije utakmice: noge se ne opterećuju.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 60 },
      { ex: 'cat_cow', role: 'warm', reps: [6, 6] },
      { ex: 'shoulder_cars', role: 'warm', reps: [2, 2] },
      { ex: 'pushup_incline', role: 'warm', reps: [8, 8] },
      { ex: 'bench_press', role: 'main', sets: 2, reps: [6, 10], v: 1 },
      { ex: 'db_row', role: 'main', sets: 2, reps: [8, 12], kg: 12, rest: 45 },
      { ex: 'pushup', role: 'acc', sets: 1, reps: [6, 15], v: 1 },
      { ex: 'band_pullapart', role: 'acc', sets: 2, reps: [15, 25], rest: 30 },
      { ex: 'dead_bug', role: 'core', sets: 2, reps: [6, 6], v: 1 },
      { ex: 'side_plank', role: 'core', sets: 1, sec: 30, v: 1 },
      { ex: 'legs_up_wall', role: 'fin', sec: 120 },
    ],
  },
  {
    key: 'R_MORNING', title: 'Jutarnji reset', short: 'Jutro', kind: 'reset', emoji: '🌅',
    desc: 'Disanje, vrat, kralježnica, ramena, kukovi, gležnjevi — 5 minuta.',
    items: [
      { ex: 'breath_90_90', role: 'mob', sec: 60 },
      { ex: 'chin_tuck', role: 'mob', reps: [6, 6] },
      { ex: 'cat_cow', role: 'mob', reps: [6, 6] },
      { ex: 'shoulder_cars', role: 'mob', reps: [2, 2] },
      { ex: 'hip_cars', role: 'mob', reps: [2, 2] },
      { ex: 'ankle_cars', role: 'mob', reps: [3, 3] },
    ],
  },
  {
    key: 'R_SHIFT', title: 'Reset poslije smjene · limfa', short: 'Poslije smjene', kind: 'oporavak', emoji: '🦵',
    desc: 'Noge gore, pumpa gležnjeva, roler, kukovi, disanje — vraća noge nakon stajanja.',
    items: [
      { ex: 'legs_up_wall', role: 'mob', sec: 120 },
      { ex: 'ankle_pumps', role: 'mob', sec: 45 },
      { ex: 'roll_calves', role: 'mob', sec: 45 },
      { ex: 'roll_quads', role: 'mob', sec: 40 },
      { ex: 'hip_90_90', role: 'mob', reps: [6, 6] },
      { ex: 'childs_pose', role: 'mob', sec: 60 },
    ],
  },
  {
    key: 'R_EVENING', title: 'Večernje gašenje', short: 'Večer', kind: 'reset', emoji: '🌙',
    desc: 'Rotacija prsnog dijela, dječji položaj, box disanje, fiziološki uzdasi — za san.',
    items: [
      { ex: 'open_book', role: 'mob', reps: [5, 5] },
      { ex: 'childs_pose', role: 'mob', sec: 60 },
      { ex: 'box_breath', role: 'mob', sec: 120 },
      { ex: 'phys_sigh', role: 'mob', sec: 60 },
    ],
  },
  {
    key: 'MOB', title: 'Mobilnost · PAILs/RAILs', short: 'Mobilnost', kind: 'mobilnost', emoji: '🧘',
    desc: 'Kukovi i ramena: CARs + vođeni PAILs/RAILs. Za slobodne dane bez snage.',
    items: [
      { ex: 'breath_90_90', role: 'warm', sec: 60 },
      { ex: 'hip_cars', role: 'warm', reps: [3, 3] },
      { ex: 'hip_90_90', role: 'warm', reps: [8, 8] },
      { ex: 'glute_bridge', role: 'warm', reps: [10, 10] },
      { ex: 'pails_90_90', role: 'mob' },
      { ex: 'pails_hip_flexor', role: 'mob' },
      { ex: 'shoulder_cars', role: 'mob', reps: [3, 3] },
      { ex: 'wall_slides', role: 'mob', reps: [8, 8] },
    ],
  },
  {
    key: 'NECK', title: 'Njega vrata', short: 'Vrat', kind: 'vrat', emoji: '🛟',
    desc: 'Nježno: duboki fleksori, lopatice, prsni dio. Kad vrat "javlja" ili nakon dugog dana.',
    items: [
      { ex: 'breath_90_90', role: 'mob', sec: 60 },
      { ex: 'chin_tuck', role: 'mob', reps: [8, 8] },
      { ex: 'band_pullapart', role: 'mob', reps: [15, 15] },
      { ex: 'wall_slides', role: 'mob', reps: [6, 6] },
      { ex: 'open_book', role: 'mob', reps: [4, 4] },
      { ex: 'childs_pose', role: 'mob', sec: 45 },
    ],
  },
  {
    key: 'MATCH_PRE', title: 'Aktivacija prije utakmice', short: 'Prije utakmice', kind: 'utakmica', emoji: '⚡',
    desc: '10 minuta: smiri glavu, otvori kukove, upali gluteus i golmanski stav.',
    items: [
      { ex: 'box_breath', role: 'warm', sec: 60 },
      { ex: 'hip_cars', role: 'warm', reps: [2, 2] },
      { ex: 'wgs', role: 'warm', reps: [3, 3] },
      { ex: 'glute_bridge', role: 'warm', reps: [10, 10] },
      { ex: 'cossack', role: 'warm', reps: [4, 4], v: 1 },
      { ex: 'gk_shuffle', role: 'warm', sets: 3, sec: 15, rest: 20 },
      { ex: 'lateral_bound', role: 'warm', sets: 2, reps: [3, 3], rest: 30, jump: true },
    ],
  },
  {
    key: 'MATCH_POST', title: 'Oporavak poslije utakmice', short: 'Poslije utakmice', kind: 'oporavak', emoji: '🧊',
    desc: 'Spusti puls, noge gore, roler, kukovi — oporavak isti dan ili sutra ujutro.',
    items: [
      { ex: 'phys_sigh', role: 'mob', sec: 60 },
      { ex: 'legs_up_wall', role: 'mob', sec: 180 },
      { ex: 'ankle_pumps', role: 'mob', sec: 60 },
      { ex: 'roll_calves', role: 'mob', sec: 45 },
      { ex: 'roll_quads', role: 'mob', sec: 40 },
      { ex: 'hip_90_90', role: 'mob', reps: [6, 6] },
      { ex: 'childs_pose', role: 'mob', sec: 60 },
    ],
  },
];

export const TPL: Record<string, Template> = Object.fromEntries(TEMPLATES.map((t) => [t.key, t]));
// ---- Dodaci za Trening A / B / Gornji AB / Brzi AB: mobilnost kukova (~10 min) i istezanje onoga što se radilo ----
export const HIP_MOB: Item[] = [
  { ex: 'standing_hip_cars', role: 'fin', reps: [3, 3] },
  { ex: 'hip_90_90', role: 'fin', reps: [8, 8] },
  { ex: 'lift_offs', role: 'fin', reps: [5, 5] },
  { ex: 'frog_rockback', role: 'fin', reps: [10, 10] },
  { ex: 'cossack', role: 'fin', reps: [5, 5], v: 0 },
  { ex: 'deep_squat_hold', role: 'fin', sec: 60 },
  { ex: 'hip_airplane', role: 'fin', reps: [4, 4] },
  { ex: 'butterfly', role: 'fin', sec: 45 },
];
export const STRETCH_FOR: Record<string, { what: string; items: Item[] }> = {
  FB_A: {
    what: 'kvadriceps, prednji kuk, aduktori, prsa, leđa',
    items: [
      { ex: 'couch_stretch', role: 'fin', sec: 40 },
      { ex: 'quad_stretch', role: 'fin', sec: 30 },
      { ex: 'butterfly', role: 'fin', sec: 45 },
      { ex: 'doorway_pec', role: 'fin', sec: 30 },
      { ex: 'thread_needle', role: 'fin', reps: [5, 5] },
      { ex: 'childs_pose', role: 'fin', sec: 45 },
    ],
  },
  FB_B: {
    what: 'stražnja loža, gluteus, prsa/tricepsi, stražnje rame',
    items: [
      { ex: 'hamstring_strap', role: 'fin', sec: 40 },
      { ex: 'pigeon', role: 'fin', sec: 45 },
      { ex: 'figure4', role: 'fin', sec: 30 },
      { ex: 'doorway_pec', role: 'fin', sec: 30 },
      { ex: 'thread_needle', role: 'fin', reps: [5, 5] },
      { ex: 'childs_pose', role: 'fin', sec: 45 },
    ],
  },
  FB_K: {
    what: 'prednji kuk, gluteus, prsa, gornja leđa',
    items: [
      { ex: 'couch_stretch', role: 'fin', sec: 40 },
      { ex: 'figure4', role: 'fin', sec: 30 },
      { ex: 'doorway_pec', role: 'fin', sec: 30 },
      { ex: 'thread_needle', role: 'fin', reps: [5, 5] },
      { ex: 'childs_pose', role: 'fin', sec: 45 },
    ],
  },
  FB_X: {
    what: 'prsa, tricepsi, gornja leđa, prsni dio + noge gore',
    items: [
      { ex: 'doorway_pec', role: 'fin', sec: 30 },
      { ex: 'open_book', role: 'fin', reps: [5, 5] },
      { ex: 'thread_needle', role: 'fin', reps: [5, 5] },
      { ex: 'childs_pose', role: 'fin', sec: 45 },
      { ex: 'lying_twist', role: 'fin', sec: 30 },
      { ex: 'legs_up_wall', role: 'fin', sec: 90 },
    ],
  },
};
// Krugovi (vlastita težina) i S opremom koriste iste ciljane rutine istezanja
const C_STRETCH = {
  what: 'aduktori, gluteus, stražnja loža, gornja leđa',
  items: [
    { ex: 'butterfly', role: 'fin', sec: 45 },
    { ex: 'pigeon', role: 'fin', sec: 45 },
    { ex: 'hamstring_strap', role: 'fin', sec: 40 },
    { ex: 'figure4', role: 'fin', sec: 30 },
    { ex: 'thread_needle', role: 'fin', reps: [5, 5] },
    { ex: 'childs_pose', role: 'fin', sec: 45 },
  ] as Item[],
};
Object.assign(STRETCH_FOR, {
  BW_A: STRETCH_FOR.FB_A, BW_B: STRETCH_FOR.FB_A, BW_C: C_STRETCH, BW_U: STRETCH_FOR.FB_X, BW_K: STRETCH_FOR.FB_K,
  A: STRETCH_FOR.FB_A, B: STRETCH_FOR.FB_B, C: C_STRETCH, G: STRETCH_FOR.FB_X, SK: STRETCH_FOR.FB_K,
});
export const ADDON_BASES = ['FB_A', 'FB_B', 'FB_X', 'FB_K', 'BW_A', 'BW_B', 'BW_C', 'BW_U', 'BW_K', 'A', 'B', 'C', 'G', 'SK'];
/** Dijelovi treninga: z = zagrijavanje, m = mobilnost (cijelo tijelo), k = mobilnost kukova, g = glavni trening, s = istezanje. */
export interface Secs { z: boolean; m: boolean; k: boolean; g: boolean; s: boolean }
export const SEC_DEFAULT: Secs = { z: true, m: false, k: false, g: true, s: false };
export const secFlags = (c: Secs) => (c.z ? 'z' : '') + (c.m ? 'm' : '') + (c.k ? 'k' : '') + (c.g ? 'g' : '') + (c.s ? 's' : '');
export const parseFlags = (f: string): Secs => ({ z: f.includes('z'), m: f.includes('m'), k: f.includes('k'), g: f.includes('g'), s: f.includes('s') });
/** Ključ treninga s odabranim dijelovima: FB_A (zagrijavanje + glavni) ili FB_A~zmgs. */
export const secKey = (base: string, c: Secs) => {
  const f = secFlags(c);
  return !ADDON_BASES.includes(base) || f === 'zg' || f === '' ? base : `${base}~${f}`;
};
/** Stari ključevi (FB_A_M/_S/_MS) i novi (FB_A~zmgs) → bazni trening + dijelovi. */
export const splitAddon = (key: string): Secs & { base: string } => {
  const n = key.match(/^(.+)~([zmkgs]+)$/);
  if (n && ADDON_BASES.includes(n[1])) return { base: n[1], ...parseFlags(n[2]) };
  const o = key.match(/^(.+)_(M|S|MS)$/);
  if (o && ADDON_BASES.includes(o[1])) return { base: o[1], ...SEC_DEFAULT, k: o[2].includes('M'), s: o[2].includes('S') };
  return { base: key, ...SEC_DEFAULT };
};
/** FB_A_M = + mobilnost, FB_A_S = + istezanje, FB_A_MS = oboje (stari ključevi, ostaju zbog povijesti). */
export const addonKey = (base: string, k: boolean, st: boolean) => secKey(base, { ...SEC_DEFAULT, k, s: st });

// ---- Mobilnost nakon zagrijavanja: cijelo tijelo (prsni dio, ramena, gležnjevi, kukovi), ne samo kukovi ----
const MOB_FULL: Item[] = [
  { ex: 'open_book', role: 'mob', reps: [5, 5] },
  { ex: 'wall_slides', role: 'mob', reps: [8, 8] },
  { ex: 'ankle_cars', role: 'mob', reps: [3, 3] },
  { ex: 'hip_90_90', role: 'mob', reps: [6, 6] },
  { ex: 'standing_hip_cars', role: 'mob', reps: [3, 3] },
  { ex: 'deep_squat_hold', role: 'mob', sec: 45 },
];
const MOB_UPPER: Item[] = [
  { ex: 'open_book', role: 'mob', reps: [6, 6] },
  { ex: 'wall_slides', role: 'mob', reps: [10, 10] },
  { ex: 'shoulder_cars', role: 'mob', reps: [3, 3] },
  { ex: 'hip_90_90', role: 'mob', reps: [5, 5] },
  { ex: 'deep_squat_hold', role: 'mob', sec: 45 },
];
const UPPER_BASES = ['FB_X', 'BW_U', 'G'];
export const MOB_FOR = (base: string) => (UPPER_BASES.includes(base)
  ? { what: 'prsni dio, lopatice, ramena + malo kukova', items: MOB_UPPER }
  : { what: 'prsni dio, lopatice, gležnjevi, kukovi', items: MOB_FULL });

const MOB10: Template = { key: 'MOB10', title: 'Mobilnost kukova · 10 min', short: 'Kukovi 10′', kind: 'mobilnost', emoji: '🔓', desc: 'CARs, 90/90 s podizanjem, žaba, kozački, duboki čučanj, avion, leptir.', items: HIP_MOB.map((i) => ({ ...i, role: 'mob' as const })) };
TEMPLATES.push(MOB10); TPL.MOB10 = MOB10;
/** Samostalno: mobilnost i istezanje za dan odmora (torakalni dio + kukovi + opće istezanje). */
export const MOB_ONLY = 'MOBST';
const MOBST: Template = {
  key: MOB_ONLY, title: 'Samo mobilnost i istezanje', short: 'Samo mobilnost / istezanje', kind: 'mobilnost', emoji: '🧘',
  desc: 'Za dan odmora: torakalni dio (mačka-krava, otvorena knjiga, provlačenje), svi smjerovi kuka, pa opće istezanje. Bez opterećenja vrata.',
  items: [
    { ex: 'cat_cow', role: 'mob', reps: [6, 6] },
    { ex: 'open_book', role: 'mob', reps: [5, 5] },
    { ex: 'thread_needle', role: 'mob', reps: [5, 5] },
    ...HIP_MOB.map((i) => ({ ...i, role: 'mob' as const })),
    { ex: 'couch_stretch', role: 'mob', sec: 40 },
    { ex: 'hamstring_strap', role: 'mob', sec: 40 },
    { ex: 'doorway_pec', role: 'mob', sec: 30 },
    { ex: 'childs_pose', role: 'mob', sec: 45 },
  ],
};
TEMPLATES.push(MOBST); TPL[MOB_ONLY] = MOBST;
for (const b of ADDON_BASES) {
  const t = TPL[b];
  const warm = t.items.filter((i) => i.role === 'warm');
  const main = t.items.filter((i) => i.role !== 'warm');
  for (let n = 1; n < 32; n++) {
    const c: Secs = { z: !!(n & 1), m: !!(n & 2), k: !!(n & 4), g: !!(n & 8), s: !!(n & 16) };
    const k = secKey(b, c);
    if (k === b) continue;
    const parts = [c.z && 'zagrijavanje', c.m && 'mobilnost', c.k && 'kukovi', c.g && 'glavni', c.s && 'istezanje'].filter(Boolean).join(' + ');
    const name = t.short.split(' • ')[0];
    TPL[k] = {
      ...t, key: k, kind: c.g ? t.kind : 'mobilnost',
      title: `${t.title.split(' · ')[0]} · ${parts}`,
      short: c.g ? name + (c.m ? ' + mobilnost' : '') + (c.k ? ' + kukovi' : '') + (c.s ? ' + istezanje' : '') + (c.z ? '' : ' (bez zagrij.)') : `${name}: ${parts}`,
      items: [
        ...(c.z ? warm : []),
        ...(c.m ? MOB_FOR(b).items.map((i) => ({ ...i, addon: true })) : []),
        ...(c.k ? HIP_MOB.map((i) => ({ ...i, role: 'mob' as const, addon: true })) : []),
        ...(c.g ? main : []),
        ...(c.s ? STRETCH_FOR[b].items.map((i) => ({ ...i, role: 'fin' as const, addon: true })) : []),
      ],
    };
  }
  // stari ključevi (zapisani treninzi) pokazuju na nove
  for (const [suf, m, st] of [['M', true, false], ['S', false, true], ['MS', true, true]] as [string, boolean, boolean][]) TPL[`${b}_${suf}`] = TPL[addonKey(b, m, st)];
}

export const STRENGTH_ROTATION = ['A', 'B', 'C'];
export const BW_ROTATION = ['BW_A', 'BW_B', 'BW_C'];
/** Slobodni dani: Trening A → Trening B → Gornji AB, pa ispočetka. Radni dan: Brzi AB • 25 min. */
export const HYBRID_ROTATION = ['FB_A', 'FB_B', 'FB_X'];
/** Krugovi i S opremom: A → B → C na slobodne dane, gornji dio posebno. */
export const rotationFor = (phase?: string): string[] => (phase === 'oprema' ? STRENGTH_ROTATION : phase === 'bw' ? BW_ROTATION : HYBRID_ROTATION);
/** Brzi AB • 25 min: skraćeni AB za radne dane. */
export const SHORT_KEY = 'FB_K';
export const upperFor = (phase?: string) => (phase === 'oprema' ? 'G' : phase === 'bw' ? 'BW_U' : 'FB_X');
/** Brzi trening od 25 min za radni dan, po fazi. */
export const quickFor = (phase?: string) => (phase === 'oprema' ? 'SK' : phase === 'bw' ? 'BW_K' : SHORT_KEY);
/** Kratki opis opcije na ekranu Danas. */
export const OPT_DESC: Record<string, string> = {
  FB_A: 'Puni trening: čučanj · sklekovi · veslanje.', FB_B: 'Puni trening: hinge · uski sklek · face pull · most.',
  BW_A: 'Krug: čučnjevi · sklekovi · most · veslanje.', BW_B: 'Krug: iskoraci · step-up · propadanja · Y-T-W.', BW_C: 'Krug: bočno i eksplozivno — za golmana.',
  A: 'Snaga: goblet · bench · RDL · veslanje.', B: 'Snaga: zamasi · bugarski · hip thrust · trake.', C: 'Snaga: bočno, jedna noga — za golmana.',
};
