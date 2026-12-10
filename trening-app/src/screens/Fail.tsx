import { useState } from 'react';
import { Chips, Sheet, Stepper, Top, toast } from '../components/ui';
import { useSettings, type Settings } from '../db';
import { applyPlan, EQ_LABEL, geminiExport, lastSession, parseGeminiPlan, saveFail, suggest, tempoStr, useFail, type FEx, type FState, type GPlan } from '../lib/fail';
import { GEMINI_URL } from '../lib/gemini';

const KL: Record<string, string> = { kg: 'kg', reps: 'pon.', ecc: 'spuštanje s', pause: 'pauza s', sets: 'serije', variant: 'varijanta', name: 'naziv', eq: 'oprema', day: 'dan', ladder: 'ljestvica' };
const today = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();

export function FailScreen() {
  const f = useFail();
  const s = useSettings();
  const [day, setDay] = useState<'A' | 'B' | 'sve'>((localStorage.getItem('failDay') as 'A' | 'B') ?? 'A');
  const [edit, setEdit] = useState<FEx | null>(null);
  const [gem, setGem] = useState(false);
  if (!f) return null;
  const list = f.ex.filter((e) => day === 'sve' || e.day === day);
  const setD = (d: 'A' | 'B' | 'sve') => { setDay(d); localStorage.setItem('failDay', d); };
  const upd = (n: FState) => saveFail(n);
  const patchEx = (id: string, p: Partial<FEx>) => upd({ ...f, ex: f.ex.map((e) => (e.id === id ? { ...e, ...p } : e)) });

  const copy = async () => {
    try { await navigator.clipboard.writeText(geminiExport(f, s)); toast('📋 Stanje kopirano — zalijepi u Gemini'); }
    catch { setGem(true); }
  };

  return (
    <div>
      <Top title="Otkaz i progresija" />
      <p className="small muted" style={{ marginTop: 0 }}>1–2 radne serije do RIR 0–1, sporo spuštanje. Vrh raspona s čistom formom → app predlaže idući korak.</p>

      <StatusCard f={f} upd={upd} />

      <div className="card hero">
        <div style={{ fontWeight: 700, marginBottom: 6 }}>🤖 Gemini Sync</div>
        <div className="grid2">
          <button className="btn pri" data-testid="gem-copy" onClick={copy}>📋 Kopiraj stanje</button>
          <button className="btn" data-testid="gem-paste" onClick={() => setGem(true)}>📥 Zalijepi odgovor</button>
        </div>
        <a className="tiny" href={GEMINI_URL} target="_blank" rel="noreferrer">Otvori Gemini ›</a>
      </div>

      <Chips value={day} onChange={setD} opts={[{ v: 'A', l: 'Dan A' }, { v: 'B', l: 'Dan B' }, { v: 'sve', l: 'Sve' }]} />

      {list.map((e) => <ExCard key={e.id} e={e} f={f} s={s} upd={upd} patch={(p) => patchEx(e.id, p)} onEdit={() => setEdit(e)} />)}

      <button className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => setEdit({ id: 'u' + Date.now().toString(36), name: '', eq: 'db', kg: 10, reps: [8, 12], ecc: 3, pause: 1, sets: 2, variant: '', ladder: [], day: day === 'B' ? 'B' : 'A' })}>＋ Dodaj vježbu</button>

      <EditSheet e={edit} f={f} upd={upd} onClose={() => setEdit(null)} />
      <GemSheet open={gem} f={f} s={s} upd={upd} onClose={() => setGem(false)} />
    </div>
  );
}

function StatusCard({ f, upd }: { f: FState; upd: (n: FState) => void }) {
  const st = f.status;
  const set = (p: Partial<FState['status']>) => upd({ ...f, status: { ...st, ...p, ts: Date.now() } });
  return (
    <details className="card">
      <summary style={{ fontWeight: 650 }}>Stanje: umor {st.fatigue}/5 · {st.shift}{st.match ? ' · ' + st.match : ''}{st.pain ? ' · bol' : ''}</summary>
      <div className="tiny" style={{ margin: '8px 0 4px' }}>Umor (1 svjež – 5 jako umoran)</div>
      <Chips value={st.fatigue} onChange={(v) => set({ fatigue: v })} opts={[1, 2, 3, 4, 5].map((v) => ({ v, l: String(v) }))} />
      <div className="tiny" style={{ margin: '8px 0 4px' }}>Smjena</div>
      <Chips value={st.shift} onChange={(v) => set({ shift: v })} opts={[{ v: 'jutro', l: 'Jutro' }, { v: 'popodne', l: 'Popodne' }, { v: 'slobodan', l: 'Slobodan' }]} />
      <input className="input" style={{ marginTop: 8 }} placeholder="Utakmica/termin (npr. sutra padel)" defaultValue={st.match} onBlur={(e) => set({ match: e.target.value })} />
      <input className="input" style={{ marginTop: 8 }} placeholder="Bol/zategnutost (npr. lijevo rame)" defaultValue={st.pain} onBlur={(e) => set({ pain: e.target.value })} />
    </details>
  );
}

