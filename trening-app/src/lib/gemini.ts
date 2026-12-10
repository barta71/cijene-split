import { FOOD, FOODS } from '../data/foods';
import type { MealItem } from '../db';
import { itemFrom, r1 } from '../engine/nutrition';

export const GEMINI_URL = 'https://gemini.google.com/app';

/** Upute koje korisnik jednom zalijepi u Gemini (Gem ili prva poruka stalnog chata). */
export function geminiPrompt(dislikes: string[] = []): string {
  const no = dislikes.map((id) => FOOD[id]?.n).filter(Boolean).join(', ');
  const list = FOODS.map((f) => `${f.id}=${f.n}`).join('; ');
  return `Ti si moj pomoćnik za prehranu (app „Forma“). Cilj: skinuti mast i graditi mišić; pratim protein i vlakna.

Kad ti pošaljem sliku obroka (ili opis), prepoznaj svaku namirnicu i procijeni količinu u gramima (gotovo/kuhano stanje, koliko je stvarno na tanjuru). Za svaku namirnicu izračunaj protein, vlakna, kcal, ugljikohidrate i masti ZA TU KOLIČINU.

Odgovori SAMO jednim code blockom s JSON-om, bez teksta prije ili poslije, točno ovog oblika:
\`\`\`json
{"obrok":"kratki naziv","stavke":[{"naziv":"Pileća prsa","id":"piletina","g":150,"protein":46,"vlakna":0,"kcal":248,"ugljikohidrati":0,"masti":5}],"komentar":"jedna rečenica"}
\`\`\`
Pravila:
- brojevi bez jedinica, decimalna točka;
- nazivi na hrvatskom, kratko;
- "id" upiši samo ako namirnica odgovara nekoj s popisa ispod, inače ga izostavi;
- "komentar": jednom rečenicom koliko je obrok dobar za moj cilj i što bi dodao${no ? ` (ne predlaži: ${no})` : ''};
- ako ti napišem ispravku (npr. „bilo je 200 g riže“), vrati cijeli ispravljeni JSON;
- ako na slici nema hrane, vrati prazne "stavke" i to napiši u "komentar".

Popis namirnica (id=naziv): ${list}

Za potvrdu sad samo odgovori: „Spreman. Pošalji sliku obroka.“`;
}

export interface ParsedMeal { title: string; items: MealItem[]; comment: string }

const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z]/g, '');

/** broj iz broja ili teksta ("150 g", "12,5", "~30") */
function num(v: unknown): number | undefined {
  if (typeof v === 'number') return isFinite(v) ? v : undefined;
  if (typeof v !== 'string') return undefined;
  const m = v.replace(/\s/g, '').match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : undefined;
}

const KEYS = {
  n: ['naziv', 'name', 'n', 'namirnica', 'hrana', 'food', 'item', 'stavka', 'opis'],
  id: ['id', 'foodid', 'idnamirnice'],
  g: ['g', 'grama', 'gram', 'grams', 'gr', 'kolicina', 'kolicinag', 'kolicinagrama', 'tezina', 'masa', 'weight', 'amount', 'quantity', 'porcija', 'gramaza'],
  p: ['protein', 'proteini', 'proteina', 'proteing', 'p', 'bjelancevine', 'proteins'],
  f: ['vlakna', 'vlaknag', 'vlakana', 'fiber', 'fibre', 'fiberg', 'f', 'v', 'prehrambenavlakna'],
  k: ['kcal', 'kalorije', 'kalorija', 'calories', 'calorie', 'energija', 'energy', 'k', 'cal'],
  c: ['ugljikohidrati', 'ugljikohidrata', 'ugljikohidratig', 'uh', 'uhg', 'carbs', 'carbohydrates', 'carb', 'c', 'ugh'],
  m: ['masti', 'mast', 'mastig', 'fat', 'fats', 'fatg', 'm', 'lipidi'],
};
type K = keyof typeof KEYS;

function pick(o: Record<string, unknown>, k: K): unknown {
  const map: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(o)) map[norm(key)] = v;
  for (const c of KEYS[k]) if (c in map) return map[c];
  return undefined;
}

