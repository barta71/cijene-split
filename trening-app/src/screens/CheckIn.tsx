import { useEffect, useState } from 'react';
import { db, type CheckIn } from '../db';
import { readiness } from '../engine/planner';
import { addDays, today } from '../lib/util';
import { Scale, Stepper, Toggle, Top, go, toast } from '../components/ui';

const F5 = [{ v: 1, e: '😫', l: 'loše' }, { v: 2, e: '😕' }, { v: 3, e: '😐', l: 'ok' }, { v: 4, e: '🙂' }, { v: 5, e: '🤩', l: 'super' }];
const TIRED = [{ v: 1, e: '🪶', l: 'svježe' }, { v: 2, e: '🙂' }, { v: 3, e: '😐' }, { v: 4, e: '🥵' }, { v: 5, e: '🧱', l: 'beton' }];
const NECK = [{ v: 0, e: '✅', l: 'ništa' }, { v: 1, e: '🙂', l: 'blago' }, { v: 2, e: '😐', l: 'ukočen' }, { v: 3, e: '😣', l: 'bol' }, { v: 4, e: '🚫', l: 'jako' }];

export function CheckInScreen() {
  const d = today();
  const [c, setC] = useState<CheckIn>({ date: d, sleepH: 7, sleepQ: 3, energy: 3, neck: 0, legs: 2, sore: 2, stress: 2, redFlag: false, score: 0, ts: 0 });
  useEffect(() => {
    (async () => {
      const cur = await db.checkins.get(d);
      if (cur) setC(cur);
      else { const y = await db.checkins.get(addDays(d, -1)); if (y) setC({ ...y, date: d, redFlag: false }); }
    })();
  }, [d]);
  const up = (p: Partial<CheckIn>) => setC((x) => ({ ...x, ...p }));
  const save = async () => {
    const score = readiness(c) ?? 0;
    await db.checkins.put({ ...c, score, ts: Date.now() });
    toast(`Spremljeno · spremnost ${score}%`);
    go('/');
  };
  const sc = readiness(c);
  return (
    <div>
      <Top title="Check-in · 20 s" />
      <div className="card">
        <h3>😴 Koliko si spavao?</h3>
        <Stepper value={c.sleepH} onChange={(v) => up({ sleepH: v })} step={0.5} min={0} max={12} label="sati" />
        <h3 style={{ marginTop: 12 }}>Kvaliteta sna</h3>
        <Scale value={c.sleepQ} onChange={(v) => up({ sleepQ: v })} opts={F5} />
      </div>
      <div className="card"><h3>⚡ Energija</h3><Scale value={c.energy} onChange={(v) => up({ energy: v })} opts={F5} /></div>
      <div className="card"><h3>🦵 Umor nogu (smjena/utakmica)</h3><Scale value={c.legs} onChange={(v) => up({ legs: v })} opts={TIRED} /></div>
      <div className="card"><h3>🛟 Vrat</h3><Scale value={c.neck} onChange={(v) => up({ neck: v })} opts={NECK} /></div>
      <div className="card"><h3>🤕 Upala mišića / ukočenost</h3><Scale value={c.sore} onChange={(v) => up({ sore: v })} opts={TIRED} /></div>
      <div className="card"><h3>🧠 Stres</h3><Scale value={c.stress} onChange={(v) => up({ stress: v })} opts={TIRED} /></div>
      <div className={`card ${c.redFlag ? 'bad' : ''}`}>
        <Toggle on={c.redFlag} onChange={(v) => up({ redFlag: v })} label="Trnci, utrnulost ili slabost u ruci/šaci?" hint="Ako da: danas bez treninga, samo disanje. Ako traje, javi se liječniku." />
      </div>
      <div className="row" style={{ position: 'sticky', bottom: 'calc(76px + env(safe-area-inset-bottom))' }}>
        <button className="btn pri big" onClick={save}>Spremi · spremnost {sc}%</button>
      </div>
    </div>
  );
}
