import { db, type ExState, type Settings } from '../db';
import { EX } from '../data/exercises';
import type { Item } from '../data/sessions';

/**
 * „Ljestve opterećenja“ — 4 stupnja progresije prije nego dižeš kilažu (max bučica 15 kg):
 * 1 Volumen → 2 Tempo (spuštanje 3–4 s) → 3 Pauza (2 s u najtežoj točki) → 4 Poluga / kilaža (+1 kg ili teža varijanta).
 */
export const LEVELS = [
  { n: 1, name: 'Volumen', short: 'Ponavljanja' },
  { n: 2, name: 'Tempo', short: 'Spuštanje 3–4 s' },
  { n: 3, name: 'Pauza', short: '2 s pauza' },
  { n: 4, name: 'Poluga / kg', short: '+1 kg ili teže' },
] as const;

/** kako se penje 4. stupanj: kg = bučica (+1 kg do 15), var = teža varijanta */
type Meta = { up: 'kg' | 'var'; pauseAt: string; timed?: string[] };
const META: Record<string, Meta> = {
  goblet_squat: { up: 'kg', pauseAt: 'dno čučnja' },
  pushup: { up: 'var', pauseAt: 'prsa šaku od poda' },
  db_row: { up: 'kg', pauseAt: 'bučica uz kuk' },
  copenhagen: {
    up: 'var', pauseAt: '',
    timed: ['Produlji izdržaj 20 → 40 s po strani', 'Spori ulaz: 3 s podizanje kukova, pa izdržaj', '3 × podizanje donje noge prema klupi + 2 s pauza gore', 'Teža poluga: stopalo na klupi umjesto koljena'],
  },
  sl_rdl: { up: 'kg', pauseAt: 'dno, leđa ravna, istegnuta loža' },
  diamond_pushup: { up: 'var', pauseAt: 'prsa uz šake' },
  band_face_pull: { up: 'var', pauseAt: 'traka uz bradu, laktovi van' },
  loaded_bridge: { up: 'kg', pauseAt: 'kukovi gore, gluteus stisnut' },
  back_ext_floor: { up: 'var', pauseAt: 'prsa gore, brada uvučena' },
  elbow_press: {
    up: 'var', pauseAt: '',
    timed: ['Više ponavljanja: 6 → 10 guranja po 5 s', 'Sporije: 3 s postupno pojačavaj pritisak', 'Dulje držanje: 8–10 s maksimalnog pritiska', 'Teža varijanta: ruke u „Y“ ili leđnjaci u „W“'],
  },
  // ---- Krugovi (vlastita težina) ----
  air_squat: { up: 'var', pauseAt: 'dno čučnja' },
  sl_glute_bridge: { up: 'var', pauseAt: 'kukovi gore, gluteus stisnut' },
  towel_row: { up: 'var', pauseAt: 'prsa prema ručniku, lopatice stisnute' },
  reverse_lunge: { up: 'kg', pauseAt: 'stražnje koljeno tik iznad poda' },
  step_up: { up: 'var', pauseAt: 'gore na klupi, kuk ispružen' },
  bench_dip: { up: 'var', pauseAt: 'dno, ramena dolje od ušiju' },
  prone_ytw: { up: 'var', pauseAt: 'ruke gore, lopatice stisnute' },
  reverse_crunch: { up: 'var', pauseAt: 'kukovi podignuti s poda' },
  cossack: { up: 'var', pauseAt: 'dno bočnog čučnja' },
  dead_bug: { up: 'var', pauseAt: 'ruka i noga ispružene, donja leđa na podu' },
  plank: { up: 'var', pauseAt: '', timed: ['Produlji izdržaj 30 → 60 s', 'Jače: stisni gluteus i trbuh 100 %, diši kroz nos', 'Podizanje ruke ili noge 2 s, naizmjence', 'Teža varijanta'] },
  side_plank: { up: 'var', pauseAt: '', timed: ['Produlji izdržaj 20 → 45 s po strani', 'Kukovi više, gluteus stisnut cijelo vrijeme', 'Podizanje gornje noge 2 s', 'Teža varijanta'] },
  shoulder_taps: { up: 'var', pauseAt: '', timed: ['Produlji 30 → 45 s', 'Sporije, kukovi se ne ljuljaju', 'Stopala uža', 'Teža varijanta'] },
  // ---- S opremom ----
  bench_press: { up: 'kg', pauseAt: 'šipka dva prsta iznad prsa' },
  split_squat: { up: 'kg', pauseAt: 'dno, stražnje koljeno blizu poda' },
  hip_thrust: { up: 'var', pauseAt: 'kukovi gore, gluteus stisnut' },
  kb_swing: { up: 'var', pauseAt: 'vrh zamaha, gluteus stisnut' },
  band_row: { up: 'var', pauseAt: 'laktovi iza tijela' },
  db_bench_1arm: { up: 'kg', pauseAt: 'bučica uz prsa' },
  band_pullapart: { up: 'var', pauseAt: 'traka uz prsa' },
  ham_curl_towel: { up: 'var', pauseAt: 'pete uz gluteus' },
  suitcase_carry: { up: 'var', pauseAt: '', timed: ['Produlji nošenje 30 → 45 s', 'Sporije hodanje, ramena ravna', 'Svakih 5 koraka 2 s na jednoj nozi', 'Teža girja ili bučica'] },
};
export const hasLadder = (exId: string) => !!META[exId];

