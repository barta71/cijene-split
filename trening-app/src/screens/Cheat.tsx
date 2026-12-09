import { Figure } from '../anim/figure';
import { EX, type Exercise } from '../data/exercises';
import { TPL } from '../data/sessions';
import { Top } from '../components/ui';

function Frames({ e }: { e: Exercise }) {
  return (
    <div className="frames">
      {e.anim.frames.map((_, i) => (
        <div key={i} className="f"><span>{i + 1}</span><Figure spec={e.anim} frame={i} className="fig sm" ghost={false} /></div>
      ))}
    </div>
  );
}

export function Cheat({ kind, id }: { kind: 'ex' | 't'; id: string }) {
  if (kind === 'ex') {
    const e = EX[id];
    if (!e) return null;
    return (
      <div>
        <div className="noprint"><Top title="Šalabahter" right={<button className="btn pri sm" onClick={() => print()}>🖨️ Ispiši / PDF</button>} /></div>
        <div className="cheat">
          <h1>{e.name}</h1>
          <p>{e.goal}</p>
          <Frames e={e} />
          <h3 style={{ marginTop: 10 }}>Koraci</h3>
          <ol className="steps">{e.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <div className="note">✅ {e.cues.join(' · ')}</div>
          {e.mistakes.length > 0 && <p>❌ {e.mistakes.join(' · ')}</p>}
          {e.neck && <div className="note neck">🛟 {e.neck}</div>}
        </div>
      </div>
    );
  }
  const t = TPL[id];
  if (!t) return null;
  return (
    <div>
      <div className="noprint">
        <Top title="Šalabahter" right={<button className="btn pri sm" onClick={() => print()}>🖨️ Ispiši / PDF</button>} />
        <div className="chips scroll" style={{ marginBottom: 10 }}>
          {Object.values(TPL).map((x) => <a key={x.key} className={`chip ${x.key === id ? 'on' : ''}`} href={`#/salabahter/t/${x.key}`}>{x.emoji} {x.short}</a>)}
        </div>
      </div>
      <div className="cheat">
        <h1>{t.emoji} {t.title}</h1>
        <p>{t.desc}</p>
        {t.items.map((it, i) => {
          const e = EX[it.ex];
          const dose = e.mode === 'pails' ? 'Pasivno 90 s → (PAILs 10 s · RAILs 10 s · opusti 15 s) × 2' :
            `${it.sets ?? 1} × ${it.sec ? it.sec + ' s' : it.reps ? (it.reps[0] === it.reps[1] ? it.reps[0] : it.reps[0] + '–' + it.reps[1]) : ''}${e.perSide ? ' / strana' : ''}`;
          return (
            <div key={i} className="exrow">
              <Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig sm" ghost={false} />
              <div>
                <b>{i + 1}. {e.name}</b> <span style={{ color: '#0f766e', fontWeight: 700 }}>{dose}</span>
                {it.role === 'warm' && <span style={{ color: '#888' }}> · zagrijavanje</span>}
                <div style={{ fontSize: '.85rem' }}>{e.cues.slice(0, 2).join(' · ')}</div>
                {e.neck && it.role !== 'warm' && <div style={{ fontSize: '.78rem', color: '#a16207' }}>🛟 {e.neck.split('.')[0]}.</div>}
              </div>
            </div>
          );
        })}
        <p style={{ fontSize: '.8rem', color: '#666' }}>RIR = ponavljanja u rezervi. Glavne serije: ostavi 1–2. Odmor: glavne 2 min, pomoćne 60–75 s.</p>
      </div>
    </div>
  );
}
