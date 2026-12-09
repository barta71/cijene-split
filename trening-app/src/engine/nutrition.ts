import type { CalEvent, Meal, MealItem, Settings } from '../db';
import { FOOD, IDEAS, ideaTotals, type Food, type Idea } from '../data/foods';
import { addDays, ymd } from '../lib/util';
import { fromMin, toMin } from './calendar';

export const r1 = (v: number) => Math.round(v * 10) / 10;

export function itemFrom(f: Food, g = f.g): MealItem {
  return { id: f.id, n: f.n, g, p: r1(f.p * g / 100), f: r1(f.f * g / 100), k: Math.round(f.k * g / 100) };
}
/** Promijeni gramažu stavke (iz baze ako nema makronutrijenata iz Geminija, inače proporcionalno). */
export function regram(it: MealItem, g: number): MealItem {
  g = Math.max(0, Math.round(g));
  const f = it.id ? FOOD[it.id] : undefined;
  if (f && it.c === undefined && it.m === undefined) return itemFrom(f, g);
  const k = it.g > 0 ? g / it.g : 0;
  const out: MealItem = { ...it, g, p: r1(it.p * k), f: r1(it.f * k), k: Math.round(it.k * k) };
  if (it.c !== undefined) out.c = r1(it.c * k);
  if (it.m !== undefined) out.m = r1(it.m * k);
  return out;
}
export interface Totals { p: number; f: number; k: number; c: number; m: number; hasCM: boolean }
export const sumItems = (items: MealItem[]): Totals => items.reduce<Totals>((a, i) => ({ p: a.p + i.p, f: a.f + i.f, k: a.k + i.k, c: a.c + (i.c ?? 0), m: a.m + (i.m ?? 0), hasCM: a.hasCM || i.c !== undefined || i.m !== undefined }), { p: 0, f: 0, k: 0, c: 0, m: 0, hasCM: false });
export const sumMeals = (ms: Meal[]) => sumItems(ms.flatMap((m) => m.items));

export interface Targets { p: number; f: number; k: number | null; pNote: string }
export function targets(s: Settings): Targets {
  const p = s.kg > 0 ? Math.round(s.kg * s.protPerKg / 5) * 5 : 140;
  let k: number | null = null;
  if (s.kg > 0 && s.cm > 0 && s.age > 0) {
    // Mifflin-St Jeor × 1.55 (smjene na nogama + trening), −300 kcal za skidanje masti uz očuvanje mišića
    const bmr = 10 * s.kg + 6.25 * s.cm - 5 * s.age + 5;
    k = Math.round((bmr * 1.55 - 300) / 50) * 50;
  }
  return { p, f: s.fiberT, k, pNote: s.kg > 0 ? `${s.protPerKg} g × ${s.kg} kg` : 'upiši težinu za točan cilj' };
}

export interface EatWindow { start: number; end: number; why: string }
/** Prozor za jelo (minute od ponoći tog dana; end može biti > 1440). Pomiče se prema smjeni. */
export function eatWindow(date: string, ev: Record<string, CalEvent[]>, s: Settings): EatWindow {
  const len = (24 - s.fastH) * 60;
  const mk = (start: number, why: string): EatWindow => ({ start, end: start + len, why });
  if (!s.fastShift) return mk(toMin(s.eatStart), 'fiksni prozor');
  const work = (ev[date] ?? []).filter((e) => e.type === 'posao').sort((a, b) => a.start.localeCompare(b.start))[0];
  if (work) {
    const st = toMin(work.start);
    if (st < 11 * 60) return mk(Math.max(st + 60, 5 * 60), 'jutarnja smjena: jedeš od početka smjene');
    return mk(st - 4 * 60, 'popodnevna smjena: zadnji obrok na kraju smjene');
  }
  return mk(toMin(s.wake) + 60, 'slobodan dan: sat nakon buđenja');
}

