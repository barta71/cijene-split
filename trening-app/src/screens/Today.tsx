import { useEffect, useState } from 'react';
import { db, useKv, useLive, useSettings, type EatAdj, type CheckIn, type DayPlan, type DayType, type Meal } from '../db';
import { ADDON_BASES, MOB_ONLY, splitAddon, TPL } from '../data/sessions';
import { DAY_EMOJI, DAY_LABEL, plan, readiness } from '../engine/planner';
import { adapt, estimateMin } from '../engine/build';
import { addDays, dayLong, fmtDate, today } from '../lib/util';
import { backupNow } from '../lib/backup';
import { fmtIv, suggestSlot, useCalendar, useEvents } from '../engine/calendar';
import { fastStatus, sumMeals, targets } from '../engine/nutrition';
import { go, toast } from '../components/ui';
import { AddOns, withAddons } from '../components/AddOns';
import { NeedCard } from '../components/NutriToday';
import { DayTodos } from '../components/Todos';

export function useDays(from: string, to: string) {
  const arr = useLive(() => db.days.where('date').between(from, to, true, true).toArray(), [from, to], [] as DayPlan[]);
  return Object.fromEntries(arr.map((d) => [d.date, d])) as Record<string, DayPlan>;
}

export async function setDay(date: string, p: Partial<DayPlan>) {
  const cur = (await db.days.get(date)) ?? { date, type: 'slobodan' as DayType, shift: null };
  const next = { ...cur, ...p };
  if (next.type !== 'smjena' && next.type !== 'teska') next.shift = null;
  await db.days.put(next);
}

