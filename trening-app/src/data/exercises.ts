import type { AnimSpec } from '../anim/figure';
import { ANK } from '../anim/figure';
import { EXERCISES2 } from './exercises2';

export type Cat = 'snaga' | 'core' | 'mobilnost' | 'istezanje' | 'disanje' | 'oporavak' | 'aktivacija';
export type Load = 'db' | 'kb' | 'bar' | 'bw' | 'band' | 'none';
export type Mode = 'reps' | 'time' | 'pails';

export interface Exercise {
  id: string;
  name: string;
  cat: Cat;
  joints: string[]; // za pretragu/filtere
  load: Load;
  mode: Mode;
  perSide?: boolean;
  goal: string; // jedna rečenica: zašto
  steps: string[]; // korak po korak
  cues: string[]; // ključne napomene
  mistakes: string[];
  neck?: string; // napomena za vratnu kralježnicu
  variants?: string[]; // progresija lakše -> teže (za bodyweight/fiksni teret)
  alt?: string[]; // zamjene
  anim: AnimSpec;
  tempo?: string;
}

export const CAT_LABEL: Record<Cat, string> = {
  snaga: 'Snaga', core: 'Trup', mobilnost: 'Mobilnost', istezanje: 'Istezanje', disanje: 'Disanje', oporavak: 'Oporavak', aktivacija: 'Aktivacija',
};

export const JOINTS = ['kuk', 'koljeno', 'gležanj', 'rame', 'lopatice', 'prsni dio', 'vrat', 'trup', 'stopalo', 'aduktori', 'stražnja loža'];

const F = ANK;

