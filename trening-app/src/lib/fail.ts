import { db, useLive, type Settings } from '../db';
import { jsonCandidates, tryJson } from './gemini';

/** Oprema: bw = vlastita težina, db = bučica, kb = girja 12 kg, band = žuta traka */
export type Eq = 'bw' | 'db' | 'kb' | 'band';
export interface FEx {
  id: string; exId?: string; name: string; eq: Eq; kg?: number;
  reps: [number, number]; ecc: number; pause: number; sets: number;
  variant: string; ladder: string[]; day: 'A' | 'B'; note?: string;
}
export interface FLog { ts: number; id: string; kg?: number; reps: number; rir: number; form: boolean; tempo: string; variant: string }
export interface FStatus { fatigue: number; shift: 'jutro' | 'popodne' | 'slobodan'; match: string; pain: string; ts: number }
export interface FState { v: 1; ex: FEx[]; log: FLog[]; status: FStatus }

export const EQ_LABEL: Record<Eq, string> = { bw: 'vlastita težina', db: 'bučica', kb: 'girja 12 kg', band: 'žuta traka' };
export const tempoStr = (e: Pick<FEx, 'ecc' | 'pause'>) => `${e.ecc}-${e.pause}-X-0`;

const X = (id: string, name: string, eq: Eq, day: 'A' | 'B', reps: [number, number], ladder: string[], o: Partial<FEx> = {}): FEx =>
  ({ id, name, eq, day, reps, ecc: 3, pause: 1, sets: 2, variant: ladder[0], ladder, ...o });

/** Početni program — bez šipke za zgibove i bez dipsa, ništa ne opterećuje vrat (C5–C6). */
export const DEFAULT_EX: FEx[] = [
  X('gsq', 'Goblet čučanj', 'db', 'A', [8, 12], ['Goblet čučanj', 'Goblet čučanj 1½', 'Goblet čučanj, peta na podlošku, pauza 3 s'], { exId: 'goblet_squat', kg: 15 }),
  X('dbp', 'Potisak bučicom 1 rukom (klupa)', 'db', 'A', [8, 12], ['Potisak na klupi', 'Potisak 1½', 'Floor press s pauzom 2 s'], { exId: 'db_bench_1arm', kg: 12 }),
  X('row', 'Veslanje bučicom (oslonac na klupi)', 'db', 'A', [8, 12], ['Veslanje', 'Veslanje + pauza 2 s gore', 'Veslanje 1½'], { exId: 'db_row', kg: 15 }),
  X('rdl', 'RDL na jednoj nozi (bučica)', 'db', 'A', [8, 12], ['RDL 1 noga s osloncem', 'RDL 1 noga bez oslonca', 'RDL 1 noga, deficit'], { exId: 'sl_rdl', kg: 12 }),
  X('rcr', 'Obrnuti trbušnjaci', 'bw', 'A', [10, 15], ['Na podu', 'Na klupi', 'Na klupi, noge ravne'], { exId: 'reverse_crunch', sets: 1 }),
  X('bss', 'Bugarski čučanj (bučica)', 'db', 'B', [8, 12], ['Bez tereta', 'S bučicom', 'S bučicom, prednja noga povišena'], { exId: 'split_squat', kg: 10, variant: 'S bučicom' }),
  X('psh', 'Sklekovi do otkaza', 'bw', 'B', [8, 15], ['Na klupi', 'S poda', 'Pauza 2 s dolje', 'Stopala na klupi', 'Stopala na klupi + pauza'], { exId: 'pushup', variant: 'S poda' }),
  X('hth', 'Hip thrust bučicom (klupa)', 'db', 'B', [10, 15], ['Obostrano', 'Pauza 2 s gore', 'Na jednoj nozi'], { exId: 'hip_thrust', kg: 15 }),
  X('bnd', 'Veslanje trakom (sjedeći)', 'band', 'B', [12, 20], ['Normalni hvat', 'Kraći hvat', 'Dupla traka'], { exId: 'band_row', sets: 1 }),
  X('swg', 'Swing girjom 12 kg', 'kb', 'B', [15, 25], ['Obostrano', 'Jednoručno', 'Jednoručno + pauza gore'], { exId: 'kb_swing', kg: 12, ecc: 1, pause: 0, sets: 1 }),
];

