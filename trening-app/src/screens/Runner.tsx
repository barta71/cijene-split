import { useEffect, useRef, useState } from 'react';
import { Figure } from '../anim/figure';
import { EX } from '../data/exercises';
import type { Item } from '../data/sessions';
import { db, getSettings, type SetLog } from '../db';
import { progress, type Step, type Variant } from '../engine/build';
import { beep, beepEnd, setAwake, speak, unlockAudio, vibrate } from '../lib/audio';
import { mmss, today } from '../lib/util';
import { Scale, Sheet, Stepper, go, toast } from '../components/ui';

interface R {
  key: string; title: string; kind: string; variant: Variant; energy: number; steps: Step[]; i: number;
  startedAt: number; endAt: number | null; pausedLeft: number | null; prepUntil?: number | null;
  sets: SetLog[]; done: number; skipped: number; items: Item[];
}

const sideTxt = (s?: 'L' | 'D') => (s === 'L' ? 'lijeva' : s === 'D' ? 'desna' : '');

export function Runner() {
  const [r, setR] = useState<R | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [, force] = useState(0);
  const [quit, setQuit] = useState(false);
  const [sure, setSure] = useState(false);
  const said = useRef<Set<string>>(new Set());

  useEffect(() => {
    db.kv.get('runner').then((x) => { setR((x?.value as R) ?? null); setLoaded(true); });
    setAwake(true);
    const iv = setInterval(() => force((n) => n + 1), 200);
    return () => { clearInterval(iv); setAwake(false); };
  }, []);

  const save = (n: R | null) => { setR(n); if (n) db.kv.put({ key: 'runner', value: n }); else db.kv.delete('runner'); };
  const update = (p: Partial<R>) => r && save({ ...r, ...p });

  if (!loaded) return null;
  if (!r) { setTimeout(() => go('/'), 0); return null; }
  if (r.i >= r.steps.length) return <Summary r={r} onDiscard={() => { save(null); go('/'); }} />;

  const step = r.steps[r.i];
  const now = Date.now();
  const nextIdx = r.i + 1;
  const advance = (skipped = false, extra: Partial<R> = {}) => {
    said.current = new Set();
    const ni = nextIdx;
    const ns = r.steps[ni];
    let prepUntil: number | null = null;
    let endAt: number | null = null;
    if (ns && ns.k !== 'set') {
      const prevSame = r.steps[r.i] && r.steps[r.i].k !== 'rest' && (r.steps[r.i] as any).exId === (ns as any).exId && (r.steps[r.i] as any).side === (ns as any).side;
      const needPrep = ns.k === 'timed' && !prevSame;
      prepUntil = needPrep ? Date.now() + 4000 : null;
      endAt = (prepUntil ?? Date.now()) + ns.sec * 1000;
    }
    save({ ...r, ...extra, i: ni, endAt, pausedLeft: null, prepUntil, done: r.done + (skipped ? 0 : 1), skipped: r.skipped + (skipped ? 1 : 0) });
  };

  // inicijaliziraj timer ako je prvi korak vremenski
  if (step.k !== 'set' && r.endAt === null && r.pausedLeft === null) {
    const prepUntil = step.k === 'timed' ? now + 4000 : null;
    setTimeout(() => update({ endAt: (prepUntil ?? Date.now()) + step.sec * 1000, prepUntil }), 0);
  }

  const total = r.steps.length;
  const pct = (r.i / total) * 100;
  const elapsed = (now - r.startedAt) / 1000;

  const exit = () => { setAwake(false); go('/'); };

  return (
    <div className="runner" onClick={unlockAudio}>
      <div className="inner">
        <div className="row between">
          <button className="btn ghost sm" data-testid="run-exit" onClick={() => { setSure(false); setQuit(true); }}>✕ Izlaz</button>
          <div className="tiny">{r.i + 1}/{total} · {mmss(elapsed)}</div>
          <button className="btn ghost sm" onClick={() => save({ ...r, i: Math.max(0, r.i - 1), endAt: null, pausedLeft: null })} disabled={r.i === 0}>↶</button>
        </div>
        <div className="progress"><div style={{ width: `${pct}%` }} /></div>
        {step.k === 'set' && <SetView key={r.i} r={r} step={step} onDone={(log) => advance(false, log ? { sets: [...r.sets, log] } : {})} onSkip={() => advance(true)} save={save} />}
        {step.k === 'timed' && <TimedView key={r.i} r={r} step={step} said={said.current} onDone={(log) => advance(false, log ? { sets: [...r.sets, log] } : {})} onSkip={() => advance(true)} update={update} />}
        {step.k === 'rest' && <RestView key={r.i} r={r} step={step} said={said.current} onDone={() => advance(false)} update={update} />}
      </div>
      <Sheet open={quit} onClose={() => setQuit(false)}>
        <h3 style={{ marginTop: 0 }}>Izlaz iz treninga</h3>
        <button className="btn" style={{ width: '100%' }} data-testid="run-later" onClick={exit}>⏸ Nastavi kasnije</button>
        <button className="btn" style={{ width: '100%', marginTop: 8 }} data-testid="run-finish" onClick={() => { setQuit(false); save({ ...r, i: r.steps.length }); }}>🏁 Završi i spremi ono što sam odradio</button>
        <button className="btn danger" style={{ width: '100%', marginTop: 8 }} data-testid="run-discard" onClick={() => {
          if (!sure) { setSure(true); return; }
          setAwake(false); save(null); toast('Trening obrisan — kao da nisi trenirao'); go('/');
        }}>{sure ? '⚠️ Sigurno? Tapni opet za brisanje' : '🗑 Izbriši — kao da nisam trenirao'}</button>
        <p className="tiny" style={{ margin: '8px 2px 0' }}>Brisanje ne sprema ništa: ni serije, ni napredak, ni trening u rotaciji.</p>
      </Sheet>
    </div>
  );
}