// ---------- animacije ----------
const A: Record<string, AnimSpec> = {
  goblet_squat: {
    frames: [
      { hip: [118, 100], t: -90, hand: [128, 57], hand2: [128, 57], ank: [122, F] },
      { hip: [96, 137], t: -60, h: -62, hand: [131, 104], hand2: [131, 104], ank: [122, F] },
    ],
    ms: 1500, props: [{ type: 'kb', at: 'hands' }],
  },
  split_squat: {
    frames: [
      { hip: [130, 104], t: -88, ank: [142, F], ank2: [70, 131], ft2: 180, ua: 92, fa: 92 },
      { hip: [118, 136], t: -82, ank: [142, F], ank2: [70, 131], ft2: 185, ua: 96, fa: 96 },
    ],
    ms: 1500, props: [{ type: 'bench', x: 40, y: 135, w: 46 }, { type: 'db', at: 'hand' }],
  },
  sl_rdl: {
    frames: [
      { hip: [128, 100], t: -90, ank: [130, F], ank2: [118, 166], ft2: 60 },
      { hip: [120, 106], t: -8, ank: [131, F], ank2: [45, 118], ft2: 95 },
    ],
    ms: 1700, props: [{ type: 'kb', at: 'hand' }],
  },
  kb_swing: {
    frames: [
      { hip: [100, 108], t: -28, h: -32, hand: [112, 124], hand2: [112, 124], ank: [122, F] },
      { hip: [118, 100], t: -92, hand: [166, 54], hand2: [166, 54], ank: [122, F] },
    ],
    ms: 550, hold: [80, 120], props: [{ type: 'kb', at: 'hands' }],
  },
  hip_thrust: {
    frames: [
      { hip: [110, 160], t: -150, h: -135, hand: [114, 150], hand2: [114, 150], ank: [160, F], eb: -1 },
      { hip: [118, 128], t: 176, h: -168, hand: [122, 120], hand2: [122, 120], ank: [160, F], eb: -1 },
    ],
    ms: 1100, hold: [200, 700], props: [{ type: 'bench', x: 30, y: 138, w: 62 }, { type: 'bar', at: 'hip' }],
  },
  bench_press: {
    frames: [
      { hip: [150, 131], t: 180, hand: [101, 80], hand2: [101, 80], ank: [186, F] },
      { hip: [150, 131], t: 180, hand: [106, 118], hand2: [106, 118], ank: [186, F] },
    ],
    ms: 1500, props: [{ type: 'bench', x: 55, y: 137, w: 120 }, { type: 'bar', at: 'hands' }],
  },
  db_bench_1arm: {
    frames: [
      { hip: [150, 131], t: 180, hand: [101, 80], hand2: [96, 140], ank: [186, F] },
      { hip: [150, 131], t: 180, hand: [106, 118], hand2: [96, 140], ank: [186, F] },
    ],
    ms: 1500, props: [{ type: 'bench', x: 55, y: 137, w: 120 }, { type: 'db', at: 'hand' }],
  },
  pushup: {
    frames: [
      { hip: [123, 141], t: -20, hand: [170, 176], hand2: [170, 176], ank: [50, 166], ft: 80 },
      { hip: [128, 162], t: -4, hand: [170, 176], hand2: [170, 176], ank: [50, 166], ft: 80 },
    ],
    ms: 1300, hold: [250, 150],
  },
  pushup_incline: {
    frames: [
      { hip: [104, 123], t: -35, hand: [150, 135], hand2: [150, 135], ank: [40, 166], ft: 70 },
      { hip: [110, 135], t: -25, hand: [150, 135], hand2: [150, 135], ank: [40, 166], ft: 70 },
    ],
    ms: 1300, props: [{ type: 'bench', x: 130, y: 138, w: 60 }],
  },
  db_row: {
    frames: [
      { hip: [92, 100], t: -5, hand: [142, 146], hand2: [140, 136], ank: [100, F], ank2: [52, 137], ft2: 180 },
      { hip: [92, 100], t: -5, hand: [126, 106], hand2: [140, 136], ank: [100, F], ank2: [52, 137], ft2: 180 },
    ],
    ms: 1200, hold: [200, 500], props: [{ type: 'bench', x: 45, y: 140, w: 110 }, { type: 'db', at: 'hand' }],
  },
  band_row: {
    frames: [
      { hip: [70, 168], t: -86, hand: [140, 140], hand2: [140, 140], ank: [150, 172], ft: -80 },
      { hip: [70, 168], t: -90, hand: [92, 132], hand2: [92, 132], ank: [150, 172], ft: -80 },
    ],
    ms: 1100, hold: [200, 600], props: [{ type: 'band', from: 'hand', to: 'ank' }],
  },
  band_pullapart: {
    frames: [
      { hip: [120, 99], t: -90, sw: 11, hw: 6, face: 0, as: 0.35, hand: [125, 60], hand2: [115, 60], ank: [130, F], ank2: [110, F], ft: 20, ft2: 160 },
      { hip: [120, 99], t: -90, sw: 11, hw: 6, face: 0, as: 1, hand: [181, 52], hand2: [59, 52], ank: [130, F], ank2: [110, F], ft: 20, ft2: 160 },
    ],
    ms: 1100, hold: [200, 600], props: [{ type: 'band', from: 'hand', to: 'hand2' }],
  },
  reverse_lunge: {
    frames: [
      { hip: [128, 99], t: -90, ank: [130, F], ank2: [126, F], ua: 92, fa: 92 },
      { hip: [112, 136], t: -86, ank: [130, F], ank2: [62, 168], ft2: 55, ua: 94, fa: 94 },
    ],
    ms: 1400, props: [{ type: 'db', at: 'hand' }],
  },
  cossack: {
    frames: [
      { hip: [120, 106], t: -90, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.55, hand: [124, 76], hand2: [116, 76], ank: [162, F], ank2: [78, F], ft: 20, ft2: 160 },
      { hip: [148, 140], t: -78, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.55, hand: [158, 108], hand2: [150, 108], ank: [162, F], ank2: [78, 170], ft: 20, ft2: -90 },
    ],
    ms: 1600, props: [{ type: 'kb', at: 'hands' }],
  },
  suitcase_carry: {
    frames: [
      { hip: [121, 99], t: -90, ank: [116, F], ank2: [130, 168], ft2: 10 },
      { hip: [121, 99], t: -90, ank: [128, 168], ank2: [116, F], ft: 10 },
    ],
    ms: 600, hold: [100, 100], loop: 'cycle', props: [{ type: 'kb', at: 'hand' }],
  },
  copenhagen: {
    frames: [
      { hip: [130, 166], t: -18, face: 0, kb: 1, hand: [198, 175], hand2: [196, 175], ank2: [55, 134], ank: [80, F], ft: 180, ft2: 180 },
      { hip: [132, 143], t: 4, face: 0, kb: 1, hand: [198, 175], hand2: [196, 175], ank2: [55, 134], ank: [64, 146], ft: 180, ft2: 180 },
    ],
    ms: 1200, hold: [300, 900], props: [{ type: 'bench', x: 32, y: 138, w: 46 }],
  },
  side_plank: {
    frames: [
      { hip: [124, 170], t: -22, face: 0, hand: [196, 175], hand2: [124, 160], ank: [50, 174], ank2: [50, 170], ft: 180, ft2: 180 },
      { hip: [126, 156], t: -10, face: 0, hand: [196, 175], hand2: [120, 150], ank: [50, 174], ank2: [50, 170], ft: 180, ft2: 180 },
    ],
    ms: 1100, hold: [300, 1200],
  },
  dead_bug: {
    frames: [
      { hip: [140, 168], t: 180, hand: [92, 120], hand2: [88, 120], ank: [178, 128], ank2: [176, 128], ft: -60, ft2: -60 },
      { hip: [140, 168], t: 180, hand: [40, 160], hand2: [88, 120], ank: [178, 128], ank2: [214, 158], ft: -60, ft2: -30 },
    ],
    ms: 1700, hold: [300, 500],
  },
  bird_dog: {
    frames: [
      { hip: [90, 132], t: 0, h: 5, hand: [140, 176], hand2: [140, 176], ank: [52, 172], ank2: [52, 172], ft: 180, ft2: 180 },
      { hip: [90, 132], t: 0, h: 5, hand: [192, 126], hand2: [140, 176], ank: [52, 172], ank2: [14, 128], ft: 180, ft2: 180 },
    ],
    ms: 1500, hold: [300, 900],
  },
  glute_bridge: {
    frames: [
      { hip: [110, 170], t: 180, h: 182, hand: [104, 176], hand2: [104, 176], ank: [152, F], eb: -1 },
      { hip: [114, 136], t: 147, h: 178, hand: [100, 176], hand2: [100, 176], ank: [152, F], eb: -1 },
    ],
    ms: 1100, hold: [200, 800],
  },
  ham_curl_towel: {
    frames: [
      { hip: [114, 140], t: 152, h: 178, hand: [100, 176], hand2: [100, 176], ank: [152, F], eb: -1 },
      { hip: [114, 152], t: 162, h: 180, hand: [100, 176], hand2: [100, 176], ank: [186, F], eb: -1 },
    ],
    ms: 1500,
  },
  calf_raise: {
    frames: [
      { hip: [121, 99], t: -90, hand: [168, 70], ank: [122, F], ank2: [110, 160], ft2: 40 },
      { hip: [121, 88], t: -90, hand: [168, 60], ank: [120, 166], ft: 52, ank2: [108, 150], ft2: 40 },
    ],
    ms: 900, hold: [300, 900], props: [{ type: 'wall', x: 174 }],
  },
  lateral_bound: {
    frames: [
      { hip: [150, 132], t: -80, sw: 11, hw: 6, face: 0, kb2: 1, as: 0.8, hand: [176, 100], hand2: [128, 110], ank: [158, F], ank2: [130, 166], ft: 10, ft2: 170 },
      { hip: [120, 94], t: -90, sw: 11, hw: 6, face: 0, kb2: 1, as: 0.8, hand: [140, 120], hand2: [100, 120], ank: [128, 170], ank2: [112, 170], ft: 10, ft2: 170 },
      { hip: [90, 132], t: -100, sw: 11, hw: 6, face: 0, kb2: 1, as: 0.8, hand: [112, 110], hand2: [64, 100], ank: [110, 166], ank2: [82, F], ft: 10, ft2: 170 },
    ],
    ms: 450, hold: [400, 0, 400],
  },
  gk_shuffle: {
    frames: [
      { hip: [100, 118], t: -82, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.7, hand: [118, 104], hand2: [92, 104], ank: [124, F], ank2: [78, F], ft: 10, ft2: 170 },
      { hip: [140, 118], t: -82, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.7, hand: [158, 104], hand2: [132, 104], ank: [164, F], ank2: [118, F], ft: 10, ft2: 170 },
    ],
    ms: 500, hold: [150, 150],
  },
  // --- mobilnost / disanje / oporavak ---
  breath_90_90: {
    frames: [
      { hip: [118, 170], t: 180, hand: [118, 160], hand2: [92, 158], ank: [158, 130], ft: -90 },
      { hip: [118, 170], t: 180, hand: [118, 153], hand2: [92, 152], ank: [158, 130], ft: -90 },
    ],
    ms: 3500, hold: [600, 1200], props: [{ type: 'bench', x: 160, y: 132, w: 60 }],
  },
  seated_breath: {
    frames: [
      { hip: [100, 130], t: -90, hand: [140, 128], hand2: [140, 128], ank: [140, F], kb: -1 },
      { hip: [100, 130], t: -92, hand: [138, 126], hand2: [138, 126], ank: [140, F] },
    ],
    ms: 4000, hold: [800, 1600], props: [{ type: 'bench', x: 70, y: 136, w: 60 }],
  },
  chin_tuck: {
    frames: [
      { hip: [100, 130], t: -84, h: -52, hand: [140, 128], hand2: [140, 128], ank: [140, F] },
      { hip: [100, 130], t: -90, h: -94, hand: [140, 128], hand2: [140, 128], ank: [140, F] },
    ],
    ms: 1400, hold: [400, 2000], props: [{ type: 'bench', x: 70, y: 136, w: 60 }],
  },
  shoulder_cars: {
    frames: [
      { hip: [120, 99], t: -90, ua: 90, fa: 90, ua2: 90, fa2: 90, ank: [122, F] },
      { hip: [120, 99], t: -90, ua: 10, fa: 10, ua2: 90, fa2: 90, ank: [122, F] },
      { hip: [120, 99], t: -90, ua: -60, fa: -60, ua2: 90, fa2: 90, ank: [122, F] },
      { hip: [120, 99], t: -90, ua: -110, fa: -110, ua2: 90, fa2: 90, ank: [122, F] },
      { hip: [120, 99], t: -90, ua: -175, fa: -175, ua2: 90, fa2: 90, ank: [122, F] },
      { hip: [120, 99], t: -90, ua: 140, fa: 140, ua2: 90, fa2: 90, ank: [122, F] },
    ],
    ms: 1100, hold: [200, 0, 0, 0, 0, 0], loop: 'cycle',
  },
  hip_cars: {
    frames: [
      { hip: [90, 132], t: 0, h: 5, hand: [140, 176], ank: [52, 172], ank2: [52, 172], ft: 180, ft2: 180 },
      { hip: [90, 132], t: 0, h: 5, hand: [140, 176], th: 40, sh: 150, ank2: [52, 172], ft: 180, ft2: 180 },
      { hip: [90, 132], t: 0, h: 5, hand: [140, 176], th: 110, sh: 150, ank2: [52, 172], ft: 200, ft2: 180 },
      { hip: [90, 132], t: 0, h: 5, hand: [140, 176], th: 165, sh: 120, ank2: [52, 172], ft: 210, ft2: 180 },
    ],
    ms: 1100, hold: [300, 0, 0, 0], loop: 'cycle',
  },
  cat_cow: {
    frames: [
      { hip: [90, 132], t: -10, h: 30, hand: [140, 176], ank: [52, 172], ft: 180 },
      { hip: [90, 134], t: 6, h: 4, hand: [140, 176], ank: [52, 172], ft: 180 },
    ],
    ms: 2200, hold: [600, 600],
  },
  open_book: {
    frames: [
      { hip: [150, 95], t: 180, face: 0, hand: [96, 140], hand2: [94, 142], ank: [186, 135], ft: 0 },
      { hip: [150, 95], t: 180, face: 0, hand: [96, 45], hand2: [94, 142], ank: [186, 135], ft: 0 },
    ],
    ms: 2400, hold: [400, 1500], noFloor: true,
  },
  hip_90_90: {
    frames: [
      { hip: [120, 160], t: -90, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.6, hand: [140, 140], hand2: [100, 140], th: 8, sh: 170, th2: 172, sh2: 10, ft: 120, ft2: 60 },
      { hip: [120, 160], t: -90, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.6, hand: [140, 140], hand2: [100, 140], th: -50, sh: 85, th2: -130, sh2: 95, ft: 10, ft2: 170 },
      { hip: [120, 160], t: -90, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.6, hand: [140, 140], hand2: [100, 140], th: 172, sh: 10, th2: 8, sh2: 170, ft: 60, ft2: 120 },
    ],
    ms: 1300, hold: [700, 0, 700],
  },
  pails_90_90: {
    frames: [
      { hip: [120, 160], t: -90, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.6, hand: [140, 140], hand2: [100, 140], th: 8, sh: 170, th2: 172, sh2: 10, ft: 120, ft2: 60 },
      { hip: [126, 160], t: -60, sw: 11, hw: 7, face: 0, kb2: 1, as: 0.6, hand: [170, 162], hand2: [150, 168], th: 8, sh: 170, th2: 172, sh2: 10, ft: 120, ft2: 60 },
    ],
    ms: 2500, hold: [800, 2500],
  },
  pails_hip_flexor: {
    frames: [
      { hip: [104, 136], t: -90, hand: [108, 132], ank: [146, F], ank2: [62, 174], ft2: 180 },
      { hip: [114, 139], t: -94, hand: [116, 134], ank: [146, F], ank2: [62, 174], ft2: 180 },
    ],
    ms: 2200, hold: [500, 2000],
  },
  pails_hamstring: {
    frames: [
      { hip: [130, 170], t: 180, hand: [110, 128], hand2: [110, 128], ank: [152, 94], ft: -10, ank2: [206, F], ft2: -80 },
      { hip: [130, 170], t: 180, hand: [104, 126], hand2: [104, 126], ank: [140, 93], ft: -20, ank2: [206, F], ft2: -80 },
    ],
    ms: 2500, hold: [800, 1800], props: [{ type: 'band', from: 'hand', to: 'ank' }],
  },
  ankle_cars: {
    frames: [
      { hip: [100, 130], t: -90, hand: [132, 130], hand2: [132, 130], ank: [168, 152], ft: 40, ank2: [140, F] },
      { hip: [100, 130], t: -90, hand: [132, 130], hand2: [132, 130], ank: [168, 152], ft: -30, ank2: [140, F] },
      { hip: [100, 130], t: -90, hand: [132, 130], hand2: [132, 130], ank: [168, 152], ft: -60, ank2: [140, F] },
      { hip: [100, 130], t: -90, hand: [132, 130], hand2: [132, 130], ank: [168, 152], ft: 75, ank2: [140, F] },
    ],
    ms: 800, hold: [100, 100, 100, 100], loop: 'cycle', props: [{ type: 'bench', x: 70, y: 136, w: 60 }],
  },
  legs_up_wall: {
    frames: [
      { hip: [130, 170], t: 180, hand: [124, 160], hand2: [104, 160], ank: [150, 94], ft: 0 },
      { hip: [130, 170], t: 180, hand: [124, 154], hand2: [104, 154], ank: [150, 94], ft: 0 },
    ],
    ms: 4000, hold: [800, 1500], props: [{ type: 'wall', x: 158 }],
  },
  ankle_pumps: {
    frames: [
      { hip: [130, 170], t: 180, hand: [124, 160], hand2: [104, 160], ank: [150, 94], ft: -40 },
      { hip: [130, 170], t: 180, hand: [124, 160], hand2: [104, 160], ank: [150, 94], ft: 30 },
    ],
    ms: 500, hold: [150, 150],
  },
  roll_calves: {
    frames: [
      { hip: [80, 168], t: -125, hand: [50, 176], hand2: [50, 176], ank: [156, 160], ft: -60, ank2: [150, 172], ft2: -70 },
      { hip: [100, 168], t: -125, hand: [70, 176], hand2: [70, 176], ank: [176, 160], ft: -60, ank2: [170, 172], ft2: -70 },
    ],
    ms: 1800, props: [{ type: 'roller', at: [140, 171] }],
  },
  roll_quads: {
    frames: [
      { hip: [95, 154], t: -10, h: 0, hand: [172, 176], hand2: [172, 176], ank: [22, 162], ft: 100, eb: 1 },
      { hip: [112, 154], t: -10, h: 0, hand: [189, 176], hand2: [189, 176], ank: [39, 162], ft: 100, eb: 1 },
    ],
    ms: 1800, props: [{ type: 'roller', at: [76, 168] }],
  },
  roll_tspine: {
    frames: [
      { hip: [120, 170], t: 196, h: 200, hand: [58, 132], hand2: [58, 132], ank: [160, F], eb: -1 },
      { hip: [120, 166], t: 188, h: 196, hand: [56, 138], hand2: [56, 138], ank: [160, F], eb: -1 },
    ],
    ms: 2200, props: [{ type: 'roller', at: [86, 168] }],
  },
  wgs: {
    frames: [
      { hip: [108, 140], t: -30, hand: [146, 168], hand2: [150, 176], ank: [150, F], ank2: [60, 168], ft2: 55 },
      { hip: [108, 140], t: -48, h: -70, hand: [140, 44], hand2: [150, 176], ank: [150, F], ank2: [60, 168], ft2: 55 },
    ],
    ms: 1800, hold: [600, 1200],
  },
  wall_slides: {
    frames: [
      { hip: [120, 99], t: -90, sw: 11, hw: 6, face: 0, hand: [158, 24], hand2: [82, 24], eb: 1, eb2: -1, ank: [128, F], ank2: [112, F], ft: 20, ft2: 160 },
      { hip: [120, 99], t: -90, sw: 11, hw: 6, face: 0, hand: [154, 6], hand2: [86, 6], eb: 1, eb2: -1, ank: [128, F], ank2: [112, F], ft: 20, ft2: 160 },
    ],
    ms: 1800, hold: [400, 600], props: [],
  },
  childs_pose: {
    frames: [
      { hip: [62, 156], t: -6, h: 20, hand: [170, 175], hand2: [170, 175], ank: [60, 174], ft: 180 },
      { hip: [62, 154], t: -12, h: 16, hand: [168, 175], hand2: [168, 175], ank: [60, 174], ft: 180 },
    ],
    ms: 3500, hold: [800, 1500],
  },
};