export function Today() {
  const d = today();
  const s = useSettings();
  const { ev, days } = useCalendar(d, addDays(d, 1));
  const checkin = useLive(() => db.checkins.get(d), [d], undefined);
  const logs = useLive(() => db.logs.where('date').aboveOrEqual(addDays(d, -60)).toArray(), [d], []);
  const runner = useLive(() => db.kv.get('runner'), [], undefined);
  const p0 = plan(d, days, checkin, logs, s);
  const mainMin = p0.main ? estimateMin(adapt(TPL[p0.main.key], { variant: 'full', energy: 3 }), s) : 0;
  const slot = p0.main && TPL[p0.main.key].kind === 'snaga' ? suggestSlot(d, ev, s, mainMin) : null;
  const p = slot ? plan(d, days, checkin, logs, s, `${fmtIv(slot)} (slobodan termin)`) : p0;
  const doneKeys = new Set(logs.filter((l) => l.date === d).map((l) => splitAddon(l.key).base));
  const backupDue = logs.length > 0 && Date.now() - s.lastBackup > 7 * 864e5;
  const r = runner?.value as { title: string; i: number; steps: unknown[] } | undefined;
  const mins = (k: string) => estimateMin(adapt(TPL[k], { variant: 'full', energy: 3 }), s);
  const [sel, setSel] = useState<string | null>(null);
  const opt = (k: string) => p.options.find((o) => o.key === k);
  const pick = sel && TPL[sel] ? sel : p.main?.key ?? '';
  // dijelovi treninga (zagrijavanje / mobilnost / glavni / istezanje) pamte se po treningu
  const canAdd = ADDON_BASES.includes(pick);
  const [, bump] = useState(0);
  const runKey = pick ? withAddons(pick) : '';
  const heroName = pick ? TPL[pick].short.split(' • ')[0] : '';

  const Block = ({ k, when }: { k: string; when: string }) => {
    const t = TPL[k]; const done = doneKeys.has(k);
    return (
      <a className={`rrow ${done ? 'done' : ''}`} href={`#/start/${k}`}>
        <span className="grow"><b>{t.short}</b> <span className="muted">· {when}</span></span>
        <span className="tiny">{done ? '✓' : `${mins(k)} min`}</span>
      </a>
    );
  };

  return (
    <div className="home">
      <div className="row between">
        <div>
          <div className="eyebrow">{dayLong(d)}, {fmtDate(d)}</div>
          <h1>Danas</h1>
        </div>
        <a className="iconbtn" href="#/postavke" aria-label="Postavke">⚙️</a>
      </div>

      <ContextPill d={d} type={days[d]?.type ?? 'slobodan'} shift={days[d]?.shift ?? null} />
      <MacroBar d={d} />
      <NeedCard d={d} />
      <DayTodos d={d} compact />

      {r && (
        <a className="soft row" href="#/run" style={{ textDecoration: 'none', color: 'var(--tx)' }}>
          <div className="grow small"><b>Nedovršeno:</b> {r.title} <span className="muted">· korak {r.i + 1}/{r.steps.length}</span></div>
          <span className="tiny" style={{ color: 'var(--acc)' }}>Nastavi ›</span>
          <button className="btn ghost sm" data-testid="runner-discard" aria-label="Izbriši nedovršeni trening" onClick={async (e) => { e.preventDefault(); if (confirm('Izbrisati nedovršeni trening? Ništa se neće spremiti.')) { await db.kv.delete('runner'); toast('Trening obrisan'); } }}>🗑</button>
        </a>
      )}

      {p.warnings.map((w, i) => <div key={i} className="soft warnline small">{w}</div>)}

      <div className="focus" data-testid="hero">
        <QuickCheck d={d} c={checkin ?? undefined} />
        <div className="focus-div" />
        {pick ? (
          <>
            <div className="eyebrow acc">{pick === p.main?.key ? 'Prijedlog' : 'Tvoj izbor'}</div>
            <div className="focus-title" data-testid="hero-title">{heroName} · ~{mins(runKey)} min</div>
            <div className="small muted" style={{ marginTop: 4 }}>{pick === p.main?.key ? <>{p.reasons[0]}{p.main.when && p.main.when !== 'kad ti paše' ? ` · ${p.main.when}` : ''}</> : opt(pick)?.why}</div>
            {canAdd && <div style={{ marginTop: 14 }}><AddOns tplKey={runKey} onChange={() => bump((n) => n + 1)} /></div>}
          </>
        ) : (
          <div className="focus-title" style={{ fontSize: 20 }}>{p.reasons[0]}</div>
        )}
        {p.options.length > 0 && (
          <div className="opts" data-testid="options">
            <div className="eyebrow" style={{ margin: '16px 0 8px' }}>Ili odaberi</div>
            {p.options.map((o) => (
              <button key={o.key} className={`opt ${o.key === pick ? 'on' : ''} ${o.avoid ? 'avoid' : ''}`} data-testid={`opt-${o.key}`} onClick={() => setSel(o.key)}>
                <span className="opt-h"><b>{TPL[o.key].emoji} {TPL[o.key].short}</b><span className="tiny">{doneKeys.has(o.key) ? '✓ danas' : `~${mins(o.key)} min`}</span>{o.rec && <span className="badge acc">Preporuka</span>}</span>
                <span className="opt-why">{o.why}</span>
              </button>
            ))}
            <button className={`opt ${pick === MOB_ONLY ? 'on' : ''}`} data-testid={`opt-${MOB_ONLY}`} onClick={() => setSel(MOB_ONLY)}>
              <span className="opt-h"><b>{TPL[MOB_ONLY].emoji} {TPL[MOB_ONLY].short}</b><span className="tiny">{doneKeys.has(MOB_ONLY) ? '✓ danas' : `~${mins(MOB_ONLY)} min`}</span></span>
              <span className="opt-why">Za dan odmora: torakalni dio, kukovi i istezanje — bez treninga snage.</span>
            </button>
          </div>
        )}
        <div className="chips" style={{ marginTop: 14, justifyContent: 'center' }}>
          <a className="chip subtle" href={`#/salabahter/t/${canAdd ? pick : 'FB_A'}`}>Šalabahter</a>
        </div>
      </div>

      {pick && (
        <div className="thumb">
          <button className="btn pri big" data-testid="kreni" onClick={() => go(`/start/${runKey}`)}>
            {doneKeys.has(pick) ? '↻ Ponovi' : '▶ Kreni'} · {heroName}
          </button>
        </div>
      )}

      <div className="section-h">Dnevni reseti</div>
      <div className="rlist">{p.blocks.map((b) => <Block key={b.key} k={b.key} when={b.when} />)}</div>

      {backupDue && (
        <div className="soft row">
          <div className="grow small">Prošlo je 7+ dana od zadnje sigurnosne kopije.</div>
          <button className="btn sm" onClick={async () => { if (await backupNow()) toast('Backup spremljen ✅'); }}>Spremi</button>
        </div>
      )}
    </div>
  );
}