function ExHeader({ exId, side, set, sets, variant }: { exId: string; side?: 'L' | 'D'; set: number; sets: number; variant?: number }) {
  const ex = EX[exId];
  return (
    <div>
      <div className="row between">
        <h1 style={{ fontSize: '1.4rem' }}>{ex.name}</h1>
        <a className="btn ghost sm" href={`#/vjezba/${exId}`} onClick={(e) => { e.preventDefault(); window.open(`#/vjezba/${exId}`, '_self'); }}>ℹ️</a>
      </div>
      <div className="row wrap" style={{ gap: 6 }}>
        {sets > 1 && <span className="badge acc">Serija {set}/{sets}</span>}
        {side && <span className="badge">{side === 'L' ? '⬅️ Lijeva' : 'Desna ➡️'}</span>}
        {variant !== undefined && ex.variants?.[variant] && <span className="badge">{ex.variants[variant]}</span>}
        {ex.tempo && <span className="badge">tempo {ex.tempo}</span>}
      </div>
    </div>
  );
}

function Cues({ exId }: { exId: string }) {
  const ex = EX[exId];
  return (
    <div className="small">
      <div className="note">{ex.cues.slice(0, 3).join(' · ')}</div>
      {ex.neck && <div className="note neck" style={{ marginTop: 6 }}>🛟 {ex.neck}</div>}
    </div>
  );
}

