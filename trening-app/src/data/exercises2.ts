import type { AnimSpec } from '../anim/figure';
import { ANK } from '../anim/figure';
import type { Exercise } from './exercises';

const F = ANK;
const N = 'Glava u produžetku trupa — ne zabacuj i ne guraj bradu naprijed.';
const QUAD = { hip: [90, 132] as [number, number], t: 0, h: 5, hand: [140, 176] as [number, number], hand2: [140, 176] as [number, number], ank: [52, 172] as [number, number], ank2: [52, 172] as [number, number], ft: 180, ft2: 180 };
const PLANK_HI = { hip: [123, 141] as [number, number], t: -20, hand: [170, 176] as [number, number], hand2: [170, 176] as [number, number], ank: [50, 166] as [number, number], ank2: [50, 166] as [number, number], ft: 80, ft2: 80 };
const SIT9090 = { hip: [120, 160] as [number, number], t: -90, sw: 11, hw: 7, face: 0 as const, kb2: 1, as: 0.6, hand: [140, 140] as [number, number], hand2: [100, 140] as [number, number] };

const A: Record<string, AnimSpec> = {
  air_squat: {
    frames: [
      { hip: [118, 100], t: -90, hand: [166, 58], hand2: [166, 58], ank: [122, F] },
      { hip: [96, 137], t: -60, h: -62, hand: [170, 98], hand2: [170, 98], ank: [122, F] },
    ], ms: 1100,
  },
  squat_jump: {
    frames: [
      { hip: [98, 136], t: -62, h: -64, hand: [104, 136], hand2: [104, 136], ank: [122, F] },
      { hip: [120, 84], t: -92, hand: [164, 40], hand2: [164, 40], ank: [122, 162], ank2: [118, 160], ft: 60, ft2: 60 },
    ], ms: 380, hold: [250, 60],
  },
  wall_sit: {
    frames: [
      { hip: [92, 138], t: -90, hand: [118, 134], hand2: [118, 134], ank: [132, F] },
      { hip: [92, 138], t: -91, hand: [118, 132], hand2: [118, 132], ank: [132, F] },
    ], ms: 3000, props: [{ type: 'wall', x: 74 }],
  },
  bench_dip: {
    frames: [
      { hip: [114, 134], t: -90, hand: [100, 134], hand2: [100, 134], ank: [168, F], eb: -1 },
      { hip: [116, 160], t: -88, hand: [100, 134], hand2: [100, 134], ank: [168, F], eb: 1 },
    ], ms: 1200, props: [{ type: 'bench', x: 40, y: 138, w: 64 }],
  },
  towel_row: {
    frames: [
      { hip: [151, 105], t: -112, hand: [181, 80], hand2: [181, 80], ank: [180, F], eb: -1 },
      { hip: [166, 100], t: -98, hand: [168, 62], hand2: [168, 62], ank: [180, F], eb: -1 },
    ], ms: 1100, hold: [200, 600], props: [{ type: 'wall', x: 188 }, { type: 'band', from: 'hand', to: [188, 82] }],
  },
  plank: {
    frames: [
      { hip: [110, 152], t: -6, h: -4, hand: [184, 175], hand2: [184, 175], ank: [40, 166], ft: 80 },
      { hip: [110, 151], t: -6, h: -4, hand: [184, 175], hand2: [184, 175], ank: [40, 166], ft: 80 },
    ], ms: 2500,
  },
  shoulder_taps: {
    frames: [
      { ...PLANK_HI },
      { ...PLANK_HI, hand: [164, 130] },
      { ...PLANK_HI },
      { ...PLANK_HI, hand2: [164, 130] },
    ], ms: 350, hold: [100, 150, 100, 150], loop: 'cycle',
  },
  mountain_climber: {
    frames: [
      { ...PLANK_HI },
      { ...PLANK_HI, ank: [110, 160], ft: 60 },
      { ...PLANK_HI },
      { ...PLANK_HI, ank2: [110, 160], ft2: 60 },
    ], ms: 230, hold: [0, 40, 0, 40], loop: 'cycle',
  },
  jumping_jack: {
    frames: [
      { hip: [120, 99], t: -90, sw: 11, hw: 6, face: 0, kb2: 1, hand: [134, 102], hand2: [106, 102], ank: [124, F], ank2: [116, F], ft: 20, ft2: 160 },
      { hip: [120, 95], t: -90, sw: 11, hw: 6, face: 0, kb2: 1, eb2: -1, hand: [170, 12], hand2: [70, 12], ank: [150, 175], ank2: [90, 175], ft: 20, ft2: 160 },
    ], ms: 330, hold: [60, 60],
  },
  high_knees: {
    frames: [
      { hip: [120, 97], t: -92, hand: [140, 80], hand2: [104, 112], ank: [140, 136], ank2: [120, F], ft: 60 },
      { hip: [120, 97], t: -92, hand: [104, 112], hand2: [140, 80], ank: [120, F], ank2: [140, 136], ft2: 60 },
    ], ms: 260, hold: [40, 40],
  },
  burpee_lite: {
    frames: [
      { hip: [118, 99], t: -90, ank: [122, F] },
      { hip: [100, 140], t: -40, h: -30, hand: [150, 176], hand2: [150, 176], ank: [122, F] },
      { hip: [123, 141], t: -20, hand: [170, 176], hand2: [170, 176], ank: [50, 166], ank2: [50, 166], ft: 80, ft2: 80 },
    ], ms: 450, hold: [200, 80, 200],
  },
  bear_hold: {
    frames: [
      { ...QUAD },
      { ...QUAD, hip: [94, 126], ank: [58, 168], ank2: [58, 168], ft: 140, ft2: 140 },
    ], ms: 1100, hold: [300, 1500],
  },
  inchworm: {
    frames: [
      { hip: [80, 99], t: -90, ank: [80, F] },
      { hip: [78, 100], t: 72, h: 80, hand: [100, 176], hand2: [100, 176], ank: [80, F] },
      { hip: [154, 140], t: -19, hand: [200, 176], hand2: [200, 176], ank: [80, 166], ft: 80 },
    ], ms: 1100, hold: [300, 200, 500],
  },
  prone_ytw: {
    frames: [
      { hip: [100, 171], t: 0, h: 4, hand: [112, 168], hand2: [112, 168], ank: [24, 174], ft: 100 },
      { hip: [100, 171], t: 0, h: 4, hand: [196, 158], hand2: [196, 158], ank: [24, 174], ft: 100 },
    ], ms: 1300, hold: [300, 900],
  },
  reverse_crunch: {
    frames: [
      { hip: [140, 168], t: 180, hand: [128, 176], hand2: [128, 176], ank: [178, 128], ank2: [176, 128], ft: -60, ft2: -60, eb: -1 },
      { hip: [136, 160], t: 186, hand: [128, 176], hand2: [128, 176], ank: [148, 112], ank2: [146, 112], ft: -100, ft2: -100, eb: -1 },
    ], ms: 1000, hold: [250, 500],
  },
  sl_glute_bridge: {
    frames: [
      { hip: [110, 170], t: 180, h: 182, hand: [104, 176], hand2: [104, 176], ank: [152, F], ank2: [186, 136], ft2: -30, eb: -1 },
      { hip: [114, 136], t: 147, h: 178, hand: [100, 176], hand2: [100, 176], ank: [152, F], ank2: [190, 104], ft2: -30, eb: -1 },
    ], ms: 1000, hold: [200, 800],
  },
  step_up: {
    frames: [
      { hip: [114, 100], t: -86, ank: [150, 147], ank2: [110, F] },
      { hip: [148, 82], t: -90, ank: [150, 147], ank2: [140, 132], ft2: 40 },
    ], ms: 1100, hold: [300, 400], props: [{ type: 'bench', x: 128, y: 151, w: 64 }],
  },
  deep_squat_hold: {
    frames: [
      { hip: [104, 150], t: -70, h: -72, hand: [136, 112], hand2: [136, 112], ank: [122, F] },
      { hip: [108, 150], t: -76, h: -78, hand: [140, 108], hand2: [140, 108], ank: [122, F] },
    ], ms: 1800, hold: [500, 500],
  },
  frog_rockback: {
    frames: [
      { ...QUAD },
      { ...QUAD, hip: [68, 150], t: -12, h: 10 },
    ], ms: 1700, hold: [300, 900],
  },
  pigeon: {
    frames: [
      { hip: [100, 160], t: -86, hand: [118, 162], hand2: [118, 162], ank: [142, 176], ank2: [24, 172], ft2: 180 },
      { hip: [104, 162], t: -22, h: -14, hand: [194, 176], hand2: [194, 176], ank: [142, 176], ank2: [26, 172], ft2: 180 },
    ], ms: 2400, hold: [600, 2000],
  },
  couch_stretch: {
    frames: [
      { hip: [92, 134], t: -70, h: -72, hand: [140, 140], hand2: [140, 140], ank: [150, F], ank2: [86, 136], ft2: 180 },
      { hip: [96, 136], t: -96, hand: [100, 128], hand2: [100, 128], ank: [150, F], ank2: [86, 136], ft2: 180 },
    ], ms: 2200, hold: [600, 2000], props: [{ type: 'bench', x: 48, y: 140, w: 38 }],
  },
  standing_hip_cars: {
    frames: [
      { hip: [120, 99], t: -90, hand: [170, 70], th: 92, sh: 90, ank2: [120, F] },
      { hip: [120, 99], t: -90, hand: [170, 70], th: -5, sh: 85, ank2: [120, F] },
      { hip: [120, 99], t: -88, hand: [170, 70], th: 60, sh: 100, ank2: [120, F] },
      { hip: [120, 99], t: -84, hand: [170, 70], th: 135, sh: 50, ank2: [120, F] },
    ], ms: 1100, hold: [300, 0, 0, 0], loop: 'cycle', props: [{ type: 'wall', x: 176 }],
  },
  hip_airplane: {
    frames: [
      { hip: [120, 106], t: -8, hand: [124, 104], hand2: [124, 104], ank: [131, F], ank2: [45, 118], ft2: 95 },
      { hip: [120, 104], t: -28, h: -32, hand: [124, 104], hand2: [150, 40], ank: [131, F], ank2: [56, 96], ft2: 60 },
    ], ms: 1800, hold: [400, 1000],
  },
  lift_offs: {
    frames: [
      { ...SIT9090, th: 8, sh: 170, th2: 172, sh2: 10, ft: 120, ft2: 60 },
      { ...SIT9090, th: 8, sh: 170, th2: 198, sh2: 45, ft: 120, ft2: 60 },
    ], ms: 900, hold: [400, 1500],
  },
  butterfly: {
    frames: [
      { hip: [120, 158], t: -90, sw: 11, hw: 8, face: 0, kb2: 1, as: 0.7, hand: [124, 172], hand2: [116, 172], th: 15, sh: 165, th2: 165, sh2: 15, ft: 90, ft2: 90 },
      { hip: [120, 158], t: -84, sw: 11, hw: 8, face: 0, kb2: 1, as: 0.6, hand: [124, 172], hand2: [116, 172], th: 24, sh: 160, th2: 156, sh2: 20, ft: 90, ft2: 90 },
    ], ms: 2200, hold: [500, 1500],
  },
  happy_baby: {
    frames: [
      { hip: [150, 170], t: 180, hand: [120, 126], hand2: [118, 126], th: -140, sh: -90, th2: -140, sh2: -90, ft: -10, ft2: -10 },
      { hip: [152, 168], t: 182, hand: [122, 122], hand2: [120, 122], th: -146, sh: -95, th2: -146, sh2: -95, ft: -10, ft2: -10 },
    ], ms: 1800, hold: [400, 400],
  },
  figure4: {
    frames: [
      { hip: [140, 170], t: 180, hand: [128, 140], hand2: [128, 140], ank: [124, 128], ft: 10, th2: -112, sh2: -8, ft2: -80, eb: -1 },
      { hip: [140, 170], t: 180, hand: [122, 136], hand2: [122, 136], ank: [118, 124], ft: 10, th2: -124, sh2: -14, ft2: -80, eb: -1 },
    ], ms: 2200, hold: [500, 1800],
  },
  quad_stretch: {
    frames: [
      { hip: [120, 99], t: -90, hand: [170, 70], hand2: [112, 106], th: 96, sh: -90, ft: -80, ank2: [122, F] },
      { hip: [121, 100], t: -91, hand: [170, 70], hand2: [110, 104], th: 102, sh: -96, ft: -80, ank2: [122, F] },
    ], ms: 2500, hold: [500, 1500], props: [{ type: 'wall', x: 176 }],
  },
  calf_stretch: {
    frames: [
      { hip: [122, 105], t: -70, hand: [184, 70], hand2: [184, 72], ank: [160, F], ank2: [90, F] },
      { hip: [126, 108], t: -64, hand: [184, 70], hand2: [184, 72], ank: [160, F], ank2: [90, F] },
    ], ms: 2200, hold: [500, 1500], props: [{ type: 'wall', x: 190 }],
  },
  doorway_pec: {
    frames: [
      { hip: [112, 99], t: -90, hand: [138, 22], hand2: [112, 101], ank: [118, F], ank2: [104, F] },
      { hip: [118, 101], t: -82, hand: [138, 22], hand2: [118, 103], ank: [118, F], ank2: [104, F] },
    ], ms: 2200, hold: [500, 1800], props: [{ type: 'wall', x: 140 }],
  },
  thread_needle: {
    frames: [
      { ...QUAD },
      { ...QUAD, t: 8, h: 30, hand: [98, 172] },
      { ...QUAD, t: -8, h: -20, hand: [134, 72] },
    ], ms: 1500, hold: [300, 900, 900],
  },
  sphinx: {
    frames: [
      { hip: [96, 172], t: -12, h: -8, hand: [170, 176], hand2: [170, 176], ank: [20, 174], ft: 100 },
      { hip: [96, 172], t: -18, h: -12, hand: [168, 176], hand2: [168, 176], ank: [20, 174], ft: 100 },
    ], ms: 2500, hold: [500, 1500],
  },
  seated_fold: {
    frames: [
      { hip: [80, 168], t: -90, hand: [110, 164], hand2: [110, 164], ank: [158, 172], ft: -80 },
      { hip: [80, 168], t: -26, h: -18, hand: [146, 168], hand2: [146, 168], ank: [158, 172], ft: -80 },
    ], ms: 2500, hold: [500, 1800],
  },
  lying_twist: {
    frames: [
      { hip: [150, 95], t: 180, face: 0, hand: [104, 46], hand2: [104, 144], ank: [196, 98], ank2: [196, 94], ft: 0, ft2: 0 },
      { hip: [150, 95], t: 180, face: 0, hand: [104, 46], hand2: [104, 144], ank: [186, 140], ank2: [190, 146], ft: 30, ft2: 30 },
    ], ms: 2400, hold: [500, 1800], noFloor: true,
  },
  diamond_pushup: {
    frames: [
      { hip: [123, 141], t: -20, hand: [168, 176], hand2: [168, 176], ank: [50, 166], ft: 80 },
      { hip: [128, 160], t: -5, hand: [168, 176], hand2: [168, 176], ank: [50, 166], ft: 80 },
    ], ms: 1400, hold: [250, 150],
  },
  band_face_pull: {
    frames: [
      { hip: [120, 99], t: -90, hand: [176, 66], hand2: [176, 66], ank: [130, F], ank2: [110, F], ft: 20, ft2: 160 },
      { hip: [120, 99], t: -90, hand: [146, 58], hand2: [146, 58], ank: [130, F], ank2: [110, F], ft: 20, ft2: 160 },
    ], ms: 1200, hold: [200, 700], props: [{ type: 'band', from: 'hand', to: [210, 62] }],
  },
  back_ext_floor: {
    frames: [
      { hip: [100, 171], t: 0, h: 2, hand: [112, 170], hand2: [112, 170], ank: [24, 174], ft: 100 },
      { hip: [100, 171], t: -14, h: -12, hand: [114, 160], hand2: [114, 160], ank: [24, 174], ft: 100 },
    ], ms: 1500, hold: [300, 900],
  },
  elbow_press: {
    frames: [
      { hip: [110, 170], t: 180, h: 182, hand: [150, 150], hand2: [150, 150], ank: [60, F] },
      { hip: [110, 170], t: 178, h: 182, hand: [148, 146], hand2: [148, 146], ank: [60, F] },
    ], ms: 2000, hold: [500, 1500],
  },
  loaded_bridge: {
    frames: [
      { hip: [110, 170], t: 180, h: 182, hand: [104, 168], hand2: [104, 168], ank: [152, F], eb: -1 },
      { hip: [114, 136], t: 147, h: 178, hand: [110, 134], hand2: [110, 134], ank: [152, F], eb: -1 },
    ], ms: 1200, hold: [200, 900], props: [{ type: 'db', at: 'hip' }],
  },
};

