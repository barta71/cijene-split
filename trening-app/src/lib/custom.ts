import { EX, EXERCISES } from '../data/exercises';
import { BW_WARM, TPL, type Item, type Role, type Template } from '../data/sessions';
import { db, useLive } from '../db';
import { jsonCandidates, tryJson } from './gemini';

/** Vježba u slagaču: ili ponavljanja [od, do] ili sekunde. */
export interface DItem { ex: string; sets: number; reps?: [number, number]; sec?: number; rest: number }
export interface Draft { key?: string; name: string; emoji: string; warm: boolean; circuit: boolean; rounds: number; groupRest: number; items: DItem[]; comment?: string }

export const emptyDraft = (): Draft => ({ name: '', emoji: '💪', warm: true, circuit: true, rounds: 3, groupRest: 60, items: [] });

export function dItem(ex: string): DItem {
  const e = EX[ex];
  const timed = e?.mode === 'time';
  return { ex, sets: 3, reps: timed ? undefined : [8, 12], sec: timed ? 30 : undefined, rest: e?.cat === 'snaga' ? 60 : 20 };
}

const roleOf = (id: string): Role => {
  const c = EX[id]?.cat;
  return c === 'snaga' ? 'main' : c === 'core' ? 'core' : c === 'aktivacija' ? 'acc' : 'fin';
};

export function toTemplate(d: Draft): Template {
  const strength = d.items.some((i) => ['snaga', 'core', 'aktivacija'].includes(EX[i.ex]?.cat ?? ''));
  const items: Item[] = d.items.filter((i) => EX[i.ex]).map((i, n) => {
    const e = EX[i.ex];
    const it: Item = { ex: i.ex, role: roleOf(i.ex), rest: i.rest, lower: e.cat === 'snaga' && (e.joints.includes('koljeno') || e.joints.includes('kuk')), jump: /jump|bound|burpee|jack/.test(i.ex) };
    if (i.sec) it.sec = i.sec; else it.reps = i.reps ?? [8, 12];
    if (d.circuit && strength) { it.g = 1; if (n === 0) { it.rounds = d.rounds; it.groupRest = d.groupRest; } } else it.sets = i.sets;
    return it;
  });
  return {
    key: d.key ?? `U_${Date.now().toString(36)}`, title: d.name || 'Moj trening', short: d.name || 'Moj trening', emoji: d.emoji,
    kind: strength ? 'snaga' : 'mobilnost',
    desc: (d.comment ? `${d.comment} ` : '') + `Vlastiti trening · ${d.items.length} vježbi${d.circuit && strength ? ` · ${d.rounds} kruga` : ''}.`,
    items: [...(d.warm && strength ? BW_WARM : []), ...items],
  };
}

export function fromTemplate(t: Template): Draft {
  const items = t.items.filter((i) => i.role !== 'warm');
  const circuit = items.some((i) => i.g);
  const first = items.find((i) => i.g);
  return {
    key: t.key, name: t.short, emoji: t.emoji, warm: t.items.some((i) => i.role === 'warm'), circuit,
    rounds: first?.rounds ?? 3, groupRest: first?.groupRest ?? 60,
    items: items.map((i) => ({ ex: i.ex, sets: i.sets ?? 3, reps: i.sec ? undefined : i.reps ?? [8, 12], sec: i.sec, rest: i.rest ?? 30 })),
  };
}

// ---------- spremanje (kv 'customTpl', ulazi u backup) ----------
export async function getCustom(): Promise<Template[]> { return ((await db.kv.get('customTpl'))?.value as Template[]) ?? []; }
export function registerCustom(list: Template[]) { for (const t of list) TPL[t.key] = t; }
export async function loadCustom() { registerCustom(await getCustom()); }
export async function saveCustom(t: Template) {
  const all = (await getCustom()).filter((x) => x.key !== t.key);
  all.push(t); registerCustom([t]);
  await db.kv.put({ key: 'customTpl', value: all });
}
export async function deleteCustom(key: string) {
  await db.kv.put({ key: 'customTpl', value: (await getCustom()).filter((x) => x.key !== key) });
  delete TPL[key];
}
export function useCustom(): Template[] { return useLive(getCustom, [], [] as Template[]); }