const hm = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)}h ${m % 60}m`; };

/** Dnevni kontekst: tip dana/smjena + prozor za jelo u jednoj kapsuli (tap → kalendar). */
function ContextPill({ d, type, shift }: { d: string; type: DayType; shift: DayPlan['shift'] }) {
  const s = useSettings();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);
  const ev = useEvents(addDays(d, -1), addDays(d, 1));
  const last = useLive(() => db.meals.orderBy('ts').last(), [], undefined as Meal | undefined);
  const adj = useKv<EatAdj>('eatAdj', {});
  const fs = fastStatus(now, ev, s, last?.ts ?? null, adj);
  const work = (ev[d] ?? []).find((e) => e.type === 'posao');
  const hh = (t: string) => t.replace(/:00$/, '');
  const dayTxt = shift ? `Smjena${work ? ` ${hh(work.start)}–${hh(work.end)}` : shift === 'jutro' ? ' (jutro)' : ' (popodne)'}` : type === 'slobodan' ? 'Slobodan dan' : DAY_LABEL[type];
  const eat = fs.state === 'jede' ? `Prozor za jelo: ${hm(fs.untilTs - now.getTime())}` : `Post · jelo za ${hm(fs.untilTs - now.getTime())}`;
  return (
    <a className="ctx-pill" href="#/raspored" data-testid="ctx-pill">
      <span>{DAY_EMOJI[type]}</span><span className="grow">{dayTxt} <span className="dot-sep">•</span> {eat}</span><span className="chev">›</span>
    </a>
  );
}

/** Proteini i vlakna u jednom redu (tap → prehrana). */
function MacroBar({ d }: { d: string }) {
  const s = useSettings();
  const meals = useLive(() => db.meals.where('date').equals(d).toArray(), [d], [] as Meal[]);
  const T = targets(s); const tot = sumMeals(meals);
  const Bar = ({ l, v, t, fiber }: { l: string; v: number; t: number; fiber?: boolean }) => (
    <div className="mbar">
      <div className="mbar-l"><span>{l}</span><b>{Math.round(v)}<span className="muted">/{t}g</span></b></div>
      <div className="thin"><div className={fiber ? 'fiber' : ''} style={{ width: `${Math.min(100, (v / t) * 100)}%` }} /></div>
    </div>
  );
  return (
    <a className="macrobar" href="#/prehrana" data-testid="macro">
      <Bar l="Proteini" v={tot.p} t={T.p} />
      <Bar l="Vlakna" v={tot.f} t={T.f} fiber />
    </a>
  );
}

const ENERGY = [1, 2, 3, 4, 5];
/** Brzi check-in u Hero kartici: energija 1–5 i vrat & noge OK / zategnuto. */
function QuickCheck({ d, c }: { d: string; c?: CheckIn }) {
  const save = async (patch: Partial<CheckIn>) => {
    const base = c ?? (await db.checkins.get(addDays(d, -1))) ?? undefined;
    const n: CheckIn = { sleepH: 7, sleepQ: 3, energy: 3, neck: 0, legs: 2, sore: 2, stress: 2, ...(base ?? {}), date: d, redFlag: c?.redFlag ?? false, ...patch, score: 0, ts: Date.now() };
    n.score = readiness(n) ?? 0;
    await db.checkins.put(n);
  };
  const tight = c ? c.neck >= 1 || c.legs >= 4 : null;
  return (
    <div className="qc" data-testid="quick-check">
      <div className="qc-row">
        <span className="qc-l">Energija</span>
        <div className="seg sm">
          {ENERGY.map((v) => <button key={v} className={c?.energy === v ? 'on' : ''} onClick={() => save({ energy: v })} aria-label={`Energija ${v}`}>{v}</button>)}
        </div>
      </div>
      <div className="qc-row">
        <span className="qc-l">Vrat & noge</span>
        <div className="seg sm">
          <button className={tight === false ? 'on' : ''} onClick={() => save({ neck: 0, legs: 2 })}>OK</button>
          <button className={tight === true ? 'on warn' : ''} onClick={() => save({ neck: Math.max(1, c?.neck ?? 1), legs: 4 })}>Zategnuto</button>
        </div>
        <a className="tiny" href="#/checkin" style={{ marginLeft: 'auto', color: 'var(--tx3)' }}>{c ? `${c.score}%` : 'detaljno'} ›</a>
      </div>
    </div>
  );
}

export function Ring({ v, size = 54 }: { v: number; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  const col = v >= 70 ? 'var(--ok)' : v >= 45 ? 'var(--warn)' : 'var(--bad)';
  return (
    <svg width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--bg3)" strokeWidth={6} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={6} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fill="var(--tx)" fontSize={size / 3.6} fontWeight={800}>{v}</text>
    </svg>
  );
}
