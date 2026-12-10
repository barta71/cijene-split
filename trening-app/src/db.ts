import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'react';

export type DayType = 'slobodan' | 'smjena' | 'teska' | 'utakmica' | 'ekipa' | 'odmor';
export type Shift = 'jutro' | 'popodne' | null;

export interface DayPlan { date: string; type: DayType; shift: Shift; note?: string }

export interface CheckIn {
  date: string;
  sleepH: number; sleepQ: number; energy: number; neck: number; legs: number; sore: number; stress: number;
  redFlag: boolean; score: number; ts: number;
}

export interface SetLog { exId: string; set: number; side?: 'L' | 'D'; reps?: number; kg?: number; rir?: number; sec?: number; variant?: number }

export interface SessionLog {
  id?: number; date: string; ts: number; key: string; title: string; kind: string;
  durationSec: number; done: number; skipped: number; total: number;
  sets: SetLog[]; feel?: number; note?: string; version?: string;
}

export interface Media {
  id?: number; created: number; date: string; kind: 'video' | 'image'; mime: string; blob: Blob; thumb: string;
  exId?: string; joints: string[]; tag: 'forma' | 'postura' | 'napredak' | 'ostalo'; note?: string;
  ann?: Shape[]; parentId?: number; w?: number; h?: number;
}

export type Shape =
  | { k: 'pen'; c: string; pts: number[] }
  | { k: 'line' | 'arrow'; c: string; a: [number, number]; b: [number, number] }
  | { k: 'angle'; c: string; a: [number, number]; b: [number, number]; o: [number, number] }
  | { k: 'text'; c: string; p: [number, number]; s: string };

export type EvType = 'posao' | 'faks' | 'ucenje' | 'trening' | 'sport' | 'utakmica' | 'obaveza' | 'osobno' | 'ostalo';
export interface CalEvent { id?: number; date: string; start: string; end: string; type: EvType; title: string; heavy?: boolean; series?: string; note?: string; /** predložak treninga za događaj tipa 'trening' */ tpl?: string }

/** p = protein, f = vlakna, k = kcal, c = ugljikohidrati, m = masti (c i m opcionalni) */
export interface MealItem { id?: string; n: string; g: number; p: number; f: number; k: number; c?: number; m?: number }
export interface Meal { id?: number; date: string; ts: number; items: MealItem[]; photo?: string; src: 'foto' | 'rucno' | 'ideja' | 'gemini' | 'brzo'; note?: string }

/** lvl = stupanj na „Ljestvama opterećenja“ (1 volumen · 2 tempo · 3 pauza · 4 poluga/kilaža). */
export interface ExState { exId: string; kg?: number; variant: number; updated: number; okCount?: number; lvl?: number }

export interface Settings {
  dbMaxKg: number; dbStep: number; kbKg: number; barKg: number;
  voice: boolean; sound: boolean; vibrate: boolean;
  passiveSec: number; restMain: number; restAcc: number;
  /** odmor između serija/krugova u % od zadanog (manje = kraći odmor) */
  restPct: number;
  morningTime: string; eveningTime: string; trainTime: string;
  weeklyTarget: number; lastBackup: number; onboarded: boolean;
  phase: 'hibrid' | 'bw' | 'oprema'; wake: string; sleep: string;
  shiftJ: [string, string]; shiftP: [string, string];
  sv: number;
  // prehrana
  kg: number; cm: number; age: number; protPerKg: number; fiberT: number;
  fastH: number; fastShift: boolean; eatStart: string; dislikes: string[];
  /** je li korisnik već postavio Gemini (upute zalijepljene) */
  geminiSetup: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  dbMaxKg: 15, dbStep: 1, kbKg: 12, barKg: 10,
  voice: true, sound: true, vibrate: true,
  passiveSec: 60, restMain: 60, restAcc: 40, restPct: 60,
  morningTime: '07:00', eveningTime: '21:30', trainTime: '18:00',
  weeklyTarget: 3, lastBackup: 0, onboarded: false,
  phase: 'hibrid', wake: '07:00', sleep: '23:00',
  shiftJ: ['07:00', '15:00'], shiftP: ['15:00', '00:00'],
  sv: 5,
  kg: 0, cm: 0, age: 0, protPerKg: 1.8, fiberT: 35,
  fastH: 12, fastShift: true, eatStart: '08:00', dislikes: ['tuna_k', 'brokula'], geminiSetup: false,
};

