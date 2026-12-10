import { useMemo, useState } from 'react';
import { Figure } from '../anim/figure';
import { CAT_LABEL, EX, EXERCISES, type Cat } from '../data/exercises';
import { TPL } from '../data/sessions';
import { useSettings } from '../db';
import { adapt, estimateMin } from '../engine/build';
import { dItem, deleteCustom, emptyDraft, fromTemplate, parseTraining, saveCustom, toTemplate, trainingPrompt, useCustom, type Draft } from '../lib/custom';
import { GEMINI_URL } from '../lib/gemini';
import { Chips, Sheet, Stepper, Toggle, Top, go, toast } from '../components/ui';

const EMOJIS = ['💪', '🔥', '⚡', '🦵', '🍑', '🧘', '🏋️', '🧤', '🤖'];

export function BuilderScreen({ editKey }: { editKey?: string }) {
  const list = useCustom();
  const [draft, setDraft] = useState<Draft | null>(() => (editKey && TPL[editKey] ? fromTemplate(TPL[editKey]) : null));
  if (draft) return <Editor init={draft} onClose={() => { setDraft(null); if (editKey) go('/slozi'); }} />;
  return (
    <div>
      <Top title="🛠️ Složi trening" />
      <button className="btn pri big" style={{ width: '100%' }} onClick={() => setDraft(emptyDraft())}>＋ Složi sam od vježbi</button>
      <GeminiTraining onDraft={setDraft} />

      <h3 style={{ margin: '16px 0 6px' }}>Moji treninzi</h3>
      {!list.length && <p className="small muted">Još nemaš svojih treninga. Složi jedan sam ili pitaj Gemini.</p>}
      {list.map((t) => (
        <div key={t.key} className="card" style={{ padding: 12 }}>
          <div className="row between"><b>{t.emoji} {t.short}</b><span className="tiny">{t.items.filter((i) => i.role !== 'warm').length} vježbi</span></div>
          <div className="tiny" style={{ margin: '4px 0 8px' }}>{t.items.filter((i) => i.role !== 'warm').map((i) => EX[i.ex]?.name).join(' · ')}</div>
          <div className="row" style={{ gap: 6 }}>
            <a className="btn pri grow" href={`#/start/${t.key}`} data-testid="custom-start">▶ Kreni</a>
            <button className="btn" onClick={() => setDraft(fromTemplate(t))}>✏️</button>
            <button className="btn danger" onClick={async () => { if (confirm(`Obrisati „${t.short}"?`)) { await deleteCustom(t.key); toast('Obrisano'); } }}>🗑</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function GeminiTraining({ onDraft }: { onDraft: (d: Draft) => void }) {
  const [wish, setWish] = useState('');
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(trainingPrompt(wish)); setCopied(true); toast('Upit kopiran 📋'); }
    catch { setManual(null); toast('Ne mogu kopirati — probaj opet'); }
  };
  const load = (txt: string) => {
    const d = parseTraining(txt);
    if (d) { setErr(''); setManual(null); onDraft(d); toast('Trening učitan — provjeri i spremi'); }
    else setErr(txt.trim() ? 'Ne prepoznajem trening u ovom tekstu. U Geminiju tapni Kopiraj ispod odgovora.' : 'Međuspremnik je prazan.');
  };
  const paste = async () => {
    try { load(await navigator.clipboard.readText()); }
    catch { setManual(''); setErr('Ne mogu sam pročitati. Dugo pritisni polje → Zalijepi.'); }
  };
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>🤖 Pitaj Gemini da složi trening</h3>
      <div className="small muted">1. Napiši što želiš · 2. Kopiraj upit i pošalji ga Geminiju · 3. Kopiraj njegov odgovor i zalijepi ovdje.</div>
      <textarea className="input" rows={2} style={{ marginTop: 8 }} placeholder="npr. 30 min, noge i trup, bez skokova, želim se zadihati" value={wish} onChange={(e) => setWish(e.target.value)} />
      <div className="chips" style={{ marginTop: 6 }}>
        {['20 min cijelo tijelo, kružno', '40 min gornji dio + trup', 'Noge za golmana, eksplozivno', 'Mobilnost kukova 15 min', 'Prije padela, lagano'].map((x) => <button key={x} className="chip" onClick={() => setWish(x)}>{x}</button>)}
      </div>
      <div className="grid2" style={{ marginTop: 8 }}>
        <button className="btn" onClick={copy}>{copied ? '✅ Kopirano' : '📋 Kopiraj upit'}</button>
        <a className="btn" href={GEMINI_URL} target="_blank" rel="noreferrer">✨ Otvori Gemini</a>
      </div>
      <button className="btn pri" style={{ width: '100%', marginTop: 8 }} onClick={paste}>📥 Zalijepi odgovor</button>
      <button className="btn ghost sm" style={{ marginTop: 4 }} onClick={() => { setManual(''); setErr(''); }}>✍️ ručno</button>
      {err && <div className="card warn small">{err}</div>}
      {manual !== null && (
        <>
          <textarea className="input" rows={5} data-testid="tr-paste" placeholder="Zalijepi Geminijev odgovor" value={manual} onChange={(e) => setManual(e.target.value)} />
          <button className="btn pri" style={{ width: '100%', marginTop: 6 }} disabled={!manual.trim()} onClick={() => load(manual)}>✓ Učitaj trening</button>
        </>
      )}
    </div>
  );
}

function Editor({ init, onClose }: { init: Draft; onClose: () => void }) {
  const s = useSettings();
  const [d, setD] = useState<Draft>(init);
  const [pick, setPick] = useState(init.items.length === 0);
  const up = (p: Partial<Draft>) => setD({ ...d, ...p });
  const upItem = (i: number, p: Partial<Draft['items'][0]>) => up({ items: d.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const move = (i: number, dir: number) => { const a = [...d.items]; const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; up({ items: a }); };
  const tpl = useMemo(() => toTemplate(d), [d]);
  const mins = d.items.length ? estimateMin(adapt(tpl, { variant: 'full', energy: 3 }), s) : 0;
  const circ = d.circuit && tpl.items.some((i) => i.g);

  const save = async (start: boolean) => {
    if (!d.items.length) { toast('Dodaj barem jednu vježbu'); return; }
    if (!d.name.trim()) { toast('Upiši ime treninga'); return; }
    const t = toTemplate(d);
    await saveCustom(t);
    toast('Spremljeno ✅');
    if (start) go(`/start/${t.key}`); else onClose();
  };

  return (
    <div>
      <Top title={init.key ? '✏️ Uredi trening' : '🛠️ Novi trening'} back={false} right={<button className="btn sm" onClick={onClose}>✕</button>} />
      {d.comment && <div className="card small">🤖 {d.comment}</div>}
      <input className="input" placeholder="Ime (npr. Brzi krug za noge)" value={d.name} onChange={(e) => up({ name: e.target.value })} data-testid="tr-name" />
      <div className="chips" style={{ margin: '8px 0' }}>{EMOJIS.map((e) => <button key={e} className={`chip ${d.emoji === e ? 'on' : ''}`} onClick={() => up({ emoji: e })}>{e}</button>)}</div>
      <Toggle on={d.warm} onChange={(v) => up({ warm: v })} label="Zagrijavanje (~5 min)" hint="Disanje, mačka-krava, CARs, najbolje istezanje svijeta" />
      <Toggle on={d.circuit} onChange={(v) => up({ circuit: v })} label="Kružno (sve vježbe redom, pa ponovi)" hint="Kratki odmori, zadišeš se. Isključi za klasične serije." />
      {d.circuit && (
        <div className="grid2" style={{ marginTop: 6 }}>
          <div><div className="tiny">Krugova</div><Stepper value={d.rounds} min={1} max={10} onChange={(v) => up({ rounds: v })} /></div>
          <div><div className="tiny">Odmor nakon kruga</div><Stepper value={d.groupRest} step={15} min={0} max={300} label="s" onChange={(v) => up({ groupRest: v })} /></div>
        </div>
      )}

      <h3 style={{ margin: '14px 0 4px' }}>Vježbe ({d.items.length}){mins ? <span className="tiny"> · ~{mins} min</span> : null}</h3>
      {d.items.map((it, i) => {
        const e = EX[it.ex];
        return (
          <div key={i} className="card" style={{ padding: 10, margin: '6px 0' }}>
            <div className="row between">
              <a className="small" style={{ color: 'var(--tx)', fontWeight: 700 }} href={`#/vjezba/${it.ex}`}>{i + 1}. {e?.name}{e?.perSide ? ' (po strani)' : ''}</a>
              <div className="row" style={{ gap: 2 }}>
                <button className="btn ghost sm" onClick={() => move(i, -1)}>↑</button>
                <button className="btn ghost sm" onClick={() => move(i, 1)}>↓</button>
                <button className="btn ghost sm" onClick={() => up({ items: d.items.filter((_, j) => j !== i) })}>🗑</button>
              </div>
            </div>
            <div className="grid2" style={{ gap: 6 }}>
              {!circ && <div><div className="tiny">Serije</div><Stepper value={it.sets} min={1} max={10} onChange={(v) => upItem(i, { sets: v })} /></div>}
              {it.sec !== undefined
                ? <div><div className="tiny">Trajanje</div><Stepper value={it.sec} step={5} min={5} max={600} label="s" onChange={(v) => upItem(i, { sec: v })} /></div>
                : <>
                    <div><div className="tiny">Ponavljanja od</div><Stepper value={it.reps?.[0] ?? 8} min={1} max={100} onChange={(v) => upItem(i, { reps: [v, Math.max(v, it.reps?.[1] ?? v)] })} /></div>
                    <div><div className="tiny">do</div><Stepper value={it.reps?.[1] ?? 12} min={1} max={100} onChange={(v) => upItem(i, { reps: [Math.min(v, it.reps?.[0] ?? v), v] })} /></div>
                  </>}
              <div><div className="tiny">Odmor poslije</div><Stepper value={it.rest} step={5} min={0} max={300} label="s" onChange={(v) => upItem(i, { rest: v })} /></div>
            </div>
            {e?.mode === 'reps' && (
              <button className="btn ghost sm" style={{ marginTop: 4 }} onClick={() => upItem(i, it.sec !== undefined ? { sec: undefined, reps: [8, 12] } : { sec: 30, reps: undefined })}>
                {it.sec !== undefined ? '↔ Na ponavljanja' : '↔ Na vrijeme'}
              </button>
            )}
            {e?.neck && <div className="tiny" style={{ marginTop: 4 }}>🦒 {e.neck}</div>}
          </div>
        );
      })}
      <button className="btn" style={{ width: '100%', marginTop: 6 }} onClick={() => setPick(true)}>＋ Dodaj vježbu</button>

      <div className="grid2" style={{ marginTop: 14 }}>
        <button className="btn" onClick={() => save(false)}>💾 Spremi</button>
        <button className="btn pri" onClick={() => save(true)} data-testid="tr-save-start">▶ Spremi i kreni</button>
      </div>
      <Picker open={pick} onClose={() => setPick(false)} onPick={(id) => { up({ items: [...d.items, dItem(id)] }); toast(`+ ${EX[id].name}`); }} />
    </div>
  );
}

function Picker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'sve'>('sve');
  const list = EXERCISES.filter((e) => (cat === 'sve' || e.cat === cat) && (!q || (e.name + ' ' + e.joints.join(' ')).toLowerCase().includes(q.toLowerCase())));
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>Dodaj vježbu</h2><button className="btn sm" onClick={onClose}>Gotovo</button></div>
      <input className="input" style={{ marginTop: 8 }} placeholder="🔎 Traži" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ margin: '8px 0' }}><Chips<Cat | 'sve'> scroll value={cat} onChange={setCat} opts={[{ v: 'sve', l: 'Sve' }, ...(Object.keys(CAT_LABEL) as Cat[]).map((c) => ({ v: c, l: CAT_LABEL[c] }))]} /></div>
      <div className="col" style={{ gap: 6 }}>
        {list.map((e) => (
          <button key={e.id} className="item" style={{ padding: '4px 10px', textAlign: 'left' }} onClick={() => onPick(e.id)}>
            <Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig xs" />
            <div className="grow small"><b>{e.name}</b><div className="tiny">{CAT_LABEL[e.cat]} · {e.joints.slice(0, 2).join(', ')}</div></div>
            <span>＋</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
