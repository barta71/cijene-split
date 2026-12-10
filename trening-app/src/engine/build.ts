import { EX } from '../data/exercises';
import type { Item, Template } from '../data/sessions';
import type { ExState, SessionLog, Settings } from '../db';

export type Variant = 'full' | 'short' | 'min';

export type Step =
  | { k: 'set'; exId: string; set: number; sets: number; side?: 'L' | 'D'; reps: [number, number]; kg?: number; variant?: number; rir: string; log: boolean; note?: string; idx: number }
  | { k: 'timed'; exId: string; set: number; sets: number; side?: 'L' | 'D'; sec: number; phase?: string; phaseHint?: string; cues?: string[]; idx: number; log: boolean; variant?: number }
  | { k: 'rest'; sec: number; next: string; idx: number; round?: string };

export interface BuildOpts { variant: Variant; energy: number }

export const VARIANT_LABEL: Record<Variant, string> = { full: 'Puna', short: 'Kratka', min: 'Minimalna' };

/** Prilagodi listu vježbi prema vremenu i energiji. */
export function adapt(t: Template, o: BuildOpts): Item[] {
  let items = t.items.map((i) => ({ ...i }));
  const isTimeBased = t.kind !== 'snaga' && t.kind !== 'utakmica';
  if (isTimeBased) {
    if (o.variant === 'short') items = items.map((i) => ({ ...i, sec: i.sec ? Math.round(i.sec * 0.6) : i.sec }));
    if (o.variant === 'min') items = items.slice(0, Math.max(3, Math.ceil(items.length / 2))).map((i) => ({ ...i, sec: i.sec ? Math.round(i.sec * 0.5) : i.sec }));
    return items;
  }
  if (items.some((i) => i.g)) return adaptCircuit(items, o);
  const warm = items.filter((i) => i.role === 'warm');
  const mob = items.filter((i) => i.role === 'mob');
  const main = items.filter((i) => i.role === 'main');
  const acc = items.filter((i) => i.role === 'acc');
  const core = items.filter((i) => i.role === 'core');
  const fin = items.filter((i) => i.role === 'fin');
  const addons = fin.filter((i) => i.addon);
  // redoslijed: zagrijavanje → mobilnost → glavni dio → istezanje
  if (o.variant === 'short') items = [...warm.slice(0, 3), ...mob, ...main.slice(0, 3), ...acc.slice(0, 1), ...core.slice(0, 1), ...addons];
  else if (o.variant === 'min') items = [...warm.slice(0, 2), ...mob, ...main.slice(0, 2).map((i) => ({ ...i, sets: Math.min(i.sets ?? 1, 2) })), ...core.slice(0, 1).map((i) => ({ ...i, sets: 1 })), ...addons];
  else items = [...warm, ...mob, ...main, ...acc, ...core, ...fin];
  if (o.energy <= 2) {
    items = items.filter((i) => !i.jump).map((i) => (i.role === 'warm' || i.role === 'mob' || i.addon ? i : { ...i, sets: Math.max(1, (i.sets ?? 1) - 1), rest: (i.rest ?? 90) + 15 }));
  }
  return items;
}

function setRounds(items: Item[], f: (r: number) => number) {
  const first = items.find((i) => i.g);
  if (first) first.rounds = Math.max(1, f(first.rounds ?? 3));
}

/** Kružni trening: kraće = manje krugova, ne manje vježbi. */
function adaptCircuit(items: Item[], o: BuildOpts): Item[] {
  const warm = items.filter((i) => i.role === 'warm');
  const mob = items.filter((i) => !i.g && i.role === 'mob');
  let circ = items.filter((i) => i.g);
  const fin = items.filter((i) => !i.g && i.role === 'fin');
  let out: Item[];
  if (o.variant === 'short') {
    out = [...warm.slice(0, 4), ...mob, ...circ, ...fin.filter((f) => EX[f.ex]?.mode === 'pails' || f.addon)];
    setRounds(out, (r) => Math.max(2, r - 1));
  } else if (o.variant === 'min') {
    circ = circ.slice(0, 4);
    out = [...warm.slice(0, 2), ...mob, ...circ, ...fin.filter((f) => f.addon)];
    setRounds(out, () => 2);
  } else out = [...warm, ...mob, ...circ, ...fin];
  if (o.energy <= 2) {
    out = out.filter((i) => !i.jump);
    if (!out.some((i) => i.rounds)) { const f = out.find((i) => i.g); if (f) { const orig = items.find((i) => i.g)!; f.rounds = orig.rounds; f.groupRest = orig.groupRest; } }
    setRounds(out, (r) => Math.max(2, r - 1));
    const f = out.find((i) => i.g); if (f) f.groupRest = (f.groupRest ?? 60) + 20;
    out = out.map((i) => (i.g ? { ...i, rest: (i.rest ?? 15) + 10 } : i));
  }
  return out;
}