function SetView({ r, step, onDone, onSkip, save }: { r: R; step: Extract<Step, { k: 'set' }>; onDone: (l: SetLog | null) => void; onSkip: () => void; save: (r: R) => void }) {
  const ex = EX[step.exId];
  const prev = [...r.sets].reverse().find((x) => x.exId === step.exId);
  const [kg, setKg] = useState(prev?.kg ?? step.kg ?? 0);
  const [reps, setReps] = useState(prev?.reps ?? step.reps[1]);
  const [rir, setRir] = useState(2);
  const [adj, setAdj] = useState(false);
  const [cfg, setCfg] = useState({ dbStep: 1, dbMaxKg: 15 });
  useEffect(() => { getSettings().then((s) => setCfg({ dbStep: s.dbStep, dbMaxKg: s.dbMaxKg })); }, []);
  useEffect(() => {
    const repTxt = step.reps[0] === step.reps[1] ? `${step.reps[0]}` : `${step.reps[0]} do ${step.reps[1]}`;
    speak(`${step.set === 1 && step.side !== 'D' ? ex.name + '. ' : ''}${step.sets > 1 ? `Serija ${step.set}. ` : ''}${sideTxt(step.side)} ${repTxt} ponavljanja.`);
  }, []);
  const hasKg = step.log && (ex.load === 'db' || ex.load === 'bar' || ex.load === 'kb');
  const repTxt = step.reps[0] === step.reps[1] ? `${step.reps[0]}` : `${step.reps[0]}–${step.reps[1]}`;

  const changeRemaining = (fn: (s: Step) => Step) => {
    const steps = r.steps.map((s, i) => (i >= r.i && s.k !== 'rest' && s.idx === step.idx ? fn(s) : s));
    save({ ...r, steps });
  };
  const setVariant = (d: number) => {
    const max = (ex.variants?.length ?? 1) - 1;
    const v = Math.min(max, Math.max(0, (step.variant ?? 0) + d));
    changeRemaining((s) => ({ ...s, variant: v }) as Step);
    toast(ex.variants?.[v] ?? '');
  };
  const swap = (to: string) => { changeRemaining((s) => ({ ...s, exId: to }) as Step); setAdj(false); };
  const skipExercise = () => {
    let j = r.i; while (j < r.steps.length && (r.steps[j].idx === step.idx)) j++;
    save({ ...r, i: j, endAt: null, pausedLeft: null, skipped: r.skipped + (j - r.i) });
    setAdj(false);
  };

  return (
    <>
      <ExHeader exId={step.exId} side={step.side} set={step.set} sets={step.sets} variant={step.variant} />
      <Figure spec={ex.anim} className="fig" />
      <div className="card" style={{ margin: 0, textAlign: 'center' }}>
        <div className="kpi">{repTxt} <span style={{ fontSize: '1rem', fontWeight: 500 }}>pon.{ex.perSide ? ' / strana' : ''}</span></div>
        {step.log && <div className="small muted">{hasKg ? `${kg} kg · ` : ''}ostavi {step.rir} pon. u rezervi (RIR)</div>}
        {!step.log && <div className="small muted">kontrolirano, bez žurbe</div>}
      </div>
      <Cues exId={step.exId} />
      {step.log && (
        <div className="col">
          <div className="grid2">
            <Stepper value={reps} onChange={setReps} label="ponavljanja" min={0} max={60} />
            {hasKg && ex.load !== 'kb' ? <Stepper value={kg} onChange={setKg} step={ex.load === 'bar' ? 2.5 : cfg.dbStep} min={0} max={ex.load === 'db' ? cfg.dbMaxKg : 300} label="kg" /> :
              <div className="stepper"><div className="v">{hasKg ? `${kg}` : '—'}<small>{hasKg ? 'kg (girja)' : 'tjelesna težina'}</small></div></div>}
          </div>
          <div className="tiny">Koliko ti je ponavljanja ostalo u rezervi?</div>
          <Scale value={rir} onChange={setRir} opts={[{ v: 0, e: '0', l: 'otkaz' }, { v: 1, e: '1' }, { v: 2, e: '2' }, { v: 3, e: '3+', l: 'lako' }]} />
        </div>
      )}
      <div className="grow" />
      <button className="btn pri big" onClick={() => { vibrate(40); beep(1046, 80); onDone(step.log ? { exId: step.exId, set: step.set, side: step.side, reps, kg: hasKg ? kg : undefined, rir, variant: step.variant } : null); }}>
        ✓ {step.log ? 'Serija gotova' : 'Gotovo'}
      </button>
      <div className="grid2">
        <button className="btn" onClick={onSkip}>⏭ Preskoči</button>
        <button className="btn" onClick={() => setAdj(true)}>⚙️ Prilagodi</button>
      </div>
      <Sheet open={adj} onClose={() => setAdj(false)}>
        <h2 style={{ marginTop: 0 }}>Prilagodi · {ex.name}</h2>
        {ex.variants && (
          <>
            <div className="small muted">Varijanta: <b style={{ color: 'var(--tx)' }}>{ex.variants[step.variant ?? 0]}</b></div>
            <div className="grid2" style={{ margin: '8px 0' }}>
              <button className="btn" onClick={() => setVariant(-1)} disabled={(step.variant ?? 0) <= 0}>⬇️ Lakše</button>
              <button className="btn" onClick={() => setVariant(1)} disabled={(step.variant ?? 0) >= ex.variants.length - 1}>⬆️ Teže</button>
            </div>
          </>
        )}
        {ex.alt && ex.alt.length > 0 && (
          <>
            <div className="small muted">Zamijeni vježbu (ne paše / boli / nema opreme):</div>
            <div className="list" style={{ margin: '8px 0' }}>
              {ex.alt.map((a) => <button key={a} className="item" onClick={() => swap(a)}><span className="em">🔁</span><span className="grow" style={{ textAlign: 'left' }}>{EX[a].name}</span></button>)}
            </div>
          </>
        )}
        <button className="btn" style={{ width: '100%', marginTop: 6 }} onClick={skipExercise}>⏭ Preskoči ostatak ove vježbe</button>
        <button className="btn danger" style={{ width: '100%', marginTop: 8 }} onClick={() => { save({ ...r, i: r.steps.length }); setAdj(false); }}>🏁 Završi trening sada</button>
      </Sheet>
    </>
  );
}

