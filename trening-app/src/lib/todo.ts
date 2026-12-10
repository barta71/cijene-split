import { getKv, setKv, useKv } from '../db';
import { addDays, parse, uid } from './util';

/** Ponavljanje zadatka. */
export type TodoRep = 'ne' | 'dan' | 'radni' | 'tjedan' | 'dvatj' | 'mjesec' | 'god';
export const REP_LABEL: Record<TodoRep, string> = { ne: 'Jednom', dan: 'Svaki dan', radni: 'Pon–Pet', tjedan: 'Tjedno', dvatj: 'Svaka 2 tj.', mjesec: 'Mjesečno', god: 'Godišnje' };

/** Zadatak (kv 'todos', ulazi u backup). `date` = prvi dan; `done` = datumi kad je odrađen; `until` = zadnji dan ponavljanja. */
export interface Todo { id: string; title: string; note?: string; date: string; time?: string; rep: TodoRep; done: string[]; until?: string; created: number }

export const getTodos = () => getKv<Todo[]>('todos', []);
export const useTodos = () => useKv<Todo[]>('todos', []);
async function save(fn: (l: Todo[]) => Todo[]) { await setKv('todos', fn(await getTodos())); }
export const upsertTodo = (t: Omit<Todo, 'id' | 'done' | 'created'> & Partial<Pick<Todo, 'id' | 'done' | 'created'>>) =>
  save((l) => (t.id && l.some((x) => x.id === t.id) ? l.map((x) => (x.id === t.id ? { ...x, ...t } as Todo : x)) : [...l, { ...t, id: t.id ?? uid(), done: t.done ?? [], created: t.created ?? Date.now() } as Todo]));
export const deleteTodo = (id: string) => save((l) => l.filter((x) => x.id !== id));
/** Ponavljajući: završi od danas dalje (prošli dani ostaju u povijesti). */
export const stopTodo = (id: string, from: string) => save((l) => l.map((x) => (x.id === id ? { ...x, until: addDays(from, -1) } : x)));
export const toggleTodo = (id: string, date: string) => save((l) => l.map((x) => (x.id !== id ? x : { ...x, done: x.done.includes(date) ? x.done.filter((d) => d !== date) : [...x.done, date] })));

const lastDom = (s: string) => { const d = parse(s); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
/** Pada li zadatak na taj dan? */
export function occursOn(t: Todo, d: string): boolean {
  if (d < t.date || (t.until && d > t.until)) return false;
  const a = parse(t.date), b = parse(d);
  switch (t.rep) {
    case 'ne': return d === t.date;
    case 'dan': return true;
    case 'radni': { const w = b.getDay(); return w >= 1 && w <= 5; }
    case 'tjedan': return a.getDay() === b.getDay();
    case 'dvatj': return a.getDay() === b.getDay() && Math.round((b.getTime() - a.getTime()) / 864e5 / 7) % 2 === 0;
    case 'mjesec': return b.getDate() === Math.min(a.getDate(), lastDom(d));
    case 'god': return a.getMonth() === b.getMonth() && b.getDate() === Math.min(a.getDate(), lastDom(d));
  }
}
export const isDone = (t: Todo, d: string) => t.done.includes(t.rep === 'ne' ? t.date : d);
/** Zadaci za dan, sortirani po vremenu (bez vremena na kraju). */
export const todosOn = (l: Todo[], d: string) => l.filter((t) => occursOn(t, d)).sort((x, y) => (x.time ?? '99').localeCompare(y.time ?? '99') || x.created - y.created);
/** Jednokratni neodrađeni zadaci iz prošlosti. */
export const overdue = (l: Todo[], today: string) => l.filter((t) => t.rep === 'ne' && t.date < today && !t.done.includes(t.date));