export interface FastStatus { state: 'jede' | 'posti'; since: number | null; untilTs: number; label: string; sub: string; pct: number }
/** Stanje posta sada. `lastMealTs` = zadnji obrok (bilo koji dan). */
export function fastStatus(now: Date, ev: Record<string, CalEvent[]>, s: Settings, lastMealTs: number | null): FastStatus {
  const d = ymd(now);
  const mid = new Date(now); mid.setHours(0, 0, 0, 0);
  const at = (o: number, m: number) => { const x = new Date(mid); x.setDate(x.getDate() + o); x.setMinutes(m); return x.getTime(); };
  const nowMs = now.getTime();
  const wins = [-1, 0, 1].map((o) => { const dt = addDays(d, o); const w = eatWindow(dt, ev, s); return { dt, w, a: at(o, w.start), b: at(o, w.end) }; });
  const open = wins.find((x) => nowMs >= x.a && nowMs < x.b);
  const fastMs = s.fastH * 3600e3;
  const hm = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
  const clock = (ms: number) => fromMin(new Date(ms).getHours() * 60 + new Date(ms).getMinutes());
  if (open) {
    return { state: 'jede', since: lastMealTs, untilTs: open.b, label: `🍽️ Prozor za jelo otvoren`, sub: `zatvara se u ${clock(open.b)} (još ${hm(open.b - nowMs)}) · ${open.w.why}`, pct: (nowMs - open.a) / (open.b - open.a) };
  }
  const next = wins.find((x) => x.a > nowMs)!;
  const prevEnd = Math.max(...wins.filter((x) => x.b <= nowMs).map((x) => x.b), 0);
  const since = lastMealTs && lastMealTs > nowMs - 36 * 3600e3 ? lastMealTs : prevEnd || null;
  const el = since ? nowMs - since : 0;
  return { state: 'posti', since, untilTs: next.a, label: `⏳ Post · ${hm(el)}`, sub: `jelo od ${clock(next.a)} (za ${hm(next.a - nowMs)}) · ${next.w.why}`, pct: Math.min(1, el / fastMs) };
}

/** Prijedlozi koji najbolje popunjavaju ono što danas fali (bez namirnica koje ne voliš). */
export function suggestIdeas(s: Settings, eaten: { p: number; f: number }, t: Targets, n = 3): (Idea & { tot: { p: number; f: number; k: number } })[] {
  const ok = IDEAS.filter((i) => !i.items.some(([id]) => s.dislikes.includes(id)));
  const gp = Math.max(0, t.p - eaten.p), gf = Math.max(0, t.f - eaten.f);
  const h = new Date().getHours();
  return ok.map((i) => ({ ...i, tot: ideaTotals(i) }))
    .map((i) => ({ i, sc: Math.min(i.tot.p, gp) / Math.max(t.p, 1) * 2 + Math.min(i.tot.f, gf) / Math.max(t.f, 1) * 2 + (eaten.p === 0 && i.when === 'prvi obrok' ? 0.5 : 0) + (h >= 18 && i.when === 'zadnji obrok' ? 0.4 : 0) }))
    .sort((a, b) => b.sc - a.sc).slice(0, n).map((x) => x.i);
}

/** Kratki savjet prema tome što fali. */
export function nutriTip(eaten: { p: number; f: number }, t: Targets): string {
  const pp = eaten.p / t.p, ff = eaten.f / t.f;
  if (eaten.p === 0) return 'Prvi obrok neka ima 30–40 g proteina i nešto vlakana (npr. zobena kaša s proteinom).';
  if (pp >= 1 && ff >= 1) return 'Ciljevi postignuti 💪 Ostatak dana jedi po osjećaju i pij vodu.';
  if (ff < pp - 0.25) return 'Fale vlakna: mahunarke (grah, leća, slanutak), maline, chia/lan, raženi kruh.';
  if (pp < ff - 0.25) return 'Fali protein: skyr, svježi sir, jaja, piletina, riba — 30–40 g po obroku.';
  return 'Dobro ide. Svaki obrok: dlan proteina + pola tanjura povrća ili mahunarki.';
}