function useTimer(r: R, update: (p: Partial<R>) => void) {
  const now = Date.now();
  const paused = r.pausedLeft !== null;
  const prep = !paused && r.prepUntil && now < r.prepUntil ? (r.prepUntil - now) / 1000 : 0;
  const left = paused ? r.pausedLeft! : r.endAt ? Math.max(0, (r.endAt - now) / 1000) : 0;
  const toggle = () => {
    if (paused) update({ endAt: Date.now() + r.pausedLeft! * 1000, pausedLeft: null, prepUntil: null });
    else update({ pausedLeft: left, endAt: null });
  };
  const addSec = (s: number) => { if (paused) update({ pausedLeft: r.pausedLeft! + s }); else if (r.endAt) update({ endAt: r.endAt + s * 1000 }); };
  return { paused, prep, left, toggle, addSec };
}

function RingTimer({ left, total, label, color = 'var(--acc)', sub }: { left: number; total: number; label?: string; color?: string; sub?: string }) {
  const R0 = 96, c = 2 * Math.PI * R0;
  return (
    <div className="ring">
      <svg width={210} height={210}>
        <circle cx={105} cy={105} r={R0} stroke="var(--bg3)" strokeWidth={12} fill="none" />
        <circle cx={105} cy={105} r={R0} stroke={color} strokeWidth={12} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - left / Math.max(1, total))} strokeLinecap="round" transform="rotate(-90 105 105)" style={{ transition: 'stroke-dashoffset .2s linear' }} />
      </svg>
      <div className="t">{label && <div className="small muted">{label}</div>}<b>{mmss(left)}</b>{sub && <div className="tiny">{sub}</div>}</div>
    </div>
  );
}