export const EXERCISES2: Exercise[] = [
  // ---- Full Body A/B + Gornji BW ekspres ----
  {
    id: 'diamond_pushup', name: 'Dijamantni sklekovi', cat: 'snaga', joints: ['rame', 'prsni dio', 'trup'], load: 'bw', mode: 'reps',
    goal: 'Tricepsi i unutarnja prsa bez utega — uski potisak koji ne opterećuje vrat.',
    steps: ['Šake ispod prsne kosti, palci i kažiprsti tvore „dijamant“.', 'Tijelo ravna daska, stisni gluteus.', 'Spusti prsa prema šakama, laktovi uz tijelo.', 'Gurni pod do kraja.'],
    cues: ['Laktovi idu unatrag, ne u stranu', 'Rebra dolje', 'Pogled u pod'],
    mistakes: ['Glava visi prema podu', 'Laktovi bježe van'],
    neck: N,
    variants: ['Uski sklek na klupi (lakše)', 'Dijamantni s koljena', 'Dijamantni s poda', 'Dijamantni + pauza 2 s dolje', 'Dijamantni, stopala na klupi (teže)'],
    alt: ['db_bench_1arm', 'pushup'], anim: A.diamond_pushup, tempo: '3-1-1',
  },
  {
    id: 'band_face_pull', name: 'Face pull trakom (stražnje rame)', cat: 'snaga', joints: ['lopatice', 'rame'], load: 'band', mode: 'reps',
    goal: 'Stražnje rame i rotatori — balans za sve sklekove, rasterećuje vrat.',
    steps: ['Traka zakačena u visini prsa (kvaka, stup).', 'Uhvati krajeve, ruke ispružene, ramena dolje.', 'Povuci prema bradi/prsnoj kosti, laktovi visoko i van.', 'Zadrži 1 s, polako vrati.'],
    cues: ['Ramena daleko od ušiju', 'Vuci lopaticama, ne vratom', 'Brada lagano uvučena'],
    mistakes: ['Slijeganje ramenima (trapez)', 'Zabacivanje glave unatrag'],
    neck: 'Bez tenzije na vratu: ako osjetiš trapez, spusti hvatište trake i smanji amplitudu. Alternativa: zadnje rame bučicom u pretklonu s prsima na klupi.',
    variants: ['Razvlačenje trake (lakše)', 'Face pull, normalni hvat', 'Face pull + pauza 2 s', 'Face pull, kraći hvat (teže)', 'Zadnje rame bučicom, prsa na klupi'],
    alt: ['band_pullapart', 'prone_ytw'], anim: A.band_face_pull, tempo: '3-1-1',
  },
  {
    id: 'back_ext_floor', name: 'Leđnjaci na podu', cat: 'snaga', joints: ['trup', 'lopatice', 'kuk'], load: 'bw', mode: 'reps',
    goal: 'Mišići uz kralježnicu i gornja leđa — bez opreme, bez aksijalnog opterećenja.',
    steps: ['Lezi na trbuh, ruke uz tijelo (dlanovi prema podu).', 'Stisni gluteus, lopatice prema džepovima.', 'Podigni prsa 5–10 cm od poda.', 'Zadrži, polako spusti.'],
    cues: ['Pogled u pod, brada uvučena', 'Mali raspon, puna kontrola', 'Gluteus stisnut'],
    mistakes: ['Zabacivanje glave da gledaš naprijed', 'Trzaj gore'],
    neck: 'Glava ostaje u produžetku — vrat NE izvijaš. Diže se prsni dio, ne brada.',
    variants: ['Ruke uz tijelo', 'Ruke u „W“', 'Ruke u „Y“ (teže)', 'Ruke u „Y“ + pauza 3 s gore'],
    alt: ['prone_ytw', 'bird_dog'], anim: A.back_ext_floor, tempo: '3-2-1',
  },
  {
    id: 'elbow_press', name: 'Izometrijsko guranje laktova u pod', cat: 'snaga', joints: ['lopatice', 'prsni dio'], load: 'none', mode: 'reps',
    goal: 'Aktivacija gornjih leđa i ekstenzora prsnog dijela — bez ikakvog opterećenja vrata.',
    steps: ['Lezi na leđa, koljena savijena, ruke u „W“ (laktovi uz tijelo, na podu).', 'Glava mirno na podu (po potrebi tanki ručnik).', 'Gurni laktove u pod 5 s — prsa se blago podignu.', 'Opusti 3 s i ponovi.'],
    cues: ['Ramena dolje', 'Rebra ostaju dolje', 'Diši kroz guranje'],
    mistakes: ['Guranje glavom u pod', 'Izvijanje u križima'],
    neck: 'Glava se NE gura u pod — samo laktovi. Idealno kad vrat „javlja“.',
    variants: ['6 × 5 s', '8 × 5 s', '6 × 8 s', '6 × 10 s'],
    alt: ['prone_ytw'], anim: A.elbow_press,
  },
  {
    id: 'loaded_bridge', name: 'Most s bučicom (glute bridge)', cat: 'snaga', joints: ['kuk', 'stražnja loža', 'trup'], load: 'db', mode: 'reps',
    goal: 'Gluteus i stražnja loža s teretom na kukovima — nula opterećenja kralježnice.',
    steps: ['Lezi, stopala blizu stražnjice, bučica na kukovima (ručnik ispod).', 'Izdahni, rebra dolje.', 'Gurni kroz pete i podigni kukove.', 'Stisni gluteus gore, polako spusti.'],
    cues: ['Rebra dolje', 'Gurni kroz pete', 'Koljena prate prste'],
    mistakes: ['Izvijanje u križima umjesto kukova', 'Guranje glave u pod'],
    neck: 'Glava opuštena na podu — ne guraj je u pod.',
    variants: ['Most bez tereta', 'Most s bučicom', 'Most s bučicom + pauza 2 s gore', 'Hip thrust s leđima na klupi', 'Jednonožni most s bučicom (teže)'],
    alt: ['glute_bridge', 'hip_thrust'], anim: A.loaded_bridge, tempo: '2-2-1',
  },
  // ---- tjelesna težina: snaga ----
  {
    id: 'air_squat', name: 'Čučanj (tjelesna težina)', cat: 'snaga', joints: ['kuk', 'koljeno', 'gležanj'], load: 'bw', mode: 'reps',
    goal: 'Temelj svega: puno kvalitetnih ponavljanja gradi izdržljivost nogu i mobilnost kukova.',
    steps: ['Stopala u širini ramena, prsti blago van.', 'Ruke ispred radi ravnoteže.', 'Sjedni između peta što dublje uz ravna leđa.', 'Gurni pod i ustani.'],
    cues: ['Pete na podu', 'Koljena prate prste', 'Brzo gore, kontrolirano dolje'],
    mistakes: ['Koljena upadaju', 'Pete se dižu', 'Zaobljena leđa na dnu'],
    neck: N,
    variants: ['15 pon.', '20–25 pon.', 'Tempo 3-1-1', 'Pauza 2 s dolje', '1½ čučanj', 'Čučanj sa skokom'],
    alt: ['wall_sit', 'goblet_squat'], anim: A.air_squat,
  },
  {
    id: 'squat_jump', name: 'Čučanj sa skokom', cat: 'aktivacija', joints: ['kuk', 'koljeno', 'gležanj'], load: 'bw', mode: 'reps',
    goal: 'Eksplozivnost i puls gore — golmanski odraz.',
    steps: ['Polučučanj, ruke iza.', 'Eksplozivno skoči, zamah rukama naprijed.', 'Doskoči mekano na prste pa pete, odmah u polučučanj.'],
    cues: ['Tiho doskakanje', 'Koljena iznad stopala'],
    mistakes: ['Tvrdo doskakanje na ravne noge'],
    neck: 'Glava mirna, bez trzanja.', variants: ['Mali skok', 'Puni skok', 'Pauza 2 s u doskoku'],
    alt: ['air_squat'], anim: A.squat_jump,
  },
  {
    id: 'wall_sit', name: 'Zidni čučanj', cat: 'snaga', joints: ['koljeno', 'kuk'], load: 'bw', mode: 'time',
    goal: 'Izometrija za kvadricepse — brutalno učinkovito, bez opterećenja kralježnice.',
    steps: ['Leđa uza zid, spusti se dok bedra nisu paralelna s podom.', 'Koljena iznad gležnjeva.', 'Drži i diši.'],
    cues: ['Križa uz zid', 'Ramena opuštena'], mistakes: ['Ruke guraju bedra'],
    neck: 'Glavu ne naslanjaj jako na zid.', variants: ['30 s', '45 s', '60 s', 'Na jednoj nozi 20 s'], anim: A.wall_sit,
  },
  {
    id: 'bench_dip', name: 'Propadanja na klupi', cat: 'snaga', joints: ['rame', 'lopatice'], load: 'bw', mode: 'reps',
    goal: 'Tricepsi i prsa s vlastitom težinom.',
    steps: ['Dlanovi na rub klupe iza sebe, prsti naprijed.', 'Stopala ispred, koljena savijena (lakše) ili ispružena (teže).', 'Spusti se dok laktovi nisu ~90°.', 'Gurni gore.'],
    cues: ['Ramena dolje, daleko od ušiju', 'Laktovi idu unatrag, ne u stranu'],
    mistakes: ['Prenisko (bol u prednjem ramenu)', 'Slijeganje ramenima'],
    neck: 'Ramena dolje — ako vrat ili rame reagira, zamijeni sklekovima s uskim hvatom.',
    variants: ['Koljena savijena', 'Noge ispružene', 'Tempo 3-1-1'], alt: ['pushup'], anim: A.bench_dip,
  },
  {
    id: 'towel_row', name: 'Veslanje ručnikom na vratima', cat: 'snaga', joints: ['lopatice', 'rame'], load: 'bw', mode: 'reps',
    goal: 'Vuča bez opreme — leđa i lopatice, protuteža sklekovima.',
    steps: ['Ručnik preko kvake (vrata ZATVORI i zaključaj!) ili oko stupa.', 'Uhvati krajeve, stopala blizu vrata, nagni se unatrag ravnog tijela.', 'Povuci prsa prema šakama, lopatice skupi.', 'Polako se spusti.'],
    cues: ['Tijelo ravno kao daska', 'Laktovi uz tijelo', 'Pauza 1 s'],
    mistakes: ['Kukovi propadaju', 'Vrata se otvaraju prema tebi — opasno'],
    neck: 'Ramena dolje; pogled naprijed, ne gore.',
    variants: ['Uspravnije (lakše)', 'Više nagnut', 'Pauza 2 s', 'Jednom rukom'], alt: ['band_row', 'db_row'], anim: A.towel_row,
  },
  {
    id: 'plank', name: 'Plank na podlakticama', cat: 'core', joints: ['trup', 'rame'], load: 'bw', mode: 'time',
    goal: 'Stabilnost trupa — tijelo kao jedna daska.',
    steps: ['Laktovi ispod ramena, stopala zajedno.', 'Stisni gluteus i trbuh, rebra dolje.', 'Drži i diši.'],
    cues: ['Lagani posteriorni nagib zdjelice', 'Gurni pod laktovima'], mistakes: ['Kukovi vise ili strše'],
    neck: 'Pogled u pod između šaka — vrat dug.', variants: ['30 s', '45 s', '60 s', 'S podizanjem noge'], alt: ['dead_bug'], anim: A.plank,
  },
  {
    id: 'shoulder_taps', name: 'Plank s dodirom ramena', cat: 'core', joints: ['trup', 'rame'], load: 'bw', mode: 'time',
    goal: 'Anti-rotacija trupa + stabilnost ramena.',
    steps: ['Visoki plank (kao sklek), stopala šire.', 'Naizmjenično dodirni suprotno rame.', 'Kukovi se ne njišu.'],
    cues: ['Polako', 'Stopala šire = lakše'], mistakes: ['Njihanje kukova'],
    neck: N, variants: ['Stopala široko', 'Stopala uže', 'Pauza 1 s'], anim: A.shoulder_taps,
  },
  {
    id: 'mountain_climber', name: 'Penjač (mountain climbers)', cat: 'aktivacija', joints: ['kuk', 'trup', 'rame'], load: 'bw', mode: 'time',
    goal: 'Kondicija — puls gore, trup radi.',
    steps: ['Visoki plank.', 'Brzo naizmjence privlači koljena prsima.'],
    cues: ['Ramena iznad šaka', 'Kukovi nisko'], mistakes: ['Kukovi visoko u zraku'],
    neck: 'Pogled u pod — glava ne pada.', variants: ['Sporo (kontrola)', 'Brzo 20 s', 'Brzo 30 s'], anim: A.mountain_climber,
  },
  {
    id: 'jumping_jack', name: 'Skokovi raskorak-sunožno', cat: 'aktivacija', joints: ['gležanj', 'rame', 'kuk'], load: 'bw', mode: 'time',
    goal: 'Brzo zagrijavanje i puls.',
    steps: ['Skok u raskorak uz podizanje ruku.', 'Skok natrag sunožno, ruke dolje.'],
    cues: ['Lagano na prstima'], mistakes: [],
    neck: 'Ruke samo do visine gdje je vrat opušten.', variants: ['Bez skoka (korak u stranu)', 'Normalno', 'Brzo'], anim: A.jumping_jack,
  },
  {
    id: 'high_knees', name: 'Visoka koljena', cat: 'aktivacija', joints: ['kuk', 'gležanj'], load: 'bw', mode: 'time',
    goal: 'Kondicija i fleksori kuka.',
    steps: ['Trči na mjestu dižući koljena do visine kuka.', 'Ruke rade suprotno.'], cues: ['Na prstima', 'Uspravno'], mistakes: ['Naginjanje unatrag'],
    neck: N, variants: ['Marširanje', 'Trčanje', 'Sprint 15 s'], anim: A.high_knees,
  },
  {
    id: 'burpee_lite', name: 'Burpee bez skoka', cat: 'aktivacija', joints: ['kuk', 'rame', 'trup'], load: 'bw', mode: 'time',
    goal: 'Cijelo tijelo i kondicija — „zadišeš se" brzo, bez udaraca na vrat.',
    steps: ['Čučni, dlanovi na pod.', 'Iskorači (ili iskoči) nogama u plank.', 'Vrati noge do šaka, ustani.'],
    cues: ['Trup čvrst u planku', 'Ritam bez žurbe'], mistakes: ['Propadanje u križima'],
    neck: 'Bez skleka i bez skoka = sigurnije za vrat.', variants: ['Korakom', 'Iskokom', '+ sklek'], anim: A.burpee_lite,
  },
  {
    id: 'bear_hold', name: 'Medvjeđi položaj', cat: 'core', joints: ['trup', 'rame', 'kuk'], load: 'bw', mode: 'time',
    goal: 'Trup, ramena i koordinacija — koljena 2 cm od poda.',
    steps: ['Četveronoške, nožni prsti podvučeni.', 'Podigni koljena 2–3 cm i drži.'], cues: ['Leđa ravna (čaša na križima)'], mistakes: ['Kukovi visoko'],
    neck: 'Pogled u pod.', variants: ['20 s', '40 s', 'Puzanje naprijed-natrag'], anim: A.bear_hold,
  },
  {
    id: 'inchworm', name: 'Gusjenica (inchworm)', cat: 'aktivacija', joints: ['stražnja loža', 'rame', 'trup'], load: 'bw', mode: 'reps',
    goal: 'Stražnja loža + ramena + trup u jednom pokretu.',
    steps: ['Pregni se i dlanove stavi na pod.', 'Hodaj rukama do planka.', 'Vrati se rukama do stopala, ustani.'],
    cues: ['Koljena što ravnija', 'Polako'], mistakes: ['Propadanje u planku'],
    neck: 'Glava visi opušteno u pretklonu, u planku neutralna.', variants: ['Bez skleka', '+ sklek u planku'], anim: A.inchworm,
  },
  {
    id: 'prone_ytw', name: 'Ležeći Y/T/W podizanja', cat: 'snaga', joints: ['lopatice', 'rame', 'prsni dio'], load: 'bw', mode: 'reps',
    goal: 'Donji trapez i stražnja ramena — najbolje za držanje i rasterećenje vrata.',
    steps: ['Lezi na trbuh, čelo na ručniku.', 'Ruke u Y (ili T, W), palčevi gore.', 'Podigni ruke par cm vodeći lopaticama dolje-natrag.', 'Zadrži 2 s, spusti.'],
    cues: ['Čelo ostaje dolje', 'Ramena daleko od ušiju'], mistakes: ['Podizanje glave', 'Izvijanje križa'],
    neck: 'Glava NE ide gore — čelo/nos gleda u pod cijelo vrijeme.',
    variants: ['W', 'T', 'Y', 'Y s pauzom 3 s'], alt: ['band_pullapart'], anim: A.prone_ytw,
  },
  {
    id: 'reverse_crunch', name: 'Obrnuti trbušnjaci', cat: 'core', joints: ['trup', 'kuk'], load: 'bw', mode: 'reps',
    goal: 'Donji trbuh bez povlačenja vrata.',
    steps: ['Lezi, koljena i kukovi 90°.', 'Izdahni i podigni zdjelicu prema rebrima (koljena prema prsima).', 'Polako spusti.'],
    cues: ['Pokret iz zdjelice, ne zamah'], mistakes: ['Zamah nogama'],
    neck: 'Glava ostaje na podu — vrat potpuno opušten.', variants: ['Malo', 'Puni opseg', 'Pauza 2 s'], alt: ['dead_bug'], anim: A.reverse_crunch,
  },
  {
    id: 'sl_glute_bridge', name: 'Jednonožni most', cat: 'snaga', joints: ['kuk', 'stražnja loža'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Gluteus jedne noge — jača od običnog mosta, bez opreme.',
    steps: ['Lezi, jedna noga savijena, druga ispružena.', 'Gurni kroz petu i podigni kukove.', 'Zadrži 1 s, spusti.'],
    cues: ['Kukovi ravni (ne rotiraj)', 'Rebra dolje'], mistakes: ['Izvijanje križa'],
    neck: 'Glava opuštena na podu.', variants: ['Obje noge', 'Jedna noga', 'Pauza 3 s', 'Stopalo na klupi'], alt: ['hip_thrust'], anim: A.sl_glute_bridge,
  },
  {
    id: 'step_up', name: 'Iskorak na klupu', cat: 'snaga', joints: ['kuk', 'koljeno'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Jednonožna snaga, prijenosna na sport.',
    steps: ['Stopalo cijelo na stabilnu klupu.', 'Gurni kroz petu gornje noge i ustani.', 'Polako se spusti (3 s).'],
    cues: ['Ne odguravaj se donjom nogom', 'Koljeno iznad stopala'], mistakes: ['Klupa se miče — osiguraj je!'],
    neck: N, variants: ['Niža stepenica', 'Klupa', '+ bučica'], alt: ['reverse_lunge'], anim: A.step_up,
  },
  // ---- kukovi unlock ----
  {
    id: 'deep_squat_hold', name: 'Duboki čučanj — zadržavanje', cat: 'mobilnost', joints: ['kuk', 'gležanj', 'koljeno'], load: 'none', mode: 'time',
    goal: 'Vraća prirodni duboki čučanj: kukovi, gležnjevi, križa.',
    steps: ['Spusti se u najdublji čučanj (drži se za nešto ako treba).', 'Laktovima lagano guraj koljena van.', 'Njiši se lijevo-desno, naprijed-natrag.'],
    cues: ['Pete na podu (ili podloži)', 'Diši duboko'], mistakes: [],
    neck: N, anim: A.deep_squat_hold,
  },
  {
    id: 'frog_rockback', name: 'Žaba — ljuljanje unatrag', cat: 'mobilnost', joints: ['kuk', 'aduktori'], load: 'none', mode: 'reps',
    goal: 'Otvara aduktore i unutarnji kuk — ključno za golmanske raskorake.',
    steps: ['Četveronoške, koljena široko, stopala u liniji s koljenima.', 'Ljuljaj kukove unatrag prema petama.', 'Na kraju 2 s izdah, pa naprijed.'],
    cues: ['Leđa ravna', 'Idi samo do ugodnog istezanja'], mistakes: ['Zaobljena leđa'],
    neck: 'Pogled u pod.', anim: A.frog_rockback,
  },
  {
    id: 'pigeon', name: 'Golub (gluteus i vanjska rotacija)', cat: 'istezanje', joints: ['kuk'], load: 'none', mode: 'time', perSide: true,
    goal: 'Duboko otvaranje stražnjeg kuka i gluteusa.',
    steps: ['Prednja noga savijena ispred tebe, stražnja ispružena iza.', 'Kukovi ravno prema naprijed.', 'Polako se spusti na podlaktice i diši.'],
    cues: ['Bez boli u koljenu (podloži jastuk pod kuk)', 'Dugi izdasi'], mistakes: ['Kukovi se krive u stranu'],
    neck: 'Čelo na podlakticama ili jastuku.', anim: A.pigeon,
  },
  {
    id: 'pails_pigeon', name: 'Golub PAILs/RAILs', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'pails', perSide: true,
    goal: 'Trajni dobitak vanjske rotacije kuka — „otključavanje".',
    steps: ['Golub položaj (PASIVNO).', 'PAILs: utisni prednju potkoljenicu u pod.', 'RAILs: pokušaj podići prednje koljeno od poda.', 'Opusti i spusti se dublje.'],
    cues: ['Samo zagrijan', 'Postupna sila'], mistakes: ['Bol u koljenu — prekini'],
    neck: N, anim: A.pigeon,
  },
  {
    id: 'couch_stretch', name: 'Couch stretch (prednji kuk i bedro)', cat: 'istezanje', joints: ['kuk', 'koljeno'], load: 'none', mode: 'time', perSide: true,
    goal: 'Najjače istezanje fleksora kuka i kvadricepsa — za duga stajanja i sjedenja.',
    steps: ['Stražnje koljeno na jastuku uz klupu/zid, potkoljenica gore uz klupu.', 'Prednja noga naprijed, stopalo na podu.', 'Stisni gluteus stražnje noge i polako se uspravi.'],
    cues: ['Rebra dolje — ne izvijaj križa', 'Uspravi se tek kad možeš'], mistakes: ['Izvijanje u križima'],
    neck: N, anim: A.couch_stretch,
  },
  {
    id: 'standing_hip_cars', name: 'CARs kuka (stojeći)', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Puni krug kuka uz ravnotežu — idealno i na poslu.',
    steps: ['Ruka na zid, stani na jednu nogu.', 'Koljeno gore naprijed, otvori u stranu, rotiraj iza i spusti.', 'Pa obrnuto.'],
    cues: ['Zdjelica i trup mirni', '10 s po krugu'], mistakes: ['Naginjanje trupa'],
    neck: N, anim: A.standing_hip_cars,
  },
  {
    id: 'hip_airplane', name: 'Avion kuka', cat: 'mobilnost', joints: ['kuk', 'trup'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Kontrola rotacije kuka na jednoj nozi — stabilnost za doskoke.',
    steps: ['Pregib u kuku na jednoj nozi (kao jednonožno RDL), ruke na kukovima.', 'Polako otvori zdjelicu prema van, pa zatvori prema unutra.'],
    cues: ['Rotacija iz stajnog kuka', 'Polako, uz oslonac ako treba'], mistakes: ['Gubitak ravnoteže — prst na zid'],
    neck: 'Pogled u pod.', anim: A.hip_airplane,
  },
  {
    id: 'lift_offs', name: '90/90 podizanja stražnjeg koljena', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Aktivna unutarnja rotacija kuka — najčešće „zaključan" smjer.',
    steps: ['Sjedni u 90/90, trup uspravan (ruke iza za oslonac).', 'Podigni stražnje stopalo/koljeno od poda bez naginjanja.', 'Zadrži 2 s, spusti.'],
    cues: ['Mali pokret je OK', 'Trup ne pada unatrag'], mistakes: ['Naginjanje trupa'],
    neck: N, anim: A.lift_offs,
  },
  {
    id: 'butterfly', name: 'Leptir (aduktori)', cat: 'istezanje', joints: ['aduktori', 'kuk'], load: 'none', mode: 'time',
    goal: 'Istezanje aduktora.',
    steps: ['Sjedni, tabani zajedno, koljena van.', 'Uspravi kralježnicu, lagano se nagni naprijed iz kukova.'],
    cues: ['Leđa ravna', 'Ne guraj koljena rukama'], mistakes: ['Zaobljena leđa'],
    neck: N, anim: A.butterfly,
  },
  {
    id: 'happy_baby', name: 'Sretna beba', cat: 'istezanje', joints: ['kuk', 'aduktori', 'trup'], load: 'none', mode: 'time',
    goal: 'Opušta kukove i križa nakon dana.',
    steps: ['Lezi, privuci koljena široko prema pazuhu.', 'Uhvati potkoljenice ili stopala.', 'Lagano se njiši.'],
    cues: ['Križa na podu'], mistakes: [],
    neck: 'Glava na podu.', anim: A.happy_baby,
  },
  {
    id: 'figure4', name: 'Figura 4 (gluteus)', cat: 'istezanje', joints: ['kuk'], load: 'none', mode: 'time', perSide: true,
    goal: 'Istezanje gluteusa i piriformisa ležeći — nježno za leđa.',
    steps: ['Lezi, gležanj jedne noge na koljeno druge.', 'Uhvati bedro donje noge i privuci prema sebi.'],
    cues: ['Glava i ramena opušteni na podu'], mistakes: ['Podizanje glave'],
    neck: 'Ako ne dosežeš bedro, koristi traku — ne podiži glavu.', anim: A.figure4,
  },
  // ---- istezanje ----
  {
    id: 'hamstring_strap', name: 'Istezanje stražnje lože (traka)', cat: 'istezanje', joints: ['stražnja loža'], load: 'band', mode: 'time', perSide: true,
    goal: 'Stražnja loža ležeći — kralježnica i vrat rasterećeni.',
    steps: ['Lezi, traka oko stopala.', 'Ispružena noga gore do ugodnog istezanja.', 'Druga noga ravno na podu.'],
    cues: ['Koljeno ravno', 'Dugi izdasi'], mistakes: ['Podizanje glave'],
    neck: 'Glava ostaje na podu.', anim: null as unknown as AnimSpec, // postavlja se u exercises.ts (dijeli animaciju)
  },
  {
    id: 'quad_stretch', name: 'Istezanje prednje lože (stojeći)', cat: 'istezanje', joints: ['koljeno', 'kuk'], load: 'none', mode: 'time', perSide: true,
    goal: 'Kvadriceps i prednji kuk.',
    steps: ['Ruka na zid, uhvati gležanj iza sebe.', 'Koljena zajedno, stisni gluteus.'],
    cues: ['Zdjelica „ispod sebe"'], mistakes: ['Izvijanje križa'],
    neck: N, anim: A.quad_stretch,
  },
  {
    id: 'calf_stretch', name: 'Istezanje lista uz zid', cat: 'istezanje', joints: ['gležanj', 'stopalo'], load: 'none', mode: 'time', perSide: true,
    goal: 'Listovi i Ahilova tetiva — nakon smjene na nogama.',
    steps: ['Dlanovi na zid, jedna noga iza ispružena.', 'Peta stražnje noge na podu, kukovi naprijed.', 'Za soleus: lagano savij stražnje koljeno.'],
    cues: ['Stopalo ravno naprijed'], mistakes: ['Peta se diže'],
    neck: N, anim: A.calf_stretch,
  },
  {
    id: 'doorway_pec', name: 'Istezanje prsa u vratima', cat: 'istezanje', joints: ['rame', 'prsni dio'], load: 'none', mode: 'time', perSide: true,
    goal: 'Otvara prsa i prednja ramena — protuotrov „pognutim ramenima" i napetom vratu.',
    steps: ['Podlaktica na dovratak, lakat u visini ramena.', 'Korak naprijed dok ne osjetiš prsa.'],
    cues: ['Rame dolje', 'Bez trnaca u ruci'], mistakes: ['Prejako — rame bježi naprijed'],
    neck: 'Ako osjetiš trnce u ruci, spusti lakat niže ili prekini.', anim: A.doorway_pec,
  },
  {
    id: 'thread_needle', name: 'Provuci iglu (rotacija prsnog dijela)', cat: 'istezanje', joints: ['prsni dio', 'rame'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Rotacija prsnog dijela kralježnice i istezanje stražnjeg ramena.',
    steps: ['Četveronoške.', 'Jednu ruku provuci ispod tijela, rame prema podu.', 'Vrati i otvori ruku prema stropu.'],
    cues: ['Kukovi iznad koljena', 'Prati ruku pogledom samo ugodno'], mistakes: [],
    neck: 'Glavu ne opterećuj na podu — pokret je iz prsa.', anim: A.thread_needle,
  },
  {
    id: 'sphinx', name: 'Sfinga (lagana ekstenzija)', cat: 'istezanje', joints: ['prsni dio', 'trup'], load: 'none', mode: 'time',
    goal: 'Nježna ekstenzija kralježnice nakon sjedenja/pregiba.',
    steps: ['Lezi na trbuh, laktovi ispod ramena.', 'Prsa naprijed-gore, ramena dolje.'],
    cues: ['Gluteus opušten', 'Disanje u trbuh'], mistakes: ['Zabacivanje glave'],
    neck: 'Pogled u pod ispred šaka — NE gledaj gore.', anim: A.sphinx,
  },
  {
    id: 'seated_fold', name: 'Pretklon u sjedu', cat: 'istezanje', joints: ['stražnja loža', 'trup'], load: 'none', mode: 'time',
    goal: 'Stražnja loža i leđa.',
    steps: ['Sjedni, noge ispružene.', 'Pregni se iz kukova prema stopalima.'],
    cues: ['Prvo kukovi, onda leđa'], mistakes: ['Trzanje'],
    neck: 'Glava visi opušteno — ne gledaj naprijed.', anim: A.seated_fold,
  },
  {
    id: 'lying_twist', name: 'Rotacija u ležanju', cat: 'istezanje', joints: ['trup', 'kuk', 'prsni dio'], load: 'none', mode: 'time', perSide: true,
    goal: 'Opušta leđa i kukove — idealno prije spavanja.',
    steps: ['Lezi, ruke u T.', 'Savijena koljena spusti na jednu stranu.', 'Oba ramena ostaju na podu.'],
    cues: ['Dugi izdasi'], mistakes: [],
    neck: 'Glava ostaje u sredini (ili okreni suprotno samo ako je ugodno).', anim: A.lying_twist,
  },
];

export { A as ANIM2 };