function ExCard({ e, f, s, upd, patch, onEdit }: { e: FEx; f: FState; s: Settings; upd: (n: FState) => void; patch: (p: Partial<FEx>) => void; onEdit: () => void }) {
  const todays = f.log.filter((l) => l.id === e.id && today(l.ts));
  const last = lastSession(f, e.id).filter((l) => !today(l.ts));
  const prevBest = last.length ? Math.max(...last.map((l) => l.reps)) : e.reps[0];
  const [reps, setReps] = useState(prevBest);
  const [kg, setKg] = useState(e.kg ?? 0);
  const [rir, setRir] = useState(0);
  const [form, setForm] = useState(true);
  const sug = suggest(e, f, s);
  const done = todays.length >= e.sets;

  const log = () => {
    upd({ ...f, log: [...f.log, { ts: Date.now(), id: e.id, kg: e.eq === 'bw' || e.eq === 'band' ? undefined : kg, reps, rir, form, tempo: tempoStr(e), variant: e.variant }] });
    toast(rir === 0 ? '💥 Otkaz upisan' : '✓ Serija upisana');
  };
  const undo = () => { const i = f.log.lastIndexOf(todays[todays.length - 1]); upd({ ...f, log: f.log.filter((_, j) => j !== i) }); };

  return (
    <div className={`card ${done ? '' : ''}`} data-testid={`fx-${e.id}`}>
      <div className="row between">
        <div className="grow">
          {e.exId ? <a href={`#/vjezba/${e.exId}`} style={{ fontWeight: 700, color: 'inherit' }}>{e.name}</a> : <b>{e.name}</b>}
          <div className="tiny">{e.variant}</div>
        </div>
        <button className="btn sm ghost" onClick={onEdit} aria-label="uredi">✏️</button>
      </div>
      <div className="row wrap" style={{ gap: 6, margin: '6px 0' }}>
        <span className="badge acc">{e.eq === 'db' || e.eq === 'kb' ? `${e.kg ?? '?'} kg` : EQ_LABEL[e.eq]}</span>
        <span className="badge">{e.sets}× {e.reps[0]}–{e.reps[1]}</span>
        <span className="badge">tempo {tempoStr(e)}</span>
        {done && <span className="badge ok">✓ gotovo</span>}
      </div>
      {last.length > 0 && <div className="tiny">Prošli put: {last.map((l) => `${l.reps}${l.kg ? '@' + l.kg : ''}${l.rir === 0 ? '💥' : ' R' + l.rir}`).join(', ')}</div>}
      {e.note && <div className="tiny">📝 {e.note}</div>}
      {sug && (
        <div className={`card ${sug.kind === 'up' ? 'amber-on' : 'warn'}`} style={{ padding: 10, margin: '8px 0' }} data-testid="sug">
          <div className="small">{sug.kind === 'up' ? '⬆️ Idući korak: ' : '⬇️ '}{sug.text}</div>
          <button className="btn sm" style={{ marginTop: 6 }} onClick={() => { patch(sug.patch); if (sug.patch.kg !== undefined) setKg(sug.patch.kg); toast('Progresija primijenjena'); }}>Primijeni</button>
        </div>
      )}
      <div className={e.eq === 'db' ? 'grid2' : ''} style={{ marginTop: 8 }}>
        <Stepper value={reps} onChange={setReps} min={0} max={60} label=" pon." />
        {e.eq === 'db' && <Stepper value={kg} onChange={setKg} step={s.dbStep} min={0} max={s.dbMaxKg} label=" kg" />}
      </div>
      <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
        <Chips value={rir} onChange={setRir} opts={[{ v: 0, l: '💥 Otkaz' }, { v: 1, l: 'RIR 1' }, { v: 2, l: 'RIR 2+' }]} />
        <button className={`chip ${form ? 'on' : ''}`} onClick={() => setForm(!form)}>{form ? '✓ Čista forma' : '✗ Forma loša'}</button>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn pri grow" data-testid="log" onClick={log}>✓ Upiši seriju {todays.length + 1}</button>
        {todays.length > 0 && <button className="btn sm" onClick={undo}>↶</button>}
      </div>
      {todays.length > 0 && <div className="tiny" style={{ marginTop: 4 }}>Danas: {todays.map((l) => `${l.reps}${l.kg ? '@' + l.kg : ''}${l.rir === 0 ? '💥' : ' R' + l.rir}`).join(', ')}</div>}
    </div>
  );
}