function TimedView({ r, step, said, onDone, onSkip, update }: { r: R; step: Extract<Step, { k: 'timed' }>; said: Set<string>; onDone: (l: SetLog | null) => void; onSkip: () => void; update: (p: Partial<R>) => void }) {
  const ex = EX[step.exId];
  const { paused, prep, left, toggle, addSec } = useTimer(r, update);
  const once = (k: string, fn: () => void) => { if (!said.has(k)) { said.add(k); fn(); } };
  const elapsed = step.sec - left;
  if (!paused && r.endAt) {
    if (prep > 0) {
      once('prep', () => speak(`${step.phase && step.phase !== 'Pasivno' ? '' : ex.name + '. '}${sideTxt(step.side)}${step.phase ? '. ' + step.phase : ''}. Pripremi se.`));
      const p = Math.ceil(prep); if (p <= 3) once('pb' + p, () => beep(660, 90));
    } else {
      once('go', () => {
        beep(990, 160); vibrate(60);
        if (step.phase === 'PAILs') speak('PAILs. Pritisni dvadeset do trideset posto.');
        else if (step.phase === 'RAILs') speak('RAILs. Aktivno dublje.');
        else if (step.phase === 'Opusti') speak('Opusti. Izdahni i spusti se dublje.');
        else if (step.phase === 'Pasivno') speak('Pasivno. Opusti se u položaju.');
        else speak('Kreni.');
      });
      if (step.phase === 'PAILs') { if (elapsed >= 3) once('p50', () => speak('Pedeset posto.')); if (elapsed >= 6) once('p80', () => speak('Osamdeset posto.')); }
      if (step.sec >= 30 && Math.ceil(left) === Math.ceil(step.sec / 2)) once('half', () => speak(step.side ? 'Pola.' : 'Pola vremena.'));
      const L = Math.ceil(left);
      if (L <= 3 && L > 0) once('b' + L, () => beep(880, 90));
      if (left <= 0) once('end', () => { beepEnd(); vibrate([80, 60, 80]); setTimeout(() => onDone(step.log ? { exId: step.exId, set: step.set, side: step.side, sec: step.sec, variant: step.variant } : null), 350); });
    }
  }
  const col = step.phase === 'PAILs' ? 'var(--warn)' : step.phase === 'RAILs' ? 'var(--warn)' : 'var(--acc)';
  return (
    <>
      <ExHeader exId={step.exId} side={step.side} set={step.set} sets={step.phase ? 1 : step.sets} variant={step.variant} />
      {step.phase && <div className={`phase ${step.phase}`}>{step.phase}{step.phase !== 'Pasivno' && step.sets > 1 ? ` · krug ${step.set}/${step.sets}` : ''}</div>}
      <Figure spec={ex.anim} className="fig" speed={step.phase === 'Pasivno' || step.phase === 'Opusti' ? 0.4 : 1} />
      {step.phaseHint ? <div className="note small">{step.phaseHint}</div> : <Cues exId={step.exId} />}
      {prep > 0 ? <RingTimer left={prep} total={4} label="Pripremi se" color="var(--tx3)" /> : <RingTimer left={left} total={step.sec} color={col} label={paused ? 'Pauza' : undefined} />}
      <div className="grow" />
      <div className="grid3">
        <button className="btn" onClick={toggle}>{paused ? '▶ Nastavi' : '⏸ Pauza'}</button>
        <button className="btn" onClick={() => addSec(15)}>+15 s</button>
        <button className="btn" onClick={onSkip}>⏭ Dalje</button>
      </div>
    </>
  );
}

function RestView({ r, step, said, onDone, update }: { r: R; step: Extract<Step, { k: 'rest' }>; said: Set<string>; onDone: () => void; update: (p: Partial<R>) => void }) {
  const { paused, left, toggle, addSec } = useTimer(r, update);
  const nx = r.steps.slice(r.i + 1).find((s) => s.k !== 'rest') as Exclude<Step, { k: 'rest' }> | undefined;
  const once = (k: string, fn: () => void) => { if (!said.has(k)) { said.add(k); fn(); } };
  if (!paused && r.endAt) {
    once('start', () => speak(step.sec <= 20 ? `Prijelaz. Sljedeće: ${step.next}.` : `Odmor ${step.sec} sekundi.`));
    const L = Math.ceil(left);
    if (step.sec > 20 && L === 10) once('10', () => speak(`Još deset sekundi. Sljedeće: ${step.next}.`));
    if (L <= 3 && L > 0) once('b' + L, () => beep(880, 90));
    if (left <= 0) once('end', () => { beepEnd(); vibrate([80, 60, 80]); setTimeout(onDone, 300); });
  }
  return (
    <>
      <h1 style={{ fontSize: '1.4rem', textAlign: 'center', marginTop: 8 }}>{step.sec <= 20 ? 'Prijelaz ⚡' : 'Odmor 😮‍💨'}</h1>
      {step.round && <div className="tiny" style={{ textAlign: 'center' }}>{step.round}</div>}
      <RingTimer left={left} total={step.sec} label={paused ? 'Pauza' : 'diši kroz nos'} />
      <div className="grid3">
        <button className="btn" onClick={toggle}>{paused ? '▶' : '⏸'}</button>
        <button className="btn" onClick={() => addSec(15)}>+15 s</button>
        <button className="btn pri" onClick={onDone}>Kreni ▶</button>
      </div>
      {nx && (
        <div className="card" style={{ margin: 0 }}>
          <div className="tiny">SLJEDEĆE</div>
          <div className="row">
            <div style={{ width: 110, flexShrink: 0 }}><Figure spec={EX[nx.exId].anim} className="fig sm" /></div>
            <div><b>{EX[nx.exId].name}</b>{nx.side && <div className="tiny">{nx.side === 'L' ? 'lijeva strana' : 'desna strana'}</div>}<div className="tiny">{EX[nx.exId].cues[0]}</div></div>
          </div>
        </div>
      )}
    </>
  );
}

