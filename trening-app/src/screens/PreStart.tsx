import { useMemo, useState } from 'react';
import { Guide } from '../components/Guide';
import { Figure } from '../anim/figure';
import { EX } from '../data/exercises';
import { TPL } from '../data/sessions';
import { db, useLive, useSettings, type ExState } from '../db';
import { adapt, buildSteps, estimateMin, VARIANT_LABEL, type Variant } from '../engine/build';
import { unlockAudio, loadAudioCfg } from '../lib/audio';
import { Scale, Top, go } from '../components/ui';
import { AddOns } from '../components/AddOns';

export function PreStart({ tplKey }: { tplKey: string }) {
  const t = TPL[tplKey];
  const s = useSettings();
  const [time, setTime] = useState<number | null>(null);
  const [energy, setEnergy] = useState(3);
  const st = useLive(() => db.exstate.toArray(), [], [] as ExState[]);
  const stMap = useMemo(() => Object.fromEntries(st.map((x) => [x.exId, x])), [st]);
  const mins = useMemo(() => {
    const o: Record<Variant, number> = { full: 0, short: 0, min: 0 };
    (['full', 'short', 'min'] as Variant[]).forEach((v) => { o[v] = estimateMin(adapt(t, { variant: v, energy }), s); });
    return o;
  }, [t, energy, s]);
  const auto: Variant = time === null ? 'full' : time >= mins.full - 3 ? 'full' : time >= mins.short - 2 ? 'short' : 'min';
  const [picked, setPicked] = useState<Variant | null>(null);
  const variant = picked ?? auto;
  const items = adapt(t, { variant, energy });
  if (!t) return <div>Nepoznat trening.</div>;

  const start = async () => {
    unlockAudio(); await loadAudioCfg();
    const steps = buildSteps(items, s, stMap, energy);
    await db.kv.put({ key: 'runner', value: { key: t.key, title: t.title, kind: t.kind, variant, energy, steps, i: 0, startedAt: Date.now(), endAt: null, pausedLeft: null, sets: [], done: 0, skipped: 0, items } });
    go('/run');
  };

  return (
    <div>
      <Top title={`${t.emoji} ${t.short}`} />
      <p className="muted small">{t.desc}</p>
      <Guide tplKey={t.key} />
      <div className="card">
        <h3>⏱️ Koliko imaš vremena?</h3>
        <div className="chips">
          {[15, 25, 35, 45].map((m) => <button key={m} className={`chip ${time === m ? 'on' : ''}`} onClick={() => { setTime(m); setPicked(null); }}>{m === 45 ? '45+' : m} min</button>)}
        </div>
        <h3 style={{ marginTop: 12 }}>🔋 Energija</h3>
        <Scale value={energy} onChange={setEnergy} opts={[{ v: 1, e: '🪫' }, { v: 2, e: '😮‍💨' }, { v: 3, e: '😐' }, { v: 4, e: '🙂' }, { v: 5, e: '⚡' }]} />
        {energy <= 2 && <p className="tiny" style={{ marginTop: 6 }}>Umoran si: manje serija, više rezerve (RIR 2–3), bez skokova, duži odmori.</p>}
      </div>
      <AddOns tplKey={t.key} onChange={(k) => location.replace(`#/start/${k}`)} />
      <div className="grid3">
        {(['full', 'short', 'min'] as Variant[]).map((v) => (
          <button key={v} className={`card ${variant === v ? (v === 'full' ? 'hero' : 'amber-on') : ''}`} style={{ margin: 0, textAlign: 'center', cursor: 'pointer', borderColor: variant === v && v === 'full' ? 'var(--acc)' : undefined }} onClick={() => setPicked(v)}>
            <div style={{ fontWeight: 700 }}>{VARIANT_LABEL[v]}</div>
            <div className="kpi" style={{ fontSize: '1.4rem' }}>{mins[v]}′</div>
            {v === auto && time !== null && <div className="tiny" style={{ color: 'var(--acc)' }}>preporučeno</div>}
          </button>
        ))}
      </div>
      <h2>Što te čeka ({items.length} vježbi)</h2>
      <div className="list">
        {items.map((it, i) => {
          const ex = EX[it.ex];
          const vIdx = stMap[it.ex]?.variant ?? it.v;
          return (
            <a key={i} className="item" href={`#/vjezba/${it.ex}`} style={{ padding: 6 }}>
              <div style={{ width: 74, flexShrink: 0 }}><Figure spec={ex.anim} frame={ex.anim.frames.length > 1 ? 1 : 0} className="fig sm" /></div>
              <div className="grow">
                <div style={{ fontWeight: 600, fontSize: '.95rem' }}>{ex.name}</div>
                <div className="tiny">
                  {ex.mode === 'pails' ? `PAILs/RAILs · ${ex.perSide ? 'obje strane' : ''}` :
                    `${it.sets ?? 1} × ${it.sec ? `${it.sec} s` : it.reps ? (it.reps[0] === it.reps[1] ? it.reps[0] : `${it.reps[0]}–${it.reps[1]}`) : ''}${ex.perSide ? ' / strana' : ''}`}
                  {it.role === 'warm' ? ' · zagrijavanje' : ''}
                </div>
                {vIdx !== undefined && ex.variants?.[vIdx] && <div className="tiny" style={{ color: 'var(--acc)' }}>{ex.variants[vIdx]}</div>}
              </div>
            </a>
          );
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 8, marginTop: 12 }}>
        <button className="btn pri big" onClick={start}>▶ Kreni · {VARIANT_LABEL[variant]} ~{mins[variant]} min</button>
      </div>
      <p className="tiny" style={{ textAlign: 'center' }}><a href={`#/salabahter/t/${t.key.replace(/_(M?S?)$/, '')}`}>🖨️ Šalabahter za ovaj trening</a></p>
    </div>
  );
}