const sides = (perSide?: boolean): ('L' | 'D' | undefined)[] => (perSide ? ['L', 'D'] : [undefined]);

/** Odmor prema postavci (Settings.restPct, % od zadanog), zaokruženo na 5 s. */
export const restSec = (sec: number, s: Settings) => (sec <= 0 ? 0 : Math.max(5, Math.round((sec * (s.restPct ?? 100)) / 100 / 5) * 5));

export function buildSteps(items: Item[], s: Settings, st: Record<string, ExState>, energy: number): Step[] {
  return buildRaw(items, s, st, energy).map((x) => (x.k === 'rest' ? { ...x, sec: restSec(x.sec, s) } : x));
}

function buildRaw(items: Item[], s: Settings, st: Record<string, ExState>, energy: number): Step[] {
  const out: Step[] = [];
  const rir = energy <= 2 ? '2–3' : '1–2';
  const done = new Set<number>();
  items.forEach((it, idx) => {
    if (done.has(idx)) return;
    const ex = EX[it.ex];
    if (!ex) return;
    if (it.g) {
      const grp: number[] = [];
      for (let j = idx; j < items.length && items[j].g === it.g; j++) { grp.push(j); done.add(j); }
      const rounds = it.rounds ?? 3;
      const gRest = it.groupRest ?? 60;
      for (let r = 1; r <= rounds; r++) {
        grp.forEach((j, gi) => {
          const gt = items[j]; const gx = EX[gt.ex]; if (!gx) return;
          const state = st[gt.ex];
          const variant = state?.variant ?? gt.v;
          const log = gt.log ?? (gt.role !== 'warm' && gt.role !== 'fin');
          for (const side of sides(gx.perSide)) {
            if (gt.sec) out.push({ k: 'timed', exId: gt.ex, set: r, sets: rounds, side, sec: gt.sec, idx: j, log, variant });
            else out.push({ k: 'set', exId: gt.ex, set: r, sets: rounds, side, reps: gt.reps ?? [10, 15], kg: state?.kg ?? gt.kg ?? defaultKg(gx.load, s), variant, rir, log, idx: j, note: `Krug ${r}/${rounds}` });
          }
          const lastInGrp = gi === grp.length - 1;
          const afterIdx = grp[grp.length - 1] + 1;
          if (!lastInGrp) out.push({ k: 'rest', sec: gt.rest ?? 15, next: EX[items[grp[gi + 1]].ex]?.name ?? '', idx: j, round: `Krug ${r}/${rounds}` });
          else if (r < rounds) out.push({ k: 'rest', sec: gRest, next: `${EX[items[grp[0]].ex]?.name} · krug ${r + 1}/${rounds}`, idx: j, round: `Krug ${r} gotov 💪` });
          else if (afterIdx < items.length) out.push({ k: 'rest', sec: Math.round(gRest * 0.75), next: EX[items[afterIdx].ex]?.name ?? '', idx: j, round: 'Krug gotov 💪' });
        });
      }
      return;
    }
    const sets = it.sets ?? 1;
    const state = st[it.ex];
    const variant = state?.variant ?? it.v;
    const isStrength = it.role === 'main' || it.role === 'acc' || it.role === 'core';
    const log = it.log ?? isStrength;
    const defRest = it.rest ?? (it.role === 'main' ? s.restMain : it.role === 'acc' ? s.restAcc : it.role === 'core' ? 30 : 0);
    if (ex.mode === 'pails') {
      for (const side of sides(ex.perSide)) {
        out.push({ k: 'timed', exId: it.ex, set: 1, sets: 1, side, sec: s.passiveSec, phase: 'Pasivno', phaseHint: 'Uđi u ugodno istezanje i opusti se. Diši.', idx, log: false });
        for (let r = 1; r <= 2; r++) {
          out.push({ k: 'timed', exId: it.ex, set: r, sets: 2, side, sec: 10, phase: 'PAILs', phaseHint: 'Postupno pritisni U pod/otpor: 20–30% → 50% → 80%. Ne mičeš se.', idx, log: false });
          out.push({ k: 'timed', exId: it.ex, set: r, sets: 2, side, sec: 10, phase: 'RAILs', phaseHint: 'Sad suprotno: aktivno pokušaj ići DUBLJE/podići — bez pomoći ruku.', idx, log: false });
          out.push({ k: 'timed', exId: it.ex, set: r, sets: 2, side, sec: 15, phase: 'Opusti', phaseHint: 'Opusti, izdahni i spusti se malo dublje.', idx, log: false });
        }
      }
      return;
    }
    for (let n = 1; n <= sets; n++) {
      for (const side of sides(ex.perSide)) {
        if (it.sec) out.push({ k: 'timed', exId: it.ex, set: n, sets, side, sec: it.sec, idx, log, variant });
        else out.push({ k: 'set', exId: it.ex, set: n, sets, side, reps: it.reps ?? [8, 12], kg: state?.kg ?? it.kg ?? defaultKg(ex.load, s), variant, rir, log, idx });
      }
      const nextLabel = n < sets ? `${ex.name} · serija ${n + 1}` : items[idx + 1] ? EX[items[idx + 1].ex]?.name ?? '' : 'Kraj';
      if (defRest > 0 && (n < sets || isStrength) && idx < items.length - 1) out.push({ k: 'rest', sec: defRest, next: nextLabel, idx });
    }
  });
  return out;
}