const defStatus = (): FStatus => ({ fatigue: 3, shift: 'slobodan', match: '', pain: '', ts: 0 });
export async function getFail(): Promise<FState> {
  const v = (await db.kv.get('fail'))?.value as FState | undefined;
  return v ?? { v: 1, ex: DEFAULT_EX, log: [], status: defStatus() };
}
export async function saveFail(f: FState) { await db.kv.put({ key: 'fail', value: f }); }
export function useFail(): FState | null { return useLive(getFail, [], null as FState | null); }

/** Zadnji trening za vježbu = logovi iz zadnjeg dana na kojem je rađena. */
export function lastSession(f: FState, id: string): FLog[] {
  const my = f.log.filter((l) => l.id === id);
  if (!my.length) return [];
  const d = new Date(my[my.length - 1].ts).toDateString();
  return my.filter((l) => new Date(l.ts).toDateString() === d);
}

export interface Sug { text: string; patch: Partial<FEx>; kind: 'up' | 'down' }
/** Prijedlog progresije: ponavljanja → tempo → pauza → kg → teža varijanta. */
export function suggest(e: FEx, f: FState, s: Pick<Settings, 'dbStep' | 'dbMaxKg'>): Sug | null {
  const last = lastSession(f, e.id);
  if (!last.length) return null;
  const best = Math.max(...last.map((l) => l.reps));
  const clean = last.every((l) => l.form);
  if (best >= e.reps[1] && clean && last.some((l) => l.rir <= 1)) {
    if (e.ecc < 4) return { kind: 'up', text: `Spuštanje ${e.ecc + 1} s (tempo ${tempoStr({ ecc: e.ecc + 1, pause: e.pause })})`, patch: { ecc: e.ecc + 1 } };
    if (e.pause < 2) return { kind: 'up', text: `Pauza ${e.pause + 1} s u dnu (tempo ${tempoStr({ ecc: e.ecc, pause: e.pause + 1 })})`, patch: { pause: e.pause + 1 } };
    const kg = e.kg ?? 0;
    if (e.eq === 'db' && kg + s.dbStep <= s.dbMaxKg) return { kind: 'up', text: `+${s.dbStep} kg → ${+(kg + s.dbStep).toFixed(1)} kg, tempo natrag na 3-1-X-0`, patch: { kg: +(kg + s.dbStep).toFixed(1), ecc: 3, pause: 1 } };
    const i = e.ladder.indexOf(e.variant);
    if (i >= 0 && i < e.ladder.length - 1) return { kind: 'up', text: `Teža varijanta: ${e.ladder[i + 1]} (tempo 3-1-X-0)`, patch: { variant: e.ladder[i + 1], ecc: 3, pause: 1 } };
    return { kind: 'up', text: 'Na vrhu ljestvice — dodaj 2. seriju ili pitaj Gemini za težu varijantu', patch: { sets: Math.min(3, e.sets + 1) } };
  }
  const prev = f.log.filter((l) => l.id === e.id && !last.includes(l));
  const prevD = prev.length ? new Date(prev[prev.length - 1].ts).toDateString() : '';
  const prevBest = prev.length ? Math.max(...prev.filter((l) => new Date(l.ts).toDateString() === prevD).map((l) => l.reps)) : 99;
  if (best < e.reps[0] && prevBest < e.reps[0]) {
    if (e.pause > 0) return { kind: 'down', text: `2× ispod ${e.reps[0]} — makni pauzu u dnu`, patch: { pause: 0 } };
    if (e.eq === 'db' && (e.kg ?? 0) - s.dbStep > 0) return { kind: 'down', text: `2× ispod ${e.reps[0]} — −${s.dbStep} kg`, patch: { kg: +((e.kg ?? 0) - s.dbStep).toFixed(1) } };
    const i = e.ladder.indexOf(e.variant);
    if (i > 0) return { kind: 'down', text: `2× ispod ${e.reps[0]} — lakša varijanta: ${e.ladder[i - 1]}`, patch: { variant: e.ladder[i - 1] } };
  }
  return null;
}

