import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'react';

export type DayType = 'slobodan' | 'smjena' | 'teska' | 'utakmica' | 'ekipa' | 'odmor';
export type Shift = 'jutro' | 'popodne' | 'noc' | null;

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

export interface ExState { exId: string; kg?: number; variant: number; updated: number; okCount?: number }

export interface Settings {
  dbMaxKg: number; dbStep: number; kbKg: number; barKg: number;
  voice: boolean; sound: boolean; vibrate: boolean;
  passiveSec: number; restMain: number; restAcc: number;
  morningTime: string; eveningTime: string; trainTime: string;
  weeklyTarget: number; lastBackup: number; onboarded: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  dbMaxKg: 15, dbStep: 1, kbKg: 12, barKg: 10,
  voice: true, sound: true, vibrate: true,
  passiveSec: 90, restMain: 120, restAcc: 75,
  morningTime: '07:00', eveningTime: '21:30', trainTime: '18:00',
  weeklyTarget: 3, lastBackup: 0, onboarded: false,
};

class DB extends Dexie {
  kv!: Table<{ key: string; value: unknown }, string>;
  days!: Table<DayPlan, string>;
  checkins!: Table<CheckIn, string>;
  logs!: Table<SessionLog, number>;
  media!: Table<Media, number>;
  exstate!: Table<ExState, string>;
  constructor() {
    super('forma');
    this.version(1).stores({
      kv: 'key', days: 'date', checkins: 'date', logs: '++id, date, key, ts', media: '++id, created, exId, tag, kind', exstate: 'exId',
    });
  }
}
export const db = new DB();

export async function getSettings(): Promise<Settings> {
  const r = await db.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...((r?.value as Partial<Settings>) ?? {}) };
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