// ---------- metapodaci ----------
const NECK_NEUTRAL = 'Glava u produžetku trupa — ne zabacuj i ne guraj bradu naprijed.';

export const EXERCISES: Exercise[] = [
  {
    id: 'goblet_squat', name: 'Goblet čučanj', cat: 'snaga', joints: ['kuk', 'koljeno', 'gležanj', 'trup'], load: 'kb', mode: 'reps',
    goal: 'Glavni čučanj bez opterećenja kralježnice — teret je na prsima, ne na vratu.',
    steps: ['Girju drži za rogove uz prsa, laktovi dolje.', 'Stopala malo šire od kukova, prsti blago van.', 'Udahni u trbuh, spusti se između peta dok bokovi ne prođu koljena.', 'Gurni pod od sebe i izdahni na vrhu.'],
    cues: ['Koljena prate prste', 'Rebra dolje, ne izvijaj križa', 'Spuštanje 3 s, gore snažno'],
    mistakes: ['Pete se dižu', 'Koljena upadaju unutra', 'Glava gleda u strop'],
    neck: NECK_NEUTRAL + ' Teret ne nosiš na ramenima — zato je ovo naš osnovni čučanj.',
    variants: ['Goblet čučanj na klupu (lakše)', 'Goblet čučanj', 'Goblet čučanj 1½ (pola gore, natrag dolje, pa gore)', 'Bugarski čučanj s bučicom (teže)'],
    alt: ['split_squat', 'reverse_lunge'],
    anim: A.goblet_squat, tempo: '3-1-1',
  },
  {
    id: 'split_squat', name: 'Bugarski čučanj', cat: 'snaga', joints: ['kuk', 'koljeno', 'trup'], load: 'db', mode: 'reps', perSide: true,
    goal: 'Najjača vježba za noge s malim teretom: jedna noga radi, kralježnica je rasterećena.',
    steps: ['Stražnja stopala hrptom na klupu.', 'Prednja noga dovoljno naprijed da pri spuštanju potkoljenica ostane okomitije.', 'Spusti se ravno dolje dok stražnje koljeno ne bude blizu poda.', 'Gurni kroz cijelo prednje stopalo.'],
    cues: ['Trup blago nagnut naprijed = više gluteusa', 'Kontrola dolje 3 s', 'Bučica u ruci suprotnoj od radne noge'],
    mistakes: ['Prekratak korak', 'Odguravanje stražnjom nogom', 'Koljeno upada unutra'],
    neck: 'Bučicu drži u ruci uz tijelo, ramena opuštena dolje — ne podiži ramena prema ušima.',
    variants: ['Iskorak na mjestu (stražnja noga na podu)', 'Bugarski bez tereta', 'Bugarski + bučica', 'Bugarski + bučica, tempo 3-1-1', 'Bugarski 1½ + bučica'],
    alt: ['reverse_lunge', 'goblet_squat'],
    anim: A.split_squat, tempo: '3-0-1',
  },
  {
    id: 'sl_rdl', name: 'Jednonožno rumunjsko mrtvo dizanje', cat: 'snaga', joints: ['kuk', 'stražnja loža', 'trup', 'stopalo'], load: 'kb', mode: 'reps', perSide: true,
    goal: 'Stražnja loža i gluteus + ravnoteža, bez ijednog kg na vratu.',
    steps: ['Stani na jednu nogu, koljeno mekano.', 'Girja u suprotnoj ruci.', 'Kuk gura unatrag, tijelo i stražnja noga idu kao klackalica.', 'Spusti dok ne osjetiš stražnju ložu, pa stisni gluteus i vrati se.'],
    cues: ['Kukovi paralelni s podom (ne otvaraj kuk)', 'Leđa ravna kao daska', 'Pogled u pod ~1 m ispred'],
    mistakes: ['Zaobljena leđa', 'Rotacija zdjelice', 'Pretjerano savijeno koljeno (postaje čučanj)'],
    neck: 'Ne podiži glavu da gledaš naprijed — vrat prati leđa.',
    variants: ['S osloncem prstom na zid', 'Bez oslonca + girja', 'Bučica (teža)', 'Bučica, deficit (stopalo na podlošku)'],
    alt: ['kb_swing', 'ham_curl_towel'],
    anim: A.sl_rdl, tempo: '3-1-1',
  },
  {
    id: 'kb_swing', name: 'Zamah girjom', cat: 'snaga', joints: ['kuk', 'stražnja loža', 'trup'], load: 'kb', mode: 'reps',
    goal: 'Snaga i eksplozivnost kukova — brzo diže puls, idealno za kratke treninge.',
    steps: ['Girja ispred stopala, zgrabi je i "provuci" između nogu.', 'Snažno opruži kukove — ruke su samo užad.', 'Girja leti do visine prsa.', 'Pusti je da padne, prati je pregibom u kuku.'],
    cues: ['Pregib u kuku, NE čučanj', 'Na vrhu: stisni gluteus, trbuh čvrsto', 'Izdah na vrhu'],
    mistakes: ['Dizanje rukama', 'Zabacivanje unatrag na vrhu', 'Girja iznad glave (ne radimo)'],
    neck: 'Pogled ostaje 2–3 m ispred na podu u dnu — ne gledaj u ogledalo/strop. Ako vrat reagira, zamijeni s mrtvim dizanjem girjom.',
    variants: ['Mrtvo dizanje girjom', 'Zamah 2 ruke', 'Zamah 2 ruke, 15–20 pon.', 'Zamah jednom rukom', 'EMOM zamasi (10/min)'],
    alt: ['sl_rdl', 'hip_thrust'],
    anim: A.kb_swing,
  },
  {
    id: 'hip_thrust', name: 'Hip thrust na klupi', cat: 'snaga', joints: ['kuk', 'trup'], load: 'bar', mode: 'reps',
    goal: 'Najjači gluteus bez kompresije kralježnice.',
    steps: ['Lopatice na rub klupe, šipka/bučica na pregibu kuka (stavi ručnik).', 'Stopala tako da su potkoljenice okomite na vrhu.', 'Uvuci bradu, gurni kroz pete do ravne linije koljeno-kuk-rame.', 'Zadrži 1–2 s i spusti kontrolirano.'],
    cues: ['Brada uvučena, pogled prema koljenima', 'Rebra dolje — pokret iz kuka, ne iz križa', 'Pauza na vrhu'],
    mistakes: ['Izvijanje u križima', 'Glava zabačena preko klupe'],
    neck: 'Glava se pomiče zajedno s trupom; oslonac je ispod lopatica, NE ispod vrata.',
    variants: ['Most s poda', 'Hip thrust bez tereta', 'Hip thrust + šipka/bučica', 'Jednonožni hip thrust', 'Jednonožni + teret'],
    alt: ['glute_bridge'],
    anim: A.hip_thrust, tempo: '2-2-1',
  },
  {
    id: 'bench_press', name: 'Potisak s klupe (šipka)', cat: 'snaga', joints: ['rame', 'lopatice'], load: 'bar', mode: 'reps',
    goal: 'Glavni potisak za gornji dio tijela — glava i vrat oslonjeni na klupu.',
    steps: ['Lezi, oči ispod šipke, stopala čvrsto na podu.', 'Lopatice skupi i spusti "u stražnje džepove".', 'Spusti šipku na donji dio prsa, laktovi ~45°.', 'Gurni gore i lagano prema natrag.'],
    cues: ['Lopatice stalno stisnute', 'Zatiljak opušten na klupi', 'Kontrola dolje 2–3 s'],
    mistakes: ['Guranje glave u klupu', 'Laktovi 90° u stranu', 'Odbijanje od prsa'],
    neck: 'Zatiljak samo leži na klupi — ne guraj ga u klupu i ne podiži glavu. Ako je teže: bez partnera, ostavi 1–2 ponavljanja u rezervi.',
    variants: ['Potisak bučicom jednom rukom', 'Šipka, tempo 3-0-1', 'Šipka + pauza 1 s na prsima', 'Šipka + dodatni diskovi'],
    alt: ['db_bench_1arm', 'pushup'],
    anim: A.bench_press, tempo: '3-0-1',
  },
  {
    id: 'db_bench_1arm', name: 'Potisak bučicom jednom rukom', cat: 'snaga', joints: ['rame', 'lopatice', 'trup'], load: 'db', mode: 'reps', perSide: true,
    goal: 'Potisak + anti-rotacija trupa; s jednom bučicom dobiješ dovoljno teret.',
    steps: ['Lezi na klupu, bučica u jednoj ruci, druga ruka hvata rub klupe.', 'Lopatice dolje i skupljene.', 'Spusti bučicu uz prsa, lakat ~45°.', 'Gurni gore bez rotacije tijela.'],
    cues: ['Ne daj da te bučica "povuče" s klupe', 'Stopala čvrsto', 'Kontrola dolje 3 s'],
    mistakes: ['Rotacija trupa', 'Rame bježi prema uhu'],
    neck: 'Zatiljak opušten na klupi.',
    variants: ['Tempo 3-0-1', 'Pauza 1 s dolje', '1½ ponavljanja'],
    alt: ['bench_press', 'pushup'],
    anim: A.db_bench_1arm, tempo: '3-0-1',
  },
  {
    id: 'pushup', name: 'Sklekovi', cat: 'snaga', joints: ['rame', 'lopatice', 'trup'], load: 'bw', mode: 'reps',
    goal: 'Potisak + trup, bez opreme. Lopatice se slobodno kreću — zdravo za ramena.',
    steps: ['Šake malo šire od ramena, tijelo ravna daska.', 'Stisni gluteus i trbuh.', 'Spusti prsa do šake visine od poda.', 'Gurni pod od sebe do kraja (lopatice se razmaknu).'],
    cues: ['Pogled u pod ~20 cm ispred šaka', 'Laktovi ~45° od tijela', 'Kukovi ne propadaju'],
    mistakes: ['Glava visi ili gleda naprijed', 'Propadanje u križima'],
    neck: 'Najčešća greška: glava "pada" prema podu ili se izvija naprijed. Zamisli da držiš jaje između brade i vrata.',
    variants: ['Sklekovi na klupi (lakše)', 'Sklekovi s poda', 'Sklekovi s poda, uži hvat', 'Sklekovi s deficitom (šake na bučicama)', 'Stopala na klupi (teže)', 'Stopala na klupi + deficit', 'Arčer sklekovi (jedna ruka radi više)'],
    alt: ['pushup_incline', 'db_bench_1arm'],
    anim: A.pushup, tempo: '2-1-1',
  },
  {
    id: 'pushup_incline', name: 'Sklekovi na klupi', cat: 'snaga', joints: ['rame', 'lopatice', 'trup'], load: 'bw', mode: 'reps',
    goal: 'Lakša verzija sklekova — za umorne dane ili zagrijavanje.',
    steps: ['Šake na rub stabilne klupe.', 'Tijelo ravno, stopala iza.', 'Prsa do klupe, pa gurni.'],
    cues: ['Tijelo kao daska', 'Pogled u klupu'],
    mistakes: ['Klupa klizi — osiguraj je uza zid'],
    neck: NECK_NEUTRAL,
    alt: ['pushup'],
    anim: A.pushup_incline,
  },
  {
    id: 'db_row', name: 'Veslanje bučicom (oslonac na klupi)', cat: 'snaga', joints: ['lopatice', 'rame', 'trup'], load: 'db', mode: 'reps', perSide: true,
    goal: 'Leđa i lopatice — protuteža svim potiscima, odlično za držanje i vrat.',
    steps: ['Koljeno i šaka iste strane na klupi, druga noga na podu.', 'Leđa ravna, vrat neutralan.', 'Povuci bučicu prema kuku (ne prema ramenu).', 'Zadrži 1 s, spusti dok se lopatica ne razvuče.'],
    cues: ['Lakat ide prema džepu', 'Rame dalje od uha', 'Bez trzanja'],
    mistakes: ['Rotacija trupa', 'Dizanje ramena prema uhu (trapez)'],
    neck: 'Ne sliježi ramenom — gornji trapez se ne smije upaliti. Pogled u klupu.',
    variants: ['Veslanje trakom (lakše)', 'Veslanje bučicom, oslonac na klupi', 'Veslanje 1½ ponavljanja', 'Veslanje bez oslonca ruke, trup čvrst (teže)'],
    alt: ['band_row'],
    anim: A.db_row, tempo: '1-1-3',
  },
  {
    id: 'band_row', name: 'Veslanje s trakom (sjedeći)', cat: 'snaga', joints: ['lopatice', 'rame'], load: 'band', mode: 'reps',
    goal: 'Puno ponavljanja za lopatice — lagano za zglobove, odlično za dane umora.',
    steps: ['Sjedni, noge ispružene, traka oko stopala.', 'Sjedi uspravno.', 'Povuci laktove unatrag, lopatice skupi i spusti.', 'Polako pusti.'],
    cues: ['Prsa gore, ramena dolje', 'Pauza 1 s'],
    mistakes: ['Zaobljena leđa', 'Slijeganje ramenima'],
    neck: NECK_NEUTRAL,
    variants: ['15 pon.', '25 pon.', 'Pauza 3 s', 'Dupla traka/kraći hvat'],
    alt: ['db_row'],
    anim: A.band_row,
  },
  {
    id: 'band_pullapart', name: 'Razvlačenje trake', cat: 'snaga', joints: ['lopatice', 'rame', 'prsni dio'], load: 'band', mode: 'reps',
    goal: 'Stražnja ramena i donji trapez — "anti-kompjuter" vježba, rasterećuje vrat.',
    steps: ['Ruke ispružene ispred, traka u visini prsa.', 'Razvuci traku do prsa vodeći s lopaticama.', 'Polako vrati.'],
    cues: ['Ramena dolje, vrat dug', 'Lagani lakat', 'Kontrola natrag'],
    mistakes: ['Slijeganje ramenima', 'Izvijanje u križima'],
    neck: 'Odlično za vrat — ali ramena drži dolje, daleko od ušiju.',
    variants: ['15 pon.', '25 pon.', 'Pauza 2 s', 'Uži hvat (teže)'],
    alt: ['band_row'],
    anim: A.band_pullapart,
  },
  {
    id: 'reverse_lunge', name: 'Iskorak unatrag', cat: 'snaga', joints: ['kuk', 'koljeno', 'trup'], load: 'db', mode: 'reps', perSide: true,
    goal: 'Unilateralna snaga nogu, nježnije za koljena od iskoraka naprijed.',
    steps: ['Stani uspravno, bučica u jednoj ruci.', 'Korakni unatrag, spusti stražnje koljeno prema podu.', 'Gurni kroz prednju petu natrag u stav.'],
    cues: ['Prednja potkoljenica okomitije', 'Trup lagano naprijed', 'Kontrolirano'],
    mistakes: ['Koljeno udara u pod', 'Gubitak ravnoteže — skrati korak'],
    neck: 'Bučica visi uz tijelo, ramena dolje.',
    variants: ['Bez tereta', '+ bučica', '+ girja i bučica', 'S deficitom (prednja noga na disku)'],
    alt: ['split_squat'],
    anim: A.reverse_lunge,
  },
  {
    id: 'cossack', name: 'Kozački čučanj', cat: 'snaga', joints: ['kuk', 'aduktori', 'gležanj', 'koljeno'], load: 'kb', mode: 'reps', perSide: true,
    goal: 'Bočna snaga i mobilnost aduktora — ključno za golmanske bočne pokrete.',
    steps: ['Široki stav.', 'Prebaci težinu na jednu nogu i spusti se u bočni čučanj.', 'Druga noga ostaje ispružena, prsti gore.', 'Vrati se kroz sredinu na drugu stranu.'],
    cues: ['Peta radne noge na podu', 'Prsa gore', 'Idi samo do bezbolne dubine'],
    mistakes: ['Zaobljena leđa', 'Peta se diže'],
    neck: NECK_NEUTRAL,
    variants: ['Uz oslonac (držanje za nešto)', 'Bez tereta', 'Girja kao protuteža', 'Girja goblet + pauza dolje'],
    alt: ['reverse_lunge'],
    anim: A.cossack,
  },
  {
    id: 'suitcase_carry', name: 'Nošenje u jednoj ruci', cat: 'core', joints: ['trup', 'lopatice', 'kuk'], load: 'kb', mode: 'time', perSide: true,
    goal: 'Anti-lateralna stabilnost trupa i hvat — u podrumu možeš hodati na mjestu.',
    steps: ['Uzmi girju/bučicu u jednu ruku.', 'Uspravi se, ramena ravna.', 'Hodaj (ili marširaj na mjestu) polako.'],
    cues: ['Ne naginji se', 'Rame dolje i natrag', 'Diši normalno'],
    mistakes: ['Naginjanje prema teretu', 'Slijeganje ramenom'],
    neck: 'Ramena ravna i dolje — ako osjetiš napetost u vratu, uzmi lakši teret.',
    variants: ['30 s', '45 s', 'Bučica (teža)', 'Sporo marširanje s visokim koljenom'],
    anim: A.suitcase_carry,
  },
  {
    id: 'copenhagen', name: 'Kopenhagen plank', cat: 'core', joints: ['aduktori', 'kuk', 'trup'], load: 'bw', mode: 'time', perSide: true,
    goal: 'Zaštita prepona — dokazano smanjuje ozljede aduktora kod nogometaša/golmana.',
    steps: ['Lezi bočno, gornja noga na klupi (koljeno na klupi = lakše, stopalo = teže).', 'Lakat ispod ramena.', 'Podigni kukove u ravnu liniju.', 'Donja noga visi ili se podiže prema klupi.'],
    cues: ['Tijelo ravno', 'Kukovi naprijed', 'Diši'],
    mistakes: ['Kukovi propadaju', 'Rame "visi"'],
    neck: 'Glava u produžetku — nemoj je spuštati prema ramenu.',
    variants: ['Koljeno na klupi, 15 s', 'Koljeno na klupi, 25 s', 'Stopalo na klupi, 15 s', 'Stopalo + podizanja donje noge'],
    alt: ['side_plank'],
    anim: A.copenhagen,
  },
  {
    id: 'side_plank', name: 'Bočni plank', cat: 'core', joints: ['trup', 'kuk'], load: 'bw', mode: 'time', perSide: true,
    goal: 'Bočna stabilnost trupa i kukova.',
    steps: ['Lakat ispod ramena, noge ispružene.', 'Podigni kukove u ravnu liniju.', 'Drži i diši.'],
    cues: ['Kukovi naprijed', 'Ne propadaj'],
    mistakes: ['Kukovi straga', 'Glava pada'],
    neck: 'Glava u liniji s tijelom, ne naslanjaj je na rame.',
    variants: ['S koljena', 'Puni, 25 s', 'Puni, 40 s', 'S podizanjem gornje noge'],
    alt: ['copenhagen'],
    anim: A.side_plank,
  },
  {
    id: 'dead_bug', name: 'Dead bug', cat: 'core', joints: ['trup', 'kuk'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Kontrola zdjelice i rebara — temelj za sve ostalo i spas za križa.',
    steps: ['Lezi, ruke prema stropu, koljena i kukovi 90°.', 'Izdahni, rebra spusti, križa lagano u pod.', 'Polako ispruži suprotnu ruku i nogu.', 'Vrati i promijeni stranu.'],
    cues: ['Križa ne odvajaj od poda', 'Puni izdah na ispružanju', 'Sporo!'],
    mistakes: ['Izvijanje u križima', 'Prebrzo'],
    neck: 'Glava leži na podu, vrat opušten (može tanak jastučić).',
    variants: ['Samo noge', 'Ruka + noga', 'Pauza 3 s na ispružanju', 'S trakom (ruke vuku traku)'],
    alt: ['bird_dog'],
    anim: A.dead_bug,
  },
  {
    id: 'bird_dog', name: 'Bird dog', cat: 'core', joints: ['trup', 'kuk', 'rame'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Stabilnost trupa u četveronožnom položaju, nježno za kralježnicu.',
    steps: ['Četveronoške: šake ispod ramena, koljena ispod kukova.', 'Ispruži suprotnu ruku i nogu.', 'Zadrži 2–3 s, vrati.'],
    cues: ['Zdjelica mirna (zamisli čašu vode na križima)', 'Pogled u pod'],
    mistakes: ['Podizanje noge previsoko', 'Rotacija kukova'],
    neck: 'Pogled u pod između šaka — NE gledaj naprijed.',
    variants: ['Samo noga', 'Ruka + noga', 'Pauza 5 s', 'Laktom do koljena između ponavljanja'],
    alt: ['dead_bug'],
    anim: A.bird_dog,
  },
  {
    id: 'glute_bridge', name: 'Most (glute bridge)', cat: 'aktivacija', joints: ['kuk', 'trup'], load: 'bw', mode: 'reps',
    goal: 'Aktivacija gluteusa — zagrijavanje i rasterećenje križa.',
    steps: ['Lezi, stopala blizu stražnjice.', 'Izdahni i podigni kukove.', 'Stisni gluteus 2 s, spusti.'],
    cues: ['Rebra dolje', 'Gurni kroz pete'],
    mistakes: ['Izvijanje u križima'],
    neck: 'Glava na podu, ne guraj je u pod.',
    variants: ['Obje noge', 'Jedna noga', 'Jedna noga + pauza 3 s'],
    anim: A.glute_bridge,
  },
  {
    id: 'ham_curl_towel', name: 'Pregib nogu na ručniku', cat: 'snaga', joints: ['stražnja loža', 'koljeno', 'kuk'], load: 'bw', mode: 'reps',
    goal: 'Stražnja loža (zaštita od istegnuća pri sprintu/skoku).',
    steps: ['Lezi, pete na ručniku (ili čarapama) na glatkom podu.', 'Podigni kukove u most.', 'Polako kliži petama van, kukovi ostaju gore.', 'Povuci pete natrag.'],
    cues: ['Kukovi gore cijelo vrijeme', 'Spuštanje 3 s'],
    mistakes: ['Kukovi padaju'],
    neck: 'Glava opuštena na podu.',
    variants: ['Samo van (ekscentrično)', 'Van i natrag', 'Jedna noga'],
    alt: ['sl_rdl'],
    anim: A.ham_curl_towel,
  },
  {
    id: 'calf_raise', name: 'Jednonožni podizanje na prste', cat: 'snaga', joints: ['gležanj', 'stopalo'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Ahilova tetiva i listovi — otpornost za smjene na nogama i skokove.',
    steps: ['Stani na jednu nogu (rub stepenice = više opsega).', 'Prstom se pridrži za zid.', 'Polako gore, pauza, polako dolje.'],
    cues: ['Pauza 1 s gore', 'Dolje 3 s'],
    mistakes: ['Odskakivanje'],
    neck: NECK_NEUTRAL,
    variants: ['Obje noge', 'Jedna noga', 'Jedna noga + bučica'],
    anim: A.calf_raise, tempo: '3-1-1',
  },
  {
    id: 'lateral_bound', name: 'Bočni skokovi (skater)', cat: 'aktivacija', joints: ['kuk', 'koljeno', 'gležanj', 'aduktori'], load: 'bw', mode: 'reps', perSide: true,
    goal: 'Golmanska eksplozivnost u stranu i stabilno doskakanje.',
    steps: ['Odrazi se bočno s jedne noge.', 'Doskoči na drugu nogu, mekano.', 'Zadrži doskok 1 s, pa nazad.'],
    cues: ['Tiho doskakanje', 'Koljeno iznad stopala', 'Kvaliteta > količina'],
    mistakes: ['Koljeno upada unutra', 'Prebrzo bez kontrole'],
    neck: 'Bez udaraca/trzaja — glava mirna.',
    variants: ['Mali skok + zadržavanje', 'Veći skok', 'Kontinuirano 6 pon.'],
    alt: ['gk_shuffle'],
    anim: A.lateral_bound,
  },
  {
    id: 'gk_shuffle', name: 'Golmanski bočni korak', cat: 'aktivacija', joints: ['kuk', 'aduktori', 'gležanj'], load: 'none', mode: 'time',
    goal: 'Aktivacija golmanskog stava i brzih bočnih koraka.',
    steps: ['Golmanski stav: kukovi nazad, težina na prednjem dijelu stopala.', 'Brzi kratki bočni koraci lijevo-desno.', 'Ruke spremne ispred.'],
    cues: ['Stopala se ne križaju', 'Nisko i lagano'],
    mistakes: ['Uspravljanje'],
    anim: A.gk_shuffle,
  },
  // ---- mobilnost / disanje / oporavak ----
  {
    id: 'breath_90_90', name: 'Disanje 90/90', cat: 'disanje', joints: ['trup', 'kuk'], load: 'none', mode: 'time',
    goal: 'Vraća rebra i zdjelicu u neutralu, gasi "stres mod" — temelj svakog reseta.',
    steps: ['Lezi, stopala na klupi/zidu (kukovi i koljena 90°).', 'Jedna ruka na trbuhu, druga na prsima.', 'Udah kroz nos 4 s — trbuh i bokovi se šire.', 'Dugi izdah kroz usta 6–8 s, rebra padaju dolje.'],
    cues: ['Izdah dulji od udaha', 'Prsa mirna', 'Križa mekano u pod'],
    mistakes: ['Disanje u prsa/ramena'],
    neck: 'Vrat potpuno opušten — idealno za tvoj vrat.',
    anim: A.breath_90_90,
  },
  {
    id: 'box_breath', name: 'Box disanje 4-4-4-4', cat: 'disanje', joints: ['trup'], load: 'none', mode: 'time',
    goal: 'Smirivanje i fokus (prije utakmice ili spavanja).',
    steps: ['Udah 4 s', 'Zadrži 4 s', 'Izdah 4 s', 'Zadrži 4 s'],
    cues: ['Diši kroz nos', 'Ramena mirna'],
    mistakes: ['Forsiranje zadržavanja'],
    anim: A.seated_breath,
  },
  {
    id: 'phys_sigh', name: 'Fiziološki uzdah', cat: 'disanje', joints: ['trup'], load: 'none', mode: 'time',
    goal: 'Najbrži način za spuštanje stresa (1–2 min).',
    steps: ['Dva udaha kroz nos (drugi kratki "dopuna").', 'Dugi, spori izdah kroz usta.', 'Ponovi 5–10×.'],
    cues: ['Izdah što dulji'],
    mistakes: [],
    anim: A.seated_breath,
  },
  {
    id: 'chin_tuck', name: 'Chin tuck (uvlačenje brade)', cat: 'mobilnost', joints: ['vrat'], load: 'none', mode: 'reps',
    goal: 'Aktivira duboke fleksore vrata i ispravlja "glavu naprijed" — preporučeno kod diska vrata.',
    steps: ['Sjedni uspravno.', 'Uvuci bradu ravno unatrag (dupli podbradak), ne kimaj dolje.', 'Zadrži 5 s, pusti.'],
    cues: ['Pokret je mali', 'Zatiljak "raste" prema stropu', 'Bez boli'],
    mistakes: ['Gledanje dolje umjesto uvlačenja', 'Prejaka sila'],
    neck: 'Ako se javi trnac/bol u ruku — prekini. Radi nježno, 20–30% snage.',
    anim: A.chin_tuck,
  },
  {
    id: 'shoulder_cars', name: 'CARs ramena', cat: 'mobilnost', joints: ['rame', 'lopatice'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Kontrolirani puni krug ramena — "održavanje" zgloba.',
    steps: ['Stani uspravno, stisni šaku slobodne ruke i trup čvrsto.', 'Ruka polako ide naprijed i gore.', 'Iza glave rotiraj dlan van i spuštaj iza.', 'Sve polako, najveći krug bez kompenzacije.'],
    cues: ['Tijelo se ne miče', '10–15 s po krugu', 'Snaga ~30%'],
    mistakes: ['Izvijanje leđa', 'Brzo mahanje'],
    neck: 'Glava mirna i neutralna; ako je krug iznad glave neugodan, radi manji krug.',
    anim: A.shoulder_cars,
  },
  {
    id: 'hip_cars', name: 'CARs kuka (četveronoške)', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Puni opseg kuka uz mirnu zdjelicu — održavanje zgloba.',
    steps: ['Četveronoške, trup čvrst.', 'Koljeno naprijed prema prsima.', 'Podigni ga u stranu (kao pas).', 'Rotiraj nazad i ispruži, pa vrati.'],
    cues: ['Zdjelica se ne miče', 'Polako, 10 s po krugu'],
    mistakes: ['Rotacija trupa'],
    neck: 'Pogled u pod.',
    anim: A.hip_cars,
  },
  {
    id: 'cat_cow', name: 'Segmentalna mačka-krava', cat: 'mobilnost', joints: ['prsni dio', 'trup'], load: 'none', mode: 'reps',
    goal: 'Pokretljivost kralježnice kralježak po kralježak.',
    steps: ['Četveronoške.', 'Zaobli leđa počevši od zdjelice.', 'Vrati u blago izvijanje, opet od zdjelice.'],
    cues: ['Polako', 'Uz disanje'],
    mistakes: ['Pokret samo iz vrata'],
    neck: 'Vrat prati kralježnicu SAMO do neutrale — ne zabacuj glavu gore u "kravi".',
    anim: A.cat_cow,
  },
  {
    id: 'open_book', name: 'Otvorena knjiga (rotacija prsnog dijela)', cat: 'mobilnost', joints: ['prsni dio', 'rame'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Rotacija prsnog dijela kralježnice — rasterećuje vrat i ramena.',
    steps: ['Lezi bočno, koljena savijena 90° ispred sebe.', 'Ruke ispružene jedna na drugoj.', 'Gornja ruka otvara se kao knjiga na drugu stranu, pogled je prati.', 'Izdahni na kraju, vrati.'],
    cues: ['Koljena ostaju skupa na podu', 'Rotacija iz prsa, ne iz križa'],
    mistakes: ['Koljena se odvajaju'],
    neck: 'Glavu okreći samo koliko je ugodno — po potrebi ostavi je na jastuku.',
    anim: A.open_book,
  },
  {
    id: 'hip_90_90', name: '90/90 promjene kukova', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'reps',
    goal: 'Unutarnja i vanjska rotacija kuka — golmanska nužnost.',
    steps: ['Sjedni, obje noge savijene 90° (jedna ispred, jedna sa strane).', 'Ruke iza za oslonac (ili bez).', 'Podigni koljena i prebaci ih na drugu stranu ("brisači").'],
    cues: ['Polako', 'Trup uspravan'],
    mistakes: ['Zaobljena leđa'],
    neck: NECK_NEUTRAL,
    anim: A.hip_90_90,
  },
  {
    id: 'pails_90_90', name: '90/90 PAILs/RAILs', cat: 'mobilnost', joints: ['kuk'], load: 'none', mode: 'pails', perSide: true,
    goal: 'Trajno povećava opseg vanjske rotacije kuka — snaga na kraju opsega.',
    steps: ['90/90 položaj, nagni se iznad prednje potkoljenice do ugodnog istezanja (PASIVNO).', 'PAILs: utisni prednje koljeno/potkoljenicu u pod — postupno do jače sile.', 'RAILs: pokušaj podići koljeno od poda, a da se ne pomakneš.', 'Opusti i spusti se malo dublje.'],
    cues: ['Radi samo kad si zagrijan (poslije treninga)', 'Postupno povećavaj silu', 'Diši'],
    mistakes: ['Nagla sila', 'Rotacija trupa'],
    neck: NECK_NEUTRAL,
    anim: A.pails_90_90,
  },
  {
    id: 'pails_hip_flexor', name: 'Fleksor kuka PAILs/RAILs (poluklečeći)', cat: 'mobilnost', joints: ['kuk', 'trup'], load: 'none', mode: 'pails', perSide: true,
    goal: 'Otvara prednji kuk — protuotrov za sjedenje i duge smjene.',
    steps: ['Poluklečeći, stražnje koljeno na prostirci.', 'Stisni gluteus stražnje noge, zdjelica "ispod sebe", lagano naprijed (PASIVNO).', 'PAILs: zamišljeno vuci stražnje koljeno prema naprijed u pod.', 'RAILs: pokušaj podići stražnje koljeno prema naprijed bez pomaka.'],
    cues: ['Rebra dolje', 'Ne izvijaj križa'],
    mistakes: ['Izvijanje u križima umjesto otvaranja kuka'],
    neck: NECK_NEUTRAL,
    anim: A.pails_hip_flexor,
  },
  {
    id: 'pails_hamstring', name: 'Stražnja loža PAILs/RAILs (s trakom)', cat: 'mobilnost', joints: ['stražnja loža', 'kuk'], load: 'band', mode: 'pails', perSide: true,
    goal: 'Opseg i snaga stražnje lože na kraju opsega.',
    steps: ['Lezi, traka oko stopala, noga gore (PASIVNO, ugodno istezanje).', 'PAILs: guraj petu u traku prema podu.', 'RAILs: bez trake/olabavi — povuci nogu još bliže sebi.', 'Opusti, primi traku i podigni malo više.'],
    cues: ['Druga noga ispružena na podu', 'Koljeno ravno'],
    mistakes: ['Podizanje glave'],
    neck: 'Glava ostaje na podu.',
    anim: A.pails_hamstring,
  },
  {
    id: 'ankle_cars', name: 'CARs gležnja', cat: 'mobilnost', joints: ['gležanj', 'stopalo'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Gležanj spreman za doskoke i dugo stajanje.',
    steps: ['Sjedni, podigni nogu.', 'Polako crtaj najveći mogući krug stopalom.', 'Potkoljenica se ne miče.'],
    cues: ['Sporo', 'Puni opseg'],
    mistakes: ['Pokret iz koljena'],
    anim: A.ankle_cars,
  },
  {
    id: 'legs_up_wall', name: 'Noge uza zid + disanje (limfa)', cat: 'oporavak', joints: ['gležanj', 'trup'], load: 'none', mode: 'time',
    goal: 'Drenaža nogu nakon smjene ili utakmice + smirivanje živčanog sustava.',
    steps: ['Lezi, stražnjica blizu zida, noge gore uza zid.', 'Ruke na trbuhu.', 'Sporo disanje: udah 4 s, izdah 6–8 s.'],
    cues: ['Potpuno opušteno', 'Izdah dulji'],
    mistakes: [],
    neck: 'Tanak jastuk ispod glave po potrebi.',
    anim: A.legs_up_wall,
  },
  {
    id: 'ankle_pumps', name: 'Pumpanje gležnjevima', cat: 'oporavak', joints: ['gležanj'], load: 'none', mode: 'time',
    goal: 'Mišićna pumpa — vraća tekućinu iz nogu (limfa, oteknuće).',
    steps: ['Noge gore (uza zid ili na klupi).', 'Prsti prema sebi pa od sebe — ritmično.'],
    cues: ['Puni opseg', 'Ritam ~1 s'],
    mistakes: [],
    anim: A.ankle_pumps,
  },
  {
    id: 'roll_calves', name: 'Roler — listovi', cat: 'oporavak', joints: ['gležanj', 'stopalo'], load: 'none', mode: 'time', perSide: true,
    goal: 'Opušta listove nakon stajanja/trčanja.',
    steps: ['Sjedni, list na roleru.', 'Podigni kukove, polako kotrljaj od pete do koljena.', 'Na bolnoj točki zadrži 10 s i kruži stopalom.'],
    cues: ['Sporo', 'Bol ≤ 5/10'],
    mistakes: ['Prebrzo kotrljanje'],
    anim: A.roll_calves,
  },
  {
    id: 'roll_quads', name: 'Roler — prednja loža', cat: 'oporavak', joints: ['koljeno', 'kuk'], load: 'none', mode: 'time', perSide: true,
    goal: 'Opušta kvadricepse i prednji kuk.',
    steps: ['Na podlakticama, roler ispod bedra.', 'Polako kotrljaj od kuka do iznad koljena.'],
    cues: ['Trbuh čvrsto', 'Sporo'],
    mistakes: ['Propadanje u križima'],
    neck: 'Pogled u pod, ne gledaj naprijed.',
    anim: A.roll_quads,
  },
  {
    id: 'roll_tspine', name: 'Roler — prsni dio', cat: 'oporavak', joints: ['prsni dio'], load: 'none', mode: 'time',
    goal: 'Ekstenzija prsnog dijela — manje opterećenja na vratu u svakodnevici.',
    steps: ['Roler poprečno ispod lopatica, ruke drže glavu.', 'Kukovi na podu, lagano se izvij preko rolera.', 'Pomakni roler malo gore/dolje (samo prsni dio!).'],
    cues: ['Ruke nose težinu glave', 'Izdah pri izvijanju'],
    mistakes: ['Roler ispod vrata ili križa'],
    neck: 'Ruke drže glavu — vrat ne smije visjeti unatrag. Ako vrat reagira, preskoči ovu vježbu.',
    anim: A.roll_tspine,
  },
  {
    id: 'wgs', name: 'Najbolje istezanje svijeta', cat: 'aktivacija', joints: ['kuk', 'prsni dio', 'gležanj'], load: 'none', mode: 'reps', perSide: true,
    goal: 'Jedna vježba koja zagrije kukove, prsni dio i gležnjeve.',
    steps: ['Iskorak, suprotna ruka na pod.', 'Lakat iste strane prema unutarnjoj strani stopala.', 'Rotiraj i ispruži ruku prema stropu.'],
    cues: ['Dinamično, 2–3 s po poziciji', 'Stražnja noga aktivna'],
    mistakes: ['Kuk propada'],
    neck: 'Glava prati ruku samo koliko je ugodno.',
    anim: A.wgs,
  },
  {
    id: 'wall_slides', name: 'Klizanje uz zid', cat: 'mobilnost', joints: ['lopatice', 'rame', 'prsni dio'], load: 'none', mode: 'reps',
    goal: 'Donji trapez i pokretljivost lopatica — rasterećuje gornji trapez/vrat.',
    steps: ['Leđa uza zid, podlaktice na zidu ("W").', 'Klizi rukama gore u "Y" bez slijeganja ramena.', 'Vrati u "W" povlačeći laktove dolje.'],
    cues: ['Rebra dolje', 'Vrat dug'],
    mistakes: ['Slijeganje ramenima', 'Izvijanje leđa'],
    neck: 'Idi gore samo do granice bez napetosti u vratu.',
    anim: A.wall_slides,
  },
  {
    id: 'childs_pose', name: 'Dječji položaj + disanje u leđa', cat: 'oporavak', joints: ['prsni dio', 'kuk', 'trup'], load: 'none', mode: 'time',
    goal: 'Opušta leđa i širi stražnja rebra — završetak dana.',
    steps: ['Kleči, sjedni na pete, ruke naprijed.', 'Čelo na podlogu ili jastuk.', 'Diši "u leđa" — osjeti kako se šire.'],
    cues: ['Dugi izdah'],
    mistakes: [],
    neck: 'Čelo na jastuku ako vrat osjeti pritisak.',
    anim: A.childs_pose,
  },
  // ---- u krevetu (jutarnja / popodnevna rutina) ----
  {
    id: 'bed_legs_wall', name: 'Noge uza zid — u krevetu', cat: 'oporavak', joints: ['kuk', 'trup', 'gležanj'], load: 'none', mode: 'time',
    goal: 'Budi tijelo bez napora (ujutro) ili spušta oteklinu iz nogu nakon smjene.',
    steps: ['Lezi poprijeko na krevet, stražnjica što bliže zidu.', 'Ispruži noge gore uza zid, koljena mekana.', 'Ruke na trbuhu: udah na nos 4 s, izdah 6–8 s.'],
    cues: ['Potpuno opušteno', 'Izdah dulji od udaha'],
    mistakes: ['Guranje stražnjice na silu do zida — par cm dalje je OK'],
    neck: 'Tanak jastuk ispod glave, brada lagano uvučena — vrat ništa ne radi.',
    anim: A.legs_up_wall,
  },
  {
    id: 'bed_straddle', name: 'Raširene noge uza zid (aduktori)', cat: 'istezanje', joints: ['aduktori', 'kuk'], load: 'none', mode: 'time',
    goal: 'Polako otvara aduktore i kukove — golmanski raskorak bez opterećenja.',
    steps: ['Iz položaja nogu uza zid pusti noge da polako kliznu u širinu (V).', 'Težina nogu radi istezanje — ne guraj rukama.', 'Na zadnjih 15 s lagano stisni pete prema zidu 5 s pa opusti (dublje).'],
    cues: ['Samo blago vučenje, bez boli', 'Dugi izdasi'],
    mistakes: ['Previše široko odmah — kreni uže i pusti da gravitacija radi'],
    neck: 'Glava na jastuku, ramena opuštena.',
    anim: A.legs_up_wall,
  },
  {
    id: 'bed_butterfly', name: 'Leptir na leđima (uza zid)', cat: 'istezanje', joints: ['aduktori', 'kuk'], load: 'none', mode: 'time',
    goal: 'Unutarnja strana bedara i prepone — nježnije od sjedećeg leptira, leđa i vrat se odmaraju.',
    steps: ['Lezi, noge uza zid pa savij koljena: tabani zajedno, rubovi stopala na zidu.', 'Koljena pusti da padaju van (može i ruke lagano na unutarnju stranu bedara).', 'Bez zida: isto, tabani zajedno na krevetu.'],
    cues: ['Križa ostaje na krevetu', 'Pusti, nemoj tiskati'],
    mistakes: ['Pritiskanje koljena rukama na silu'],
    neck: 'Glava na jastuku.',
    anim: A.legs_up_wall,
  },
];

for (const e of EXERCISES2) if (e.id === 'hamstring_strap') e.anim = A.pails_hamstring;
EXERCISES.push(...EXERCISES2);

export const EX: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
