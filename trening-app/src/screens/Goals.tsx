import { useState } from 'react';
import { BENCH_AUTO, BENCH_CHECK, BENCH_INFO, GOALS, LEVELS, LV_EMOJI, type Goal } from '../data/goals';
import { db, useLive, useSettings } from '../db';
import { fmtDate, today } from '../lib/util';
import { Sheet, Top, toast } from '../components/ui';

type Res = { date: string; v: number };
interface GoalData { res: Record<string, Res[]>; check: Record<string, boolean> }
const getG = async (): Promise<GoalData> => ({ res: {}, check: {}, ...((await db.kv.get('goals'))?.value as GoalData | undefined) });
const putG = (g: GoalData) => db.kv.put({ key: 'goals', value: g });

const unitL = (u: Goal['unit']) => (u === 's' ? 's' : u === 'kg' ? 'kg' : 'pon.');

export function GoalsScreen() {
  const s = useSettings();
  const bw = s.kg || 80;
  const g = useLive(getG, [], { res: {}, check: {} } as GoalData);
  const [open, setOpen] = useState<Goal | null>(null);
  const [info, setInfo] = useState(false);
  const lvOf = (x: Goal) => (x.unit === 'kg' ? x.lv.map((m) => Math.round((m * bw) / 2.5) * 2.5) : x.lv) as number[];
  const best = (id: string) => Math.max(0, ...(g.res[id] ?? []).map((r) => r.v));

  const autoOk = BENCH_AUTO.map((a) => best(a.goal) >= a.min);
  const ready = autoOk.every(Boolean) && BENCH_CHECK.every((c) => g.check[c.id]);
  const total = GOALS.reduce((a, x) => a + lvOf(x).filter((l) => best(x.id) >= l).length, 0);
  const groups = [...new Set(GOALS.map((x) => x.group))];

  return (
    <div>
      <Top title="🎯 Ciljevi" />
      <p className="small muted" style={{ marginTop: 0 }}>Što bi momak od 24 godine trebao moći. Testiraj se jednom u 2–4 tjedna, odmoran, i upiši najbolji rezultat. Prilagođeno tvojoj opremi i vratu (bez šipke na leđima i bez potisaka iznad glave).</p>

      <div className={`card ${ready ? 'hero' : ''}`}>
        <div className="row between"><h2 style={{ margin: 0 }}>🏋️ Spreman za bench?</h2><b>{ready ? '✅ DA' : '⏳ Još ne'}</b></div>
        <div className="col" style={{ gap: 6, marginTop: 8 }}>
          {BENCH_AUTO.map((a, i) => (
            <div key={a.goal} className="row small" style={{ gap: 8 }}><span>{autoOk[i] ? '✅' : '⬜'}</span><span className="grow">{a.label}</span><span className="tiny">{best(a.goal) || '–'} / {a.min}</span></div>
          ))}
          {BENCH_CHECK.map((c) => (
            <button key={c.id} className="row small" style={{ gap: 8, background: 'none', border: 0, color: 'var(--tx)', padding: 0, textAlign: 'left', font: 'inherit' }}
              onClick={() => putG({ ...g, check: { ...g.check, [c.id]: !g.check[c.id] } })}>
              <span>{g.check[c.id] ? '✅' : '⬜'}</span><span className="grow">{c.label}</span>
            </button>
          ))}
        </div>
        <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setInfo(!info)}>{info ? 'Sakrij' : 'ℹ️ Zašto baš to i kako krenuti'}</button>
        {info && BENCH_INFO.map((t, i) => <p key={i} className="small" style={{ margin: '6px 0' }}>{t}</p>)}
      </div>

      <div className="card row between"><span className="small">Osvojeno razina</span><b>{total} / {GOALS.length * 3} {LV_EMOJI[2]}</b></div>

      {groups.map((gr) => (
        <div key={gr}>
          <h3 style={{ margin: '14px 0 4px' }}>{gr}</h3>
          {GOALS.filter((x) => x.group === gr).map((x) => {
            const lv = lvOf(x); const b = best(x.id);
            const got = lv.filter((l) => b >= l).length;
            const next = lv[got];
            const pct = Math.min(1, b / lv[2]);
            return (
              <button key={x.id} className="card" style={{ width: '100%', textAlign: 'left', color: 'var(--tx)', padding: 12, margin: '6px 0' }} onClick={() => setOpen(x)} data-testid={`goal-${x.id}`}>
                <div className="row between"><b className="small">{x.emoji} {x.name}</b><span>{got ? LV_EMOJI[got - 1] : ''} <b>{b || '–'}</b> <span className="tiny">{unitL(x.unit)}</span></span></div>
                <div className="progress" style={{ height: 6, marginTop: 6 }}><div style={{ width: `${pct * 100}%`, background: got === 3 ? 'var(--ok)' : 'var(--acc)' }} /></div>
                <div className="tiny" style={{ marginTop: 4 }}>{lv.map((l, i) => `${LV_EMOJI[i]} ${l}`).join('  ·  ')}{next ? `  →  do razine ${LEVELS[got]}: još ${Math.round((next - b) * 10) / 10}` : '  ·  sve osvojeno 🏆'}</div>
              </button>
            );
          })}
        </div>
      ))}

      <GoalSheet goal={open} g={g} lv={open ? lvOf(open) : []} onClose={() => setOpen(null)} />
    </div>
  );
}