// ---------- Gemini ----------
const FAT = ['', 'svjež', 'dobro', 'srednje', 'umoran', 'jako umoran'];
const fmtL = (l: FLog) => `${l.reps}${l.kg ? '@' + l.kg + 'kg' : ''} ${l.rir === 0 ? 'OTKAZ' : 'RIR' + l.rir}${l.form ? '' : ' (forma loša)'}`;

export function geminiExport(f: FState, s: Pick<Settings, 'dbStep' | 'dbMaxKg'>): string {
  const st = f.status;
  const days = [...new Set(f.log.map((l) => new Date(l.ts).toISOString().slice(0, 10)))].slice(-6);
  const lines = f.ex.map((e) => {
    const hist = days.map((d) => {
      const ls = f.log.filter((l) => l.id === e.id && new Date(l.ts).toISOString().slice(0, 10) === d);
      return ls.length ? `${d.slice(5)}: ${ls.map(fmtL).join(', ')}` : '';
    }).filter(Boolean).slice(-3).join(' | ');
    return `- ${e.id} | ${e.name} | dan ${e.day} | ${EQ_LABEL[e.eq]}${e.kg ? ' ' + e.kg + ' kg' : ''} | ${e.variant} | ${e.sets}× ${e.reps[0]}-${e.reps[1]} | tempo ${tempoStr(e)}${hist ? ' | zadnje: ' + hist : ' | još nije rađeno'}`;
  });
  return `FORMA — stanje za podešavanje (${new Date().toISOString().slice(0, 10)})
Ti si moj trener. Cilj: brz dolazak do tehničkog otkaza u 1–2 radne serije (RIR 0–1), kratki treninzi, jasna progresija (ponavljanja → tempo/pauza/poluga → kilaža).
Oprema: vlastita težina, girja 12 kg, žuta Decathlon traka, podesiva bučica do ${s.dbMaxKg} kg (korak ${s.dbStep} kg), klupa, prostirka.
NEMAM šipku za zgibove ni dips. Diskus hernija C5–C6: ništa iznad glave, bez opterećenja vrata i aksijalne kompresije.
Stanje: umor ${st.fatigue}/5 (${FAT[st.fatigue]}), smjena: ${st.shift}${st.match ? ', utakmica/termin: ' + st.match : ''}${st.pain ? ', bol/zategnutost: ' + st.pain : ', bez boli'}.
Vježbe (id | naziv | dan | oprema | varijanta | serije×raspon | tempo | zadnji treninzi):
${lines.join('\n')}

Odgovori kratkim komentarom i JEDNIM JSON blokom (samo promjene, id iz popisa):
\`\`\`json
{"changes":[{"id":"gsq","kg":15,"reps":[8,12],"tempo":"4-1-X-0","sets":2,"variant":"Goblet čučanj 1½","note":"zašto"}],
 "add":[{"name":"Nova vježba","eq":"db","kg":10,"reps":[8,12],"tempo":"3-1-X-0","sets":2,"day":"A","variant":"...","ladder":["lakše","teže"]}],
 "remove":["id"],
 "comment":"kratko objašnjenje"}
\`\`\`
eq je jedno od: bw, db, kb, band.`;
}