function toItem(o: Record<string, unknown>): MealItem | null {
  const id = String(pick(o, 'id') ?? '').trim();
  const f = FOOD[id];
  const name = String(pick(o, 'n') ?? f?.n ?? '').trim();
  const g = num(pick(o, 'g'));
  const p = num(pick(o, 'p')), fi = num(pick(o, 'f')), k = num(pick(o, 'k')), c = num(pick(o, 'c')), m = num(pick(o, 'm'));
  if (!name && !f) return null;
  const grams = Math.round(g ?? f?.g ?? 100);
  if (grams <= 0) return null;
  if (f && p === undefined && k === undefined) return { ...itemFrom(f, grams), ...(c !== undefined ? { c: r1(c) } : {}), ...(m !== undefined ? { m: r1(m) } : {}) };
  const base = f ? itemFrom(f, grams) : undefined;
  const it: MealItem = { n: name || f!.n, g: grams, p: r1(p ?? base?.p ?? 0), f: r1(fi ?? base?.f ?? 0), k: Math.round(k ?? base?.k ?? 0) };
  if (f) it.id = f.id;
  if (c !== undefined) it.c = r1(c);
  if (m !== undefined) it.m = r1(m);
  return it;
}

/** Pokušaj JSON.parse, pa s popravcima (pametni navodnici, zarezi na kraju, ključevi bez navodnika). */
export function tryJson(s: string): unknown {
  const fixes = [
    (x: string) => x,
    (x: string) => x.replace(/,\s*([}\]])/g, '$1'),
    (x: string) => x.replace(/,\s*([}\]])/g, '$1').replace(/([{,]\s*)([A-Za-z_À-ſ][\wÀ-ſ]*)\s*:/g, '$1"$2":').replace(/'/g, '"'),
  ];
  for (const fx of fixes) { try { return JSON.parse(fx(s)); } catch { /* sljedeći pokušaj */ } }
  return undefined;
}

/** Svi kandidati za JSON: sadržaj ``` blokova i tekst od prve { ili [ do zadnje } ili ]. */
export function jsonCandidates(t: string): string[] {
  const out: string[] = [];
  for (const m of t.matchAll(/```[a-zA-Z]*\s*([\s\S]*?)```/g)) out.push(m[1].trim());
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) out.push(t.slice(a, b + 1));
  const a2 = t.indexOf('['), b2 = t.lastIndexOf(']');
  if (a2 >= 0 && b2 > a2) out.push(t.slice(a2, b2 + 1));
  return out;
}

