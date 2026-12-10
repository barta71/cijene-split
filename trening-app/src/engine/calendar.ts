import { db, useLive, type CalEvent, type DayPlan, type DayType, type EvType, type Settings, type Shift } from '../db';
import { addDays } from '../lib/util';

export const EV_META: Record<EvType, { l: string; e: string; c: string }> = {
  posao: { l: 'Posao / smjena', e: '💼', c: '#f59e0b' },
  faks: { l: 'Faks', e: '🎓', c: '#eab308' },
  ucenje: { l: 'Učenje', e: '📚', c: '#60a5fa' },
  trening: { l: 'Trening', e: '🏋️', c: '#14b8a6' },
  sport: { l: 'Termin', e: '🏓', c: '#22c55e' },
  utakmica: { l: 'Utakmica', e: '⚽', c: '#ef4444' },
  obaveza: { l: 'Obaveza', e: '📌', c: '#a78bfa' },
  osobno: { l: 'Osobno / obitelj', e: '🏠', c: '#ec4899' },
  ostalo: { l: 'Ostalo', e: '•', c: '#94a3b8' },
};

export const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return h * 60 + (m || 0); };
export const fromMin = (m: number) => { m = Math.max(0, Math.min(1440, Math.round(m))); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const evDur = (e: CalEvent) => { const a = toMin(e.start), b = toMin(e.end); return (b <= a ? b + 1440 : b) - a; };

/** Svi događaji u rasponu, grupirani po datumu (uključuje i dan prije zbog događaja preko ponoći). */
export function useEvents(from: string, to: string) {
  const arr = useLive(() => db.events.where('date').between(addDays(from, -1), to, true, true).toArray(), [from, to], [] as CalEvent[]);
  const m: Record<string, CalEvent[]> = {};
  for (const e of arr) (m[e.date] ??= []).push(e);
  for (const k in m) m[k].sort((a, b) => a.start.localeCompare(b.start));
  return m;
}

type Iv = [number, number];

/** Zauzeti intervali dana (min od ponoći), s odmakom oko događaja. */
export function busy(date: string, ev: Record<string, CalEvent[]>): { iv: Iv; e: CalEvent }[] {
  const out: { iv: Iv; e: CalEvent }[] = [];
  for (const e of ev[date] ?? []) {
    const a = toMin(e.start); const b = a + evDur(e);
    out.push({ iv: [a, Math.min(b, 1440)], e });
  }
  for (const e of ev[addDays(date, -1)] ?? []) {
    const a = toMin(e.start); const b = a + evDur(e);
    if (b > 1440) out.push({ iv: [0, b - 1440], e });
  }
  return out;
}

/** Slobodni prozori između buđenja i spavanja. */
export function freeSlots(date: string, ev: Record<string, CalEvent[]>, s: Settings): Iv[] {
  const wake = toMin(s.wake ?? '07:00');
  let sleep = toMin(s.sleep ?? '23:00'); if (sleep <= wake) sleep = 1440;
  const bs = busy(date, ev).map(({ iv, e }) => [iv[0] - 20, iv[1] + (e.type === 'posao' ? 45 : e.type === 'sport' || e.type === 'utakmica' ? 30 : 15)] as Iv);
  bs.sort((a, b) => a[0] - b[0]);
  const free: Iv[] = [];
  let cur = wake + 20;
  for (const [a, b] of bs) {
    if (a > cur) free.push([cur, Math.min(a, sleep - 60)]);
    cur = Math.max(cur, b);
  }
  if (cur < sleep - 60) free.push([cur, sleep - 60]);
  return free.filter(([a, b]) => b - a >= 10);
}

export const fmtIv = ([a, b]: Iv) => `${fromMin(a)}–${fromMin(b)}`;

/** Najbolji termin za trening od `need` minuta. Preferira poslijepodne/predvečer i ne neposredno prije sporta. */
/** Trening koji je korisnik sam stavio u kalendar (događaj tipa 'trening') — ima prednost pred prijedlogom. */
export function plannedTrain(date: string, ev: Record<string, CalEvent[]>): Iv | null {
  const e = (ev[date] ?? []).filter((x) => x.type === 'trening').sort((a, b) => a.start.localeCompare(b.start))[0];
  return e ? [toMin(e.start), toMin(e.start) + evDur(e)] : null;
}
export function suggestSlot(date: string, ev: Record<string, CalEvent[]>, s: Settings, need: number): Iv | null {
  const planned = plannedTrain(date, ev);
  if (planned) return planned;
  const free = freeSlots(date, ev, s);
  const fits = free.filter(([a, b]) => b - a >= need);
  if (!fits.length) {
    const best = free.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0];
    return best && best[1] - best[0] >= 15 ? best : null;
  }
  const sportStarts = (ev[date] ?? []).filter((e) => e.type === 'sport' || e.type === 'utakmica').map((e) => toMin(e.start));
  const cands: number[] = [];
  for (const [a, b] of fits) for (const t of [a, 10 * 60, 17 * 60, 18 * 60]) { const st = Math.max(a, t); if (st + need <= b) cands.push(st); }
  const score = (st: number) => {
    const end = st + need;
    let sc = 0;
    if (sportStarts.some((t) => t >= end && t - end < 120)) sc -= 50; // ne trening 2 h prije sporta
    if (st >= 16 * 60 && st <= 19 * 60) sc += 20;
    else if (st >= 9 * 60 && st < 16 * 60) sc += 12;
    return sc - st / 1000;
  };
  const st = cands.sort((x, y) => score(y) - score(x))[0];
  return [st, st + need];
}