// ---------- Gemini ----------
export function trainingPrompt(wish: string): string {
  const list = EXERCISES.map((e) => `${e.id}=${e.name}${e.mode === 'time' ? ' (sekunde)' : e.mode === 'pails' ? ' (PAILs)' : ''}${e.perSide ? ' (po strani)' : ''}`).join('; ');
  return `Ti si moj trener (app „Forma“). Muško, 24 god. Imam diskus herniju C5–C6: BEZ opterećenja vrata, bez potisaka iznad glave, bez šipke na leđima/aksijalne kompresije, bez skokova na glavu. Oprema: girja 12 kg, jedna bučica do 15 kg, klupa sa šipkom, traka, roler, prostirka. Trenutno najviše vlastita težina, kratki odmori, krugovi, volim se zadihati.

Složi mi trening: ${wish.trim() || '30–40 min, cijelo tijelo, kružno'}.

Koristi SAMO vježbe s popisa ispod (id=naziv). Odgovori SAMO jednim code blockom s JSON-om, bez teksta prije ili poslije:
\`\`\`json
{"naziv":"Kratko ime","emoji":"🔥","zagrijavanje":true,"kruzno":true,"krugova":3,"odmorKrug":60,"vjezbe":[{"id":"pushup","serije":3,"ponavljanja":"8-12","odmor":20},{"id":"plank","serije":3,"sekunde":40,"odmor":20}],"komentar":"jedna rečenica zašto ovako"}
\`\`\`
Pravila:
- "id" točno s popisa;
- za vježbe označene (sekunde) koristi "sekunde", za ostale "ponavljanja" kao "od-do";
- "odmor" u sekundama nakon vježbe; ako je "kruzno":true, "serije" se ignoriraju i radi se "krugova" krugova;
- "zagrijavanje":true doda moje standardno zagrijavanje od ~5 min (ne stavljaj ga sam).

Popis vježbi: ${list}`;
}

const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
const byName: Record<string, string> = Object.fromEntries(EXERCISES.flatMap((e) => [[norm(e.name), e.id], [norm(e.id), e.id]]));

function get(o: Record<string, unknown>, keys: string[]): unknown {
  for (const [k, v] of Object.entries(o)) if (keys.includes(norm(k))) return v;
  return undefined;
}
const num = (v: unknown): number | undefined => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const m = v.match(/\d+(?:[.,]\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : undefined; }
  return undefined;
};
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : typeof v === 'string' ? /^(true|da|yes)/i.test(v) : d);

function findEx(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const n = norm(v);
  if (byName[n]) return byName[n];
  const hit = EXERCISES.find((e) => norm(e.name).includes(n) || n.includes(norm(e.name)));
  return hit?.id;
}

/** Geminijev odgovor → nacrt treninga (ili null). */
export function parseTraining(raw: string): Draft | null {
  const t = raw.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'");
  for (const c of jsonCandidates(t)) {
    let data = tryJson(c) as Record<string, unknown> | unknown[] | undefined;
    if (!data || typeof data !== 'object') continue;
    if (Array.isArray(data)) data = { vjezbe: data };
    const o = data as Record<string, unknown>;
    const arr = get(o, ['vjezbe', 'exercises', 'stavke', 'items', 'trening', 'workout']);
    if (!Array.isArray(arr)) continue;
    const items: DItem[] = [];
    for (const x of arr) {
      if (!x || typeof x !== 'object') continue;
      const r = x as Record<string, unknown>;
      const ex = findEx(get(r, ['id'])) ?? findEx(get(r, ['naziv', 'name', 'vjezba', 'exercise']));
      if (!ex) continue;
      const base = dItem(ex);
      const sec = num(get(r, ['sekunde', 'sec', 'seconds', 'trajanje', 'vrijeme', 'duration']));
      const repsV = get(r, ['ponavljanja', 'reps', 'repetitions', 'pon']);
      let reps: [number, number] | undefined;
      if (Array.isArray(repsV)) reps = [num(repsV[0]) ?? 8, num(repsV[1] ?? repsV[0]) ?? 12];
      else if (repsV !== undefined) { const m = String(repsV).match(/(\d+)\D+(\d+)/); const one = num(repsV); reps = m ? [+m[1], +m[2]] : one ? [one, one] : undefined; }
      const timed = EX[ex].mode === 'time';
      items.push({
        ex, sets: Math.round(num(get(r, ['serije', 'sets', 'series'])) ?? 3),
        sec: timed || (sec && !reps) ? sec ?? base.sec ?? 30 : undefined,
        reps: timed || (sec && !reps) ? undefined : reps ?? base.reps,
        rest: Math.round(num(get(r, ['odmor', 'rest', 'pauza'])) ?? base.rest),
      });
    }
    if (!items.length) continue;
    const name = get(o, ['naziv', 'name', 'title', 'ime']);
    const em = get(o, ['emoji']);
    const cm = get(o, ['komentar', 'comment', 'napomena']);
    return {
      name: typeof name === 'string' ? name.slice(0, 40) : 'Gemini trening',
      emoji: typeof em === 'string' && em.length <= 4 ? em : '🤖',
      warm: bool(get(o, ['zagrijavanje', 'warmup']), true),
      circuit: bool(get(o, ['kruzno', 'krug', 'circuit']), false),
      rounds: Math.round(num(get(o, ['krugova', 'rounds', 'krugovi'])) ?? 3),
      groupRest: Math.round(num(get(o, ['odmorkrug', 'roundrest', 'odmorizmedukrugova'])) ?? 60),
      items, comment: typeof cm === 'string' ? cm : undefined,
    };
  }
  return null;
}
