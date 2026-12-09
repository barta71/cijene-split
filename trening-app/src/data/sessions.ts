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

export const TEMPLATES: Template[] = [
  {
    key: 'A', title: 'Snaga A · čučanj + potisak', short: 'Snaga A', kind: 'snaga', emoji: '🏋️',
    desc: 'Goblet čučanj, bench, jednonožno RDL, veslanje, Kopenhagen. Završava 90/90 PAILs/RAILs.',
    items: [
      ...WARM,
      { ex: 'goblet_squat', role: 'main', sets: 2, reps: [6, 10], v: 0, lower: true },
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
      { ex: 'kb_swing', role: 'main', sets: 3, reps: [12, 15], v: 1, rest: 60, lower: true },
      { ex: 'split_squat', role: 'main', sets: 2, reps: [6, 10], kg: 8, v: 2, lower: true },
      { ex: 'pushup', role: 'main', sets: 2, reps: [6, 15], v: 1, rest: 90 },
      { ex: 'hip_thrust', role: 'acc', sets: 2, reps: [10, 15], v: 2, lower: true },
      { ex: 'band_row', role: 'acc', sets: 2, reps: [15, 25], v: 1, rest: 45 },
      { ex: 'side_plank', role: 'core', sets: 2, sec: 30, v: 1, rest: 20 },
      { ex: 'pails_hip_flexor', role: 'fin' },
    ],
  },
  {
    key: 'C', title: 'Snaga C · golman, bočno, jedna noga', short: 'Snaga C', kind: 'snaga', emoji: '🧤',
    desc: 'Bočni skokovi, kozački čučanj, iskorak unatrag, jednoručni bench, trake, stražnja loža, nošenje. Završava stražnjom ložom.',
    items: [
      ...WARM,
      { ex: 'lateral_bound', role: 'main', sets: 2, reps: [4, 4], v: 0, rest: 45, lower: true, jump: true, log: false },
      { ex: 'cossack', role: 'main', sets: 2, reps: [5, 8], v: 2, rest: 60, lower: true },
      { ex: 'reverse_lunge', role: 'acc', sets: 2, reps: [8, 10], kg: 10, v: 1, lower: true },
      { ex: 'db_bench_1arm', role: 'main', sets: 2, reps: [8, 12], kg: 12 },
      { ex: 'band_pullapart', role: 'acc', sets: 2, reps: [15, 25], v: 0, rest: 30 },
      { ex: 'ham_curl_towel', role: 'acc', sets: 2, reps: [8, 12], v: 0, rest: 60, lower: true },
      { ex: 'suitcase_carry', role: 'core', sets: 2, sec: 30, v: 0, rest: 20 },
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
export const STRENGTH_ROTATION = ['A', 'B', 'C'];