/** Tip dana iz kalendara (ručni odabir ima prednost). */
export function deriveDay(date: string, ev: Record<string, CalEvent[]>, manual?: DayPlan): DayPlan {
  if (manual) return manual;
  const list = ev[date] ?? [];
  let type: DayType = 'slobodan'; let shift: Shift = null;
  if (list.some((e) => e.type === 'utakmica')) type = 'utakmica';
  else {
    const work = list.filter((e) => e.type === 'posao');
    if (work.length) {
      const h = work.reduce((a, e) => a + evDur(e), 0) / 60;
      type = h >= 9 || work.some((e) => e.heavy) ? 'teska' : 'smjena';
      const st = toMin(work[0].start);
      shift = st < 11 * 60 ? 'jutro' : 'popodne';
    } else if (list.some((e) => e.type === 'sport')) type = 'ekipa';
  }
  return { date, type, shift };
}

export function effectiveDays(from: string, to: string, ev: Record<string, CalEvent[]>, manual: Record<string, DayPlan>) {
  const out: Record<string, DayPlan> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) out[d] = deriveDay(d, ev, manual[d]);
  return out;
}

/** Dodaj isti događaj na više datuma (jedna serija). */
export async function addEventDates(e: Omit<CalEvent, 'id'>, dates: string[]) {
  const series = dates.length > 1 ? Math.random().toString(36).slice(2, 9) : undefined;
  await db.events.bulkAdd(dates.map((date) => ({ ...e, date, series })));
}

export async function addEvent(e: Omit<CalEvent, 'id'>, weeks = 1) {
  const series = weeks > 1 ? Math.random().toString(36).slice(2, 9) : undefined;
  for (let w = 0; w < weeks; w++) await db.events.add({ ...e, date: addDays(e.date, w * 7), series });
}

/** Efektivni dani + događaji za raspon (ručni tip dana ima prednost). */
export function useCalendar(from: string, to: string) {
  const ev = useEvents(from, to);
  const arr = useLive(() => db.days.where('date').between(addDays(from, -8), addDays(to, 1), true, true).toArray(), [from, to], [] as DayPlan[]);
  const manual = Object.fromEntries(arr.map((d) => [d.date, d])) as Record<string, DayPlan>;
  const days = effectiveDays(addDays(from, -8), addDays(to, 1), ev, manual);
  return { ev, days, manual };
}

/** Popodnevna smjena u petak i subotu traje sat duže (npr. 15–01). */
export function shiftTimes(date: string, which: 'J' | 'P', s: Settings): [string, string] {
  if (which === 'J') return s.shiftJ;
  const wd = new Date(`${date}T12:00`).getDay();
  const [a, b] = s.shiftP;
  return wd === 5 || wd === 6 ? [a, fromMin((toMin(b) + 60) % 1440)] : [a, b];
}
