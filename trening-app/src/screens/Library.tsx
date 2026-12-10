import { useState } from 'react';
import { Figure } from '../anim/figure';
import { CAT_LABEL, EX, EXERCISES, JOINTS, type Cat } from '../data/exercises';
import { db, useLive } from '../db';
import { fmtDate } from '../lib/util';
import { Chips, Top } from '../components/ui';

export function Library() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Cat | 'sve'>('sve');
  const [joint, setJoint] = useState<string>('sve');
  const list = EXERCISES.filter((e) =>
    (cat === 'sve' || e.cat === cat) && (joint === 'sve' || e.joints.includes(joint)) &&
    (!q || (e.name + ' ' + e.joints.join(' ') + ' ' + e.goal).toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <Top title="Vježbe" back={false} right={<a className="btn sm" href="#/salabahter/t/A">🖨️</a>} />
      <a className="btn pri big" style={{ marginBottom: 8 }} href="#/otkaz">💥 Otkaz i progresija</a>
      <div className="grid2" style={{ marginBottom: 8 }}>
        <a className="btn" href="#/slozi">🛠️ Složi trening</a>
        <a className="btn" href="#/ciljevi">🎯 Ciljevi</a>
      </div>
      <input className="input" placeholder="🔎 Traži (npr. kuk, vrat, girja…)" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ margin: '8px 0' }}>
        <Chips<Cat | 'sve'> scroll value={cat} onChange={setCat} opts={[{ v: 'sve', l: 'Sve' }, ...(Object.keys(CAT_LABEL) as Cat[]).map((c) => ({ v: c, l: CAT_LABEL[c] }))]} />
      </div>
      <Chips<string> scroll value={joint} onChange={setJoint} opts={[{ v: 'sve', l: 'Svi zglobovi' }, ...JOINTS.map((j) => ({ v: j, l: j }))]} />
      <div className="grid2" style={{ marginTop: 10 }}>
        {list.map((e) => (
          <a key={e.id} className="excard" href={`#/vjezba/${e.id}`}>
            <Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig sm" />
            <div className="nm">{e.name}<small>{CAT_LABEL[e.cat]} · {e.joints.slice(0, 2).join(', ')}</small></div>
          </a>
        ))}
      </div>
      {!list.length && <p className="muted">Nema rezultata.</p>}
    </div>
  );
}

export function ExerciseDetail({ id }: { id: string }) {
  const e = EX[id];
  const [speed, setSpeed] = useState(1);
  const st = useLive(() => db.exstate.get(id), [id], undefined);
  const last = useLive(async () => {
    const logs = await db.logs.orderBy('ts').reverse().limit(60).toArray();
    return logs.filter((l) => l.sets.some((s) => s.exId === id)).slice(0, 3);
  }, [id], []);
  const media = useLive(() => db.media.where('exId').equals(id).reverse().limit(6).toArray(), [id], []);
  if (!e) return <div>Nepoznata vježba.</div>;
  return (
    <div>
      <Top title={e.name} />
      <Figure spec={e.anim} className="fig" speed={speed} />
      <div className="row between" style={{ marginTop: 6 }}>
        <Chips<number> value={speed} onChange={setSpeed} opts={[{ v: 0.4, l: '🐢 sporo' }, { v: 1, l: '1×' }]} />
        <span className="tiny">svijetla = bliža strana · sjena = krajnji položaj</span>
      </div>
      <p className="muted">{e.goal}</p>
      {e.neck && <div className="note neck small">🛟 <b>Vrat:</b> {e.neck}</div>}
      <h2>Korak po korak</h2>
      <ol className="steps">{e.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <h2>Ključno</h2>
      <ul className="clean">{e.cues.map((s, i) => <li key={i}>✅ {s}</li>)}</ul>
      {e.mistakes.length > 0 && <><h2>Česte greške</h2><ul className="clean">{e.mistakes.map((s, i) => <li key={i}>❌ {s}</li>)}</ul></>}
      {e.variants && (
        <>
          <h2>Progresija (lakše → teže)</h2>
          <div className="list">
            {e.variants.map((v, i) => (
              <div key={i} className="item" style={{ padding: '8px 12px', borderColor: st?.variant === i ? 'var(--acc)' : undefined }}>
                <span className="badge">{i + 1}</span><span className="grow small">{v}</span>{st?.variant === i && <span className="badge acc">ti si ovdje</span>}
              </div>
            ))}
          </div>
        </>
      )}
      {st?.kg !== undefined && <p className="small">Trenutni teret: <b>{st.kg} kg</b></p>}
      {e.alt && <p className="small muted">Zamjene: {e.alt.map((a) => <a key={a} href={`#/vjezba/${a}`} style={{ marginRight: 8 }}>{EX[a].name}</a>)}</p>}
      {last.length > 0 && (
        <>
          <h2>Zadnje izvedbe</h2>
          {last.map((l) => (
            <div key={l.id} className="small"><b>{fmtDate(l.date)}</b>: {l.sets.filter((s) => s.exId === id).map((s) => s.sec ? `${s.sec}s` : `${s.reps}${s.kg ? '×' + s.kg + 'kg' : ''}${s.side ? ' ' + s.side : ''}`).join(', ')}</div>
          ))}
        </>
      )}
      <h2>Tvoja forma</h2>
      {media.length > 0 && (
        <div className="media-grid" style={{ marginBottom: 8 }}>
          {media.map((m) => <a key={m.id} className="m" href={`#/snimka/${m.id}`}><img src={m.thumb} alt="" />{m.kind === 'video' && <span className="vid">▶</span>}</a>)}
        </div>
      )}
      <div className="grid2">
        <a className="btn" href={`#/snimke/${id}`}>🎥 Snimi/dodaj</a>
        <a className="btn" href={`#/salabahter/ex/${id}`}>🖨️ Šalabahter</a>
      </div>
    </div>
  );
}