function defaultKg(load: string, s: Settings) {
  if (load === 'kb') return s.kbKg;
  if (load === 'bar') return s.barKg;
  if (load === 'db') return Math.min(10, s.dbMaxKg);
  return undefined;
}

export function estimateMin(items: Item[], s: Settings): number {
  let sec = 0;
  let rounds = 1;
  const R = (x: number) => restSec(x, s);
  for (const it of items) {
    const ex = EX[it.ex]; if (!ex) continue;
    if (it.g) {
      if (it.rounds) { rounds = it.rounds; sec += (rounds - 1) * R(it.groupRest ?? 60); }
      const work = it.sec ?? (it.reps?.[1] ?? 12) * 2.5;
      sec += rounds * ((ex.perSide ? 2 : 1) * work + R(it.rest ?? 15) + 5);
      continue;
    }
    const sides = ex.perSide ? 2 : 1;
    const sets = it.sets ?? 1;
    if (ex.mode === 'pails') { sec += sides * (s.passiveSec + 2 * 35) + 20; continue; }
    const work = it.sec ?? ((it.reps?.[1] ?? 10) * (ex.mode === 'reps' && it.role !== 'warm' && it.role !== 'mob' ? 4 : 3));
    const rest = R(it.rest ?? (it.role === 'main' ? s.restMain : it.role === 'acc' ? s.restAcc : it.role === 'core' ? 30 : 0));
    sec += sets * sides * (work + 8) + Math.max(0, sets - (it.role === 'warm' || it.role === 'mob' ? 1 : 0)) * rest + 15;
  }
  return Math.max(3, Math.round(sec / 60));
}

/** Prijedlog tereta/varijante za sljedeći put — dvostruka progresija. */
export function progress(exId: string, sets: SessionLog['sets'], reps: [number, number] | undefined, cur: ExState | undefined, s: Settings): ExState | null {
  const ex = EX[exId];
  const my = sets.filter((x) => x.exId === exId && (x.reps !== undefined || x.sec !== undefined));
  if (!ex || !my.length) return null;
  const variant = my[0].variant ?? cur?.variant ?? 0;
  const kg = my[0].kg ?? cur?.kg;
  const maxV = (ex.variants?.length ?? 1) - 1;
  const [lo, hi] = reps ?? [8, 12];
  const allTop = my.every((x) => (x.reps ?? 0) >= hi && (x.rir ?? 2) >= 1);
  const anyFail = my.some((x) => x.reps !== undefined && x.reps < lo);
  let next: ExState = { ...cur, exId, kg, variant, updated: Date.now() };
  if (my[0].sec !== undefined) {
    // vremenske vježbe: ako je odrađeno cijelo vrijeme 2× zaredom → sljedeća varijanta
    const prevOk = cur?.okCount ?? 0;
    const ok = my.every((x) => (x.sec ?? 0) >= 1);
    const okCount = ok ? prevOk + 1 : 0;
    if (okCount >= 2 && variant < maxV) return { ...next, variant: variant + 1, okCount: 0 };
    return { ...next, okCount };
  }
  if (allTop) {
    if (ex.load === 'db' && kg !== undefined && kg + s.dbStep <= s.dbMaxKg) next.kg = +(kg + s.dbStep).toFixed(1);
    else if (ex.load === 'bar' && kg !== undefined && variant >= maxV) next.kg = +(kg + 2.5).toFixed(1);
    else if (variant < maxV) next.variant = variant + 1;
  } else if (anyFail && my.filter((x) => (x.reps ?? 99) < lo).length >= 2) {
    if ((ex.load === 'db' || ex.load === 'bar') && kg !== undefined && kg - s.dbStep > 0) next.kg = +(kg - s.dbStep).toFixed(1);
    else if (variant > 0) next.variant = variant - 1;
  }
  return next;
}