export interface GPlan { changes: { id: string; patch: Partial<FEx>; note?: string }[]; add: FEx[]; remove: string[]; comment: string }

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !isNaN(+v.replace(',', '.')) ? +v.replace(',', '.') : undefined);
function toPatch(o: Record<string, unknown>): Partial<FEx> {
  const p: Partial<FEx> = {};
  const kg = num(o.kg); if (kg !== undefined) p.kg = kg;
  const r = o.reps ?? o.raspon;
  if (Array.isArray(r) && r.length >= 2) p.reps = [Number(r[0]), Number(r[1])];
  else if (typeof r === 'string' && /\d+\s*[-–]\s*\d+/.test(r)) { const m = r.match(/(\d+)\s*[-–]\s*(\d+)/)!; p.reps = [+m[1], +m[2]]; }
  const t = o.tempo;
  if (typeof t === 'string') { const m = t.match(/(\d)\s*-\s*(\d)/); if (m) { p.ecc = +m[1]; p.pause = +m[2]; } }
  const sets = num(o.sets ?? o.serije); if (sets) p.sets = Math.max(1, Math.min(3, Math.round(sets)));
  const v = o.variant ?? o.varijanta; if (typeof v === 'string' && v) p.variant = v;
  const n = o.name ?? o.naziv; if (typeof n === 'string' && n) p.name = n;
  if (typeof o.eq === 'string' && ['bw', 'db', 'kb', 'band'].includes(o.eq)) p.eq = o.eq as Eq;
  if (o.day === 'A' || o.day === 'B') p.day = o.day;
  if (Array.isArray(o.ladder)) p.ladder = o.ladder.map(String);
  return p;
}

export function parseGeminiPlan(raw: string, f: FState): GPlan | null {
  for (const c of jsonCandidates(raw)) {
    const d = tryJson(c) as Record<string, unknown> | undefined;
    if (!d || typeof d !== 'object' || Array.isArray(d)) continue;
    const ids = new Set(f.ex.map((e) => e.id));
    const ch = (Array.isArray(d.changes) ? d.changes : Array.isArray(d.promjene) ? d.promjene : []) as Record<string, unknown>[];
    const changes = ch.filter((o) => o && ids.has(String(o.id))).map((o) => ({ id: String(o.id), patch: toPatch(o), note: typeof o.note === 'string' ? o.note : undefined }));
    const ad = (Array.isArray(d.add) ? d.add : Array.isArray(d.dodaj) ? d.dodaj : []) as Record<string, unknown>[];
    const add: FEx[] = ad.filter((o) => o && (o.name || o.naziv)).map((o, i) => {
      const p = toPatch(o);
      const ladder = p.ladder?.length ? p.ladder : [p.variant ?? String(p.name)];
      return { id: 'g' + Date.now().toString(36) + i, name: String(p.name), eq: p.eq ?? 'bw', kg: p.kg, reps: p.reps ?? [8, 12], ecc: p.ecc ?? 3, pause: p.pause ?? 1, sets: p.sets ?? 2, variant: p.variant ?? ladder[0], ladder, day: p.day ?? 'A' };
    });
    const rm = (Array.isArray(d.remove) ? d.remove : Array.isArray(d.makni) ? d.makni : []).map(String).filter((x) => ids.has(x));
    const comment = typeof d.comment === 'string' ? d.comment : typeof d.komentar === 'string' ? d.komentar : '';
    if (changes.length || add.length || rm.length || comment) return { changes, add, remove: rm, comment };
  }
  return null;
}

export function applyPlan(f: FState, p: GPlan): FState {
  const ex = f.ex.filter((e) => !p.remove.includes(e.id)).map((e) => {
    const c = p.changes.find((x) => x.id === e.id);
    if (!c) return e;
    const n = { ...e, ...c.patch, note: c.note ?? e.note };
    if (n.variant && !n.ladder.includes(n.variant)) n.ladder = [...n.ladder, n.variant];
    return n;
  });
  return { ...f, ex: [...ex, ...p.add] };
}