export const TEMPO = ['2-0-1', '4-0-1', '3-2-1', '3-1-1'];

export function levelText(exId: string, lvl: number, it: Pick<Item, 'reps' | 'sec'>, s: Pick<Settings, 'dbMaxKg' | 'dbStep'>, kg?: number, nextVariant?: string): string {
  const m = META[exId];
  if (!m) return '';
  if (m.timed) return m.timed[lvl - 1];
  const [lo, hi] = it.reps ?? [8, 15];
  switch (lvl) {
    case 1: return `Dodaj ponavljanja: ${lo} → ${hi}. Kad uđe ${hi} čisto, idi na tempo.`;
    case 2: return `Spuštaj 3–4 s (tempo ${TEMPO[1]}). Opet ciljaj ${hi} ponavljanja.`;
    case 3: return `2 s mrtve pauze: ${m.pauseAt}. Bez odbijanja.`;
    default:
      if (m.up === 'kg') {
        const k = kg ?? 12;
        return k + s.dbStep <= s.dbMaxKg ? `Uteg +${s.dbStep} kg → ${k + s.dbStep} kg, ponavljanja natrag na ${lo}.` : `Na ${s.dbMaxKg} kg si — prijeđi na težu varijantu${nextVariant ? ': ' + nextVariant : ''}.`;
      }
      return nextVariant ? `Teža varijanta: ${nextVariant}, ponavljanja natrag na ${lo}.` : 'Na vrhu ljestvice — dodaj 2. radnu seriju.';
  }
}

/** Badge: „RIR 0-1 • 1 serija • Tempo 3-1-1“ */
export function badge(exId: string, lvl: number, it: Pick<Item, 'sets' | 'sec'>): string {
  const sets = it.sets ?? 1;
  const ser = sets === 1 ? '1 serija' : `1–${sets} serije`;
  const t = META[exId]?.timed ? (it.sec ? `${it.sec} s` : 'izometrija') : `Tempo ${TEMPO[lvl - 1]}`;
  return `RIR 0-1 • ${ser} • ${t}`;
}

async function cur(exId: string, it: Pick<Item, 'v' | 'kg'>): Promise<ExState> {
  return (await db.exstate.get(exId)) ?? { exId, variant: it.v ?? 0, kg: it.kg, updated: 0 };
}

export async function setLevel(exId: string, it: Pick<Item, 'v' | 'kg'>, lvl: number) {
  const c = await cur(exId, it);
  await db.exstate.put({ ...c, lvl: Math.max(1, Math.min(4, lvl)), updated: Date.now() });
}

export async function shiftVariant(exId: string, it: Pick<Item, 'v' | 'kg'>, d: number) {
  const c = await cur(exId, it);
  const max = (EX[exId]?.variants?.length ?? 1) - 1;
  const v = Math.max(0, Math.min(max, c.variant + d));
  await db.exstate.put({ ...c, variant: v, updated: Date.now() });
}

/** „Svladao sam stupanj“: penje na sljedeći; s 4. stupnja → +1 kg (ili teža varijanta) i natrag na 1. */
export async function levelUp(exId: string, it: Pick<Item, 'v' | 'kg'>, s: Pick<Settings, 'dbMaxKg' | 'dbStep'>): Promise<string> {
  const c = await cur(exId, it);
  const lvl = c.lvl ?? 1;
  if (lvl < 4) { await db.exstate.put({ ...c, lvl: lvl + 1, updated: Date.now() }); return `Stupanj ${lvl + 1}: ${LEVELS[lvl].name}`; }
  const m = META[exId];
  const max = (EX[exId]?.variants?.length ?? 1) - 1;
  const kg = c.kg ?? it.kg ?? 12;
  if (m?.up === 'kg' && kg + s.dbStep <= s.dbMaxKg) {
    await db.exstate.put({ ...c, kg: +(kg + s.dbStep).toFixed(1), lvl: 1, updated: Date.now() });
    return `+${s.dbStep} kg → ${+(kg + s.dbStep).toFixed(1)} kg · natrag na stupanj 1`;
  }
  if (c.variant < max) {
    await db.exstate.put({ ...c, variant: c.variant + 1, lvl: 1, updated: Date.now() });
    return `Teža varijanta: ${EX[exId].variants![c.variant + 1]}`;
  }
  return 'Na vrhu ljestvice — dodaj 2. radnu seriju 💪';
}