function Summary({ r, onDiscard }: { r: R; onDiscard: () => void }) {
  const [feel, setFeel] = useState(4);
  const [note, setNote] = useState('');
  const dur = Math.round((Date.now() - r.startedAt) / 1000);
  const logged = r.sets.filter((s) => s.reps !== undefined);
  const vol = logged.reduce((a, s) => a + (s.reps ?? 0) * (s.kg ?? 0), 0);
  useEffect(() => { speak('Bravo. Trening završen.'); setAwake(false); }, []);
  const finish = async () => {
    await db.logs.add({ date: today(), ts: Date.now(), key: r.key, title: r.title, kind: r.kind, durationSec: dur, done: r.done, skipped: r.skipped, total: r.steps.length, sets: r.sets, feel, note: note || undefined, version: r.variant });
    const s = await getSettings();
    for (const it of r.items) {
      const ids = new Set(r.sets.map((x) => x.exId));
      if (!ids.has(it.ex)) continue;
      const cur = await db.exstate.get(it.ex);
      const n = progress(it.ex, r.sets, it.reps, cur ?? (it.v !== undefined || it.kg !== undefined ? { exId: it.ex, variant: it.v ?? 0, kg: it.kg, updated: 0 } : undefined), s);
      if (n) await db.exstate.put(n);
    }
    // zamijenjene vježbe (swap) također napreduju
    for (const exId of new Set(r.sets.map((x) => x.exId))) {
      if (r.items.some((it) => it.ex === exId)) continue;
      const cur = await db.exstate.get(exId);
      const n = progress(exId, r.sets, [8, 12], cur, s); if (n) await db.exstate.put(n);
    }
    await db.kv.delete('runner');
    toast('Spremljeno ✅');
    go('/');
  };
  return (
    <>
      <div style={{ textAlign: 'center', fontSize: 64, marginTop: 20 }}>🏁</div>
      <h1 style={{ textAlign: 'center' }}>Gotovo!</h1>
      <p className="muted" style={{ textAlign: 'center' }}>{r.title}</p>
      <div className="grid3">
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{Math.round(dur / 60)}′</div><div className="tiny">trajanje</div></div>
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{r.done}</div><div className="tiny">odrađeno</div></div>
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{vol ? Math.round(vol) : r.skipped}</div><div className="tiny">{vol ? 'kg volumen' : 'preskočeno'}</div></div>
      </div>
      <div className="card">
        <h3>Kako je bilo?</h3>
        <Scale value={feel} onChange={setFeel} opts={[{ v: 1, e: '😫' }, { v: 2, e: '😕' }, { v: 3, e: '😐' }, { v: 4, e: '🙂' }, { v: 5, e: '🔥' }]} />
        <textarea className="input" style={{ marginTop: 10, minHeight: 70 }} placeholder="Bilješka (npr. vrat ok, lijevi kuk zateže…)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {logged.length > 0 && <p className="tiny">Progresija se računa automatski: kad dosegneš gornji broj ponavljanja s rezervom, sljedeći put dobiješ teže (kg ili varijanta).</p>}
      <div className="grow" />
      <button className="btn pri big" onClick={finish}>💾 Spremi</button>
      <button className="btn ghost" onClick={() => { if (confirm('Odbaciti ovaj trening bez spremanja?')) onDiscard(); }}>Odbaci</button>
    </>
  );
}