function GoalSheet({ goal, g, lv, onClose }: { goal: Goal | null; g: GoalData; lv: number[]; onClose: () => void }) {
  const [v, setV] = useState('');
  if (!goal) return null;
  const hist = [...(g.res[goal.id] ?? [])].reverse();
  const save = async () => {
    const n = parseFloat(v.replace(',', '.'));
    if (!(n > 0)) { toast('Upiši broj'); return; }
    const prev = Math.max(0, ...(g.res[goal.id] ?? []).map((r) => r.v));
    await putG({ ...g, res: { ...g.res, [goal.id]: [...(g.res[goal.id] ?? []), { date: today(), v: n }] } });
    const lvNew = lv.filter((l) => n >= l && prev < l).length;
    toast(n > prev ? (lvNew ? `Nova razina ${LV_EMOJI[lv.filter((l) => n >= l).length - 1]} 🎉` : 'Novi rekord 💪') : 'Upisano ✅');
    setV(''); onClose();
  };
  return (
    <Sheet open onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>{goal.emoji} {goal.name}</h2><button className="btn ghost sm" onClick={onClose}>✕</button></div>
      <p className="small">{goal.how}</p>
      <p className="tiny">💡 {goal.why}</p>
      <div className="tiny">{lv.map((l, i) => `${LV_EMOJI[i]} ${LEVELS[i]}: ${l} ${unitL(goal.unit)}`).join(' · ')}</div>
      <div className="row" style={{ gap: 8, marginTop: 10 }}>
        <input className="input grow" inputMode="decimal" placeholder={`Rezultat (${unitL(goal.unit)})`} value={v} onChange={(e) => setV(e.target.value)} data-testid="goal-input" />
        <button className="btn pri" onClick={save}>✓ Upiši</button>
      </div>
      {goal.ex && <a className="btn ghost sm" style={{ marginTop: 8 }} href={`#/vjezba/${goal.ex}`}>📖 Kako se radi vježba</a>}
      {hist.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div className="small muted">Povijest</div>
          {hist.slice(0, 8).map((r, i) => (
            <div key={i} className="row between tiny" style={{ padding: '3px 0' }}>
              <span>{fmtDate(r.date)}</span><b>{r.v} {unitL(goal.unit)}</b>
              <button className="btn ghost sm" style={{ minHeight: 0, padding: '0 6px' }} onClick={async () => { const all = g.res[goal.id] ?? []; const idx = all.length - 1 - i; await putG({ ...g, res: { ...g.res, [goal.id]: all.filter((_, j) => j !== idx) } }); }}>🗑</button>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