class DB extends Dexie {
  kv!: Table<{ key: string; value: unknown }, string>;
  days!: Table<DayPlan, string>;
  checkins!: Table<CheckIn, string>;
  logs!: Table<SessionLog, number>;
  media!: Table<Media, number>;
  exstate!: Table<ExState, string>;
  events!: Table<CalEvent, number>;
  meals!: Table<Meal, number>;
  constructor() {
    super('forma');
    this.version(1).stores({
      kv: 'key', days: 'date', checkins: 'date', logs: '++id, date, key, ts', media: '++id, created, exId, tag, kind', exstate: 'exId',
    });
    this.version(2).stores({ events: '++id, date, series' });
    this.version(3).stores({ meals: '++id, date, ts' });
  }
}
export const db = new DB();

export async function getSettings(): Promise<Settings> {
  const r = await db.kv.get('settings');
  const raw = (r?.value as Partial<Settings>) ?? {};
  if (r && (raw.sv ?? 1) < 2) {
    // v2: kraći odmori, počinjemo s tjelesnom težinom
    Object.assign(raw, { restMain: 60, restAcc: 40, passiveSec: 60, phase: 'bw', sv: 2 });
    await db.kv.put({ key: 'settings', value: raw });
  }
  if (r && (raw.sv ?? 1) < 4) {
    // v4: smjene jutro 07–15, popodne 15–00 (pet/sub do 01)
    Object.assign(raw, { shiftJ: ['07:00', '15:00'], shiftP: ['15:00', '00:00'], sv: 4 });
    await db.kv.put({ key: 'settings', value: raw });
  }
  if (r && (raw.sv ?? 1) < 5) {
    // v5: hibridni Full Body A/B + Gornji BW ekspres
    Object.assign(raw, { phase: 'hibrid', sv: 5 });
    await db.kv.put({ key: 'settings', value: raw });
  }

  return { ...DEFAULT_SETTINGS, ...raw };
}
export async function saveSettings(p: Partial<Settings>) {
  const cur = await getSettings();
  await db.kv.put({ key: 'settings', value: { ...cur, ...p } });
}

export function useLive<T>(fn: () => Promise<T> | T, deps: unknown[], init: T): T {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    const sub = liveQuery(fn).subscribe({ next: (x) => setV(x), error: (e) => console.error("live", e?.name, e?.message) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

export function useSettings(): Settings {
  return useLive(getSettings, [], DEFAULT_SETTINGS);
}

/** Stalni (ponavljajući) obroci — spremljeni u kv 'favs', ulaze u backup. */
export interface FavMeal { id: string; name: string; items: MealItem[] }
export async function getFavs(): Promise<FavMeal[]> {
  return ((await db.kv.get('favs'))?.value as FavMeal[]) ?? [];
}
export async function saveFavs(f: FavMeal[]) { await db.kv.put({ key: 'favs', value: f }); }
export function useFavs(): FavMeal[] { return useLive(getFavs, [], [] as FavMeal[]); }

/** Općeniti kv ključ (sve u kv ulazi u backup). */
export async function getKv<T>(key: string, def: T): Promise<T> { return ((await db.kv.get(key))?.value as T) ?? def; }
export async function setKv<T>(key: string, value: T) { await db.kv.put({ key, value }); }
export function useKv<T>(key: string, def: T): T { return useLive(() => getKv(key, def), [key], def); }

/** Omiljene namirnice (☆) i zadnja gramaža po namirnici — kv 'foodPrefs'. */
export interface FoodPrefs { fav: string[]; g: Record<string, number> }
export const NO_PREFS: FoodPrefs = { fav: [], g: {} };
/** Ručni pomak prozora za jelo po danu, u minutama — kv 'eatAdj'. */
export type EatAdj = Record<string, number>;
/** Čaše vode (250 ml) po danu — kv 'water'. */
export type Water = Record<string, number>;
