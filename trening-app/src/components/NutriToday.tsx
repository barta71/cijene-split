import { useEffect, useState } from 'react';
import { db, getKv, setKv, useFavs, useKv, useLive, useSettings, type EatAdj, type Meal, type Water } from '../db';
import { eatWindow, fastStatus, nextPoint, nutriSchedule, quickPicks, sumMeals, targets, waterTarget } from '../engine/nutrition';
import { fromMin, useEvents } from '../engine/calendar';
import { addDays } from '../lib/util';
import { toast } from './ui';

const clock = (ts: number) => new Date(ts).toLocaleTimeString('hr-HR', { hour: '2-digit', minute: '2-digit' });

export async function addWater(d: string, delta: number) {
  const w = await getKv<Water>('water', {});
  const v = Math.max(0, (w[d] ?? 0) + delta);
  await setKv('water', { ...w, [d]: v });
  return v;
}

/** Danas: „što još fali“ (protein, vlakna) + 2 brza prijedloga + raspored vlakana i vode. */
export function NeedCard({ d }: { d: string }) {
  const s = useSettings();
  const favs = useFavs();
  const adj = useKv<EatAdj>('eatAdj', {});
  const water = useKv<Water>('water', {});
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);
  const ev = useEvents(addDays(d, -1), addDays(d, 1));
  const meals = useLive(() => db.meals.where('date').equals(d).toArray(), [d], [] as Meal[]);
  const last = useLive(() => db.meals.orderBy('ts').last(), [], undefined as Meal | undefined);
  const T = targets(s); const tot = sumMeals(meals);
  const gp = Math.max(0, Math.round(T.p - tot.p)), gf = Math.max(0, Math.round(T.f - tot.f));
  const fs = fastStatus(now, ev, s, last?.ts ?? null, adj);
  const w = eatWindow(d, ev, s, adj);
  const picks = quickPicks(s, tot, T, favs);
  const sch = nutriSchedule(w, s, T);
  const nm = now.getHours() * 60 + now.getMinutes();
  const fb = nextPoint(sch.fiber, nm, tot.f);
  const glasses = water[d] ?? 0; const G = waterTarget(s);
  const wt = nextPoint(sch.water, nm, glasses);
  const ate = async (p: (typeof picks)[number]) => {
    await db.meals.add({ date: d, ts: Date.now(), items: p.items, src: p.key.startsWith('fav-') ? 'rucno' : 'ideja', note: p.t });
    toast(`Upisano: ${p.t} ✅ +${Math.round(p.p)} g proteina`);
  };
  return (
    <div className="card need" data-testid="need">
      <div className="small">
        {gp < 3 && gf < 2 ? <b>✅ Protein i vlakna za danas postignuti</b> : <>Fali: <b>{gp} g</b> proteina · <b>{gf} g</b> vlakana</>}
      </div>
      {fs.state === 'posti'
        ? <div className="tiny" style={{ marginTop: 4 }}>⏳ Post do {clock(fs.untilTs)} — prijedlozi kad se prozor otvori.</div>
        : picks.length > 0 && (
          <div className="need-picks">
            {picks.map((p) => (
              <button key={p.key} className="btn sm need-pick" data-testid="need-pick" onClick={() => ate(p)}>
                <span className="need-t">{p.e} {p.t}</span>
                <span className="tiny">＋ {Math.round(p.p)} g P · {Math.round(p.f)} g V</span>
              </button>
            ))}
            <div className="tiny muted" style={{ gridColumn: '1 / -1' }}>Tap na prijedlog = „pojeo sam“ (upiše se odmah).</div>
          </div>
        )}
      <div className="need-sch">
        <span className={`tiny ${fb.behind ? 'warn-t' : ''}`} data-testid="need-fiber">🌾 {Math.round(tot.f)}/{fb.next ? fb.next.cum : T.f} g{fb.next ? ` do ${fromMin(fb.next.at % 1440)}` : ''}</span>
        <span className={`tiny ${wt.behind ? 'warn-t' : ''}`} data-testid="need-water">💧 {glasses}/{wt.next ? wt.next.cum : G} čaša{wt.next ? ` do ${fromMin(wt.next.at % 1440)}` : ''}</span>
        <button className="btn sm" data-testid="water-add" onClick={async () => { const v = await addWater(d, 1); toast(`💧 ${v}/${G} čaša vode`); }}>＋ 💧</button>
      </div>
    </div>
  );
}