function EditSheet({ e, f, upd, onClose }: { e: FEx | null; f: FState; upd: (n: FState) => void; onClose: () => void }) {
  const [d, setD] = useState<FEx | null>(e);
  const [k, setK] = useState(e?.id);
  if (e?.id !== k) { setK(e?.id); setD(e); }
  if (!d) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const isNew = !f.ex.some((x) => x.id === d.id);
  const p = (x: Partial<FEx>) => setD({ ...d, ...x });
  const save = () => {
    if (!d.name.trim()) { toast('Upiši naziv'); return; }
    const v = d.variant.trim() || d.name;
    const n = { ...d, variant: v, ladder: d.ladder.includes(v) ? d.ladder : [...d.ladder, v] };
    upd({ ...f, ex: isNew ? [...f.ex, n] : f.ex.map((x) => (x.id === d.id ? n : x)) }); onClose();
  };
  return (
    <Sheet open={!!e} onClose={onClose}>
      <h3>{isNew ? 'Nova vježba' : 'Uredi vježbu'}</h3>
      <input className="input" placeholder="Naziv" value={d.name} onChange={(x) => p({ name: x.target.value })} />
      <input className="input" style={{ marginTop: 8 }} placeholder="Varijanta" value={d.variant} onChange={(x) => p({ variant: x.target.value })} />
      <div style={{ margin: '8px 0' }}><Chips value={d.eq} onChange={(v) => p({ eq: v })} opts={(['db', 'kb', 'bw', 'band'] as const).map((v) => ({ v, l: EQ_LABEL[v] }))} scroll /></div>
      <Chips value={d.day} onChange={(v) => p({ day: v })} opts={[{ v: 'A', l: 'Dan A' }, { v: 'B', l: 'Dan B' }]} />
      <div className="grid2" style={{ marginTop: 8 }}>
        {d.eq !== 'bw' && d.eq !== 'band' && <div><div className="tiny">Kilaža</div><Stepper value={d.kg ?? 0} onChange={(v) => p({ kg: v })} step={0.5} max={40} label=" kg" /></div>}
        <div><div className="tiny">Serije</div><Stepper value={d.sets} onChange={(v) => p({ sets: v })} min={1} max={3} /></div>
        <div><div className="tiny">Min pon.</div><Stepper value={d.reps[0]} onChange={(v) => p({ reps: [v, d.reps[1]] })} min={1} /></div>
        <div><div className="tiny">Max pon.</div><Stepper value={d.reps[1]} onChange={(v) => p({ reps: [d.reps[0], v] })} min={1} /></div>
        <div><div className="tiny">Spuštanje (s)</div><Stepper value={d.ecc} onChange={(v) => p({ ecc: v })} min={1} max={6} /></div>
        <div><div className="tiny">Pauza dolje (s)</div><Stepper value={d.pause} onChange={(v) => p({ pause: v })} min={0} max={5} /></div>
      </div>
      <button className="btn pri big" style={{ marginTop: 12 }} onClick={save}>Spremi</button>
      {!isNew && <button className="btn danger" style={{ width: '100%', marginTop: 8 }} onClick={() => { if (confirm('Maknuti vježbu?')) { upd({ ...f, ex: f.ex.filter((x) => x.id !== d.id) }); onClose(); } }}>Makni vježbu</button>}
    </Sheet>
  );
}

function GemSheet({ open, f, s, upd, onClose }: { open: boolean; f: FState; s: Settings; upd: (n: FState) => void; onClose: () => void }) {
  const [txt, setTxt] = useState('');
  const [plan, setPlan] = useState<GPlan | null>(null);
  const [err, setErr] = useState('');
  const load = (t: string) => { setTxt(t); const p = parseGeminiPlan(t, f); setPlan(p); setErr(p ? '' : 'Ne vidim JSON s promjenama. Zalijepi cijeli Geminijev odgovor.'); };
  const fromClip = async () => { try { load(await navigator.clipboard.readText()); } catch { setErr('Dugo pritisni polje ispod → Zalijepi.'); } };
  const name = (id: string) => f.ex.find((e) => e.id === id)?.name ?? id;
  const close = () => { setTxt(''); setPlan(null); setErr(''); onClose(); };
  return (
    <Sheet open={open} onClose={close}>
      <h3>📥 Odgovor iz Geminija</h3>
      <button className="btn" style={{ width: '100%' }} onClick={fromClip}>📋 Zalijepi iz međuspremnika</button>
      <textarea className="input paste-ta" data-testid="gem-ta" style={{ marginTop: 8 }} placeholder="…ili zalijepi ovdje" value={txt} onChange={(e) => load(e.target.value)} />
      <details className="tiny"><summary>Ručno kopiraj stanje</summary><textarea className="input paste-ta" readOnly value={geminiExport(f, s)} /></details>
      {err && txt && <div className="small" style={{ color: 'var(--bad)' }}>{err}</div>}
      {plan && (
        <div className="card" data-testid="gem-plan">
          {plan.comment && <p className="small" style={{ marginTop: 0 }}>💬 {plan.comment}</p>}
          {plan.changes.map((c) => <div key={c.id} className="small">✏️ <b>{name(c.id)}</b>: {Object.entries(c.patch).map(([k, v]) => `${KL[k] ?? k} ${Array.isArray(v) ? v.join('–') : v}`).join(', ')}</div>)}
          {plan.add.map((a) => <div key={a.id} className="small">＋ <b>{a.name}</b> (dan {a.day}, {a.reps.join('–')})</div>)}
          {plan.remove.map((r) => <div key={r} className="small">− {name(r)}</div>)}
          <button className="btn pri big" style={{ marginTop: 10 }} data-testid="gem-apply" onClick={() => { upd(applyPlan(f, plan)); toast('✅ Trening ažuriran'); close(); }}>Primijeni</button>
        </div>
      )}
    </Sheet>
  );
}