function fromJson(data: unknown): ParsedMeal | null {
  if (!data || typeof data !== 'object') return null;
  let arr: unknown[] | undefined; let root: Record<string, unknown> = {};
  if (Array.isArray(data)) arr = data;
  else {
    root = data as Record<string, unknown>;
    const ks = ['stavke', 'items', 'namirnice', 'foods', 'ingredients', 'sastojci', 'hrana'];
    for (const [key, v] of Object.entries(root)) if (Array.isArray(v) && ks.includes(norm(key))) { arr = v; break; }
    if (!arr) { const anyArr = Object.values(root).find((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object')); if (anyArr) arr = anyArr as unknown[]; }
  }
  const str = (ks: string[]) => String(ks.map((k) => Object.entries(root).find(([key]) => norm(key) === k)?.[1]).find((v) => typeof v === 'string') ?? '').trim();
  const comment = str(['komentar', 'comment', 'savjet', 'napomena', 'note']);
  const title = str(['obrok', 'meal', 'title', 'naslov', 'naziv', 'name']);
  let items = (arr ?? []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object').map(toItem).filter((x): x is MealItem => !!x);
  if (!arr && (pick(root, 'p') !== undefined || pick(root, 'k') !== undefined)) {
    const one = toItem({ ...root, naziv: title || 'Obrok' });
    if (one) items = [one];
  }
  if (!arr && !items.length) return null;
  return { title, items, comment };
}

// ---- rezerva: obični redovi teksta ----
const LBL: Record<'p' | 'f' | 'c' | 'm', string> = {
  p: '(?:proteina|proteini|protein|bjelan\\w*|prot\\.?|p)',
  f: '(?:vlakana|vlakna|fiber|fibre|vl\\.?|v)',
  c: '(?:ugljikohidrat\\w*|carbs?|carbohydrates?|uh)',
  m: '(?:masti|mast|fats?|m)',
};
const N = '(\\d+(?:[.,]\\d+)?)';
function grab(line: string, k: keyof typeof LBL): number | undefined {
  const after = new RegExp(`${N}\\s*g?\\s*${LBL[k]}(?![a-zčćšđž])`, 'i').exec(line);
  const before = new RegExp(`(?<![a-zčćšđž])${LBL[k]}\\s*[:=\\-–]?\\s*${N}`, 'i').exec(line);
  const m = after && before ? (after.index < before.index ? after : before) : after ?? before;
  return m ? parseFloat(m[1].replace(',', '.')) : undefined;
}

function fromTable(lines: string[]): MealItem[] {
  const rows = lines.filter((l) => l.trim().startsWith('|')).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()));
  if (rows.length < 2) return [];
  const head = rows[0].map(norm);
  const col = (k: K) => head.findIndex((h) => KEYS[k].includes(h) || KEYS[k].some((c) => c.length > 2 && h.startsWith(c)));
  const idx = { n: col('n'), g: col('g'), p: col('p'), f: col('f'), k: col('k'), c: col('c'), m: col('m') };
  if (idx.p < 0 && idx.k < 0) return [];
  const out: MealItem[] = [];
  for (const r of rows.slice(1)) {
    if (r.every((x) => /^:?-+:?$/.test(x) || !x)) continue;
    const name = r[idx.n >= 0 ? idx.n : 0]?.replace(/\*/g, '');
    if (!name || /^(ukupno|total|zbroj)/i.test(name)) continue;
    const o: Record<string, unknown> = { naziv: name };
    for (const k of ['g', 'p', 'f', 'k', 'c', 'm'] as const) if (idx[k] >= 0) o[KEYS[k][0]] = r[idx[k]];
    const it = toItem(o); if (it) out.push(it);
  }
  return out;
}

function fromLines(t: string): ParsedMeal | null {
  const lines = t.split(/\r?\n/).map((l) => l.replace(/\*\*/g, '').trim()).filter(Boolean);
  const tbl = fromTable(lines);
  if (tbl.length) return { title: '', items: tbl, comment: '' };
  const items: MealItem[] = []; const rest: string[] = [];
  for (const l of lines) {
    if (/^(ukupno|total|zbroj|sveukupno)/i.test(l.replace(/^[-*•\d.)\s]+/, ''))) continue;
    const firstNum = l.search(/\d/);
    const name = (firstNum >= 0 ? l.slice(0, firstNum) : l).replace(/^[-*•\s]+/, '').replace(/^\d+[.)]\s*/, '').replace(/[\s:–\-—(,~≈]+$/, '').trim();
    const p = grab(l, 'p'), f = grab(l, 'f'), c = grab(l, 'c'), m = grab(l, 'm');
    const km = /(\d+(?:[.,]\d+)?)\s*(?:kcal|cal|kalorij)/i.exec(l) ?? /(?:kcal|kalorij\w*|energija)\s*[:=\-–]?\s*(\d+(?:[.,]\d+)?)/i.exec(l);
    const k = km ? parseFloat(km[1].replace(',', '.')) : undefined;
    const gm = /(\d+(?:[.,]\d+)?)\s*(?:g|gr|grama|grams?)\b(?!\s*(?:proteina|protein|bjelan|vlakan|vlakna|fiber|fibre|ugljikohidr|carb|uh\b|masti|mast\b|fat))/i.exec(l);
    const g = gm ? parseFloat(gm[1].replace(',', '.')) : undefined;
    if (name && name.length <= 60 && (p !== undefined || k !== undefined) && /[a-zčćšđž]/i.test(name)) {
      const o: Record<string, unknown> = { naziv: name, g, protein: p, vlakna: f, kcal: k, ugljikohidrati: c, masti: m };
      const it = toItem(o); if (it) items.push(it);
    } else if (!/^```/.test(l) && !/\d/.test(l) && !/:$/.test(l)) rest.push(l);
  }
  if (!items.length) return null;
  return { title: '', items, comment: rest.join(' ').slice(0, 300) };
}

/** Tolerantno pročitaj odgovor iz Geminija (JSON u ``` bloku, JSON u tekstu, tablica ili obični redovi). */
export function parseGemini(raw: string): ParsedMeal | null {
  const t = (raw ?? '').replace(/[“”„″]/g, '"').replace(/[‘’‚]/g, "'").replace(/ /g, ' ').trim();
  if (!t) return null;
  for (const c of jsonCandidates(t)) {
    const r = fromJson(tryJson(c));
    if (r && (r.items.length || r.comment)) return r;
  }
  return fromLines(t);
}
