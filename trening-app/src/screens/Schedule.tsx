import { db, useLive, useSettings, type DayType, type Shift } from '../db';
import { TPL } from '../data/sessions';
import { DAY_EMOJI, DAY_LABEL, plan } from '../engine/planner';
import { addDays, dayShort, fmtDate, mondayOf, today } from '../lib/util';
import { exportIcs } from '../lib/backup';
import { Top, toast } from '../components/ui';
import { setDay, useDays } from './Today';

const TYPES = Object.keys(DAY_LABEL) as DayType[];
const SHIFTS: { v: Exclude<Shift, null>; l: string }[] = [{ v: 'jutro', l: '🌄 jutro' }, { v: 'popodne', l: '🌇 popodne' }, { v: 'noc', l: '🌃 noć' }];

export function Schedule() {
  const t = today();
  const start = mondayOf(t);
  const end = addDays(start, 20);
  const s = useSettings();
  const days = useDays(addDays(start, -7), end);
  const logs = useLive(() => db.logs.where('date').aboveOrEqual(addDays(start, -30)).toArray(), [start], []);
  const list = Array.from({ length: 21 }, (_, i) => addDays(start, i));

  const copyWeek = async () => {
    const tw = mondayOf(t);
    for (let i = 0; i < 7; i++) {
      const src = days[addDays(tw, i)];
      if (src) await db.days.put({ ...src, date: addDays(tw, i + 7) });
    }
    toast('Ovaj tjedan kopiran na sljedeći ✅');
  };

  return (
    <div>
      <Top title="Raspored smjena" back={false} />
      <p className="small muted">Za svaki dan tapni tip dana. Za smjene odaberi i kada je smjena — app prema tome slaže trening i resete.</p>
      <div className="row wrap" style={{ margin: '8px 0' }}>
        <button className="btn sm" onClick={copyWeek}>📋 Kopiraj ovaj tjedan → sljedeći</button>
        <button className="btn sm" onClick={() => exportIcs()}>📅 Dodaj u iPhone kalendar</button>
      </div>
      {list.map((date, i) => {
        const dp = days[date];
        const type = dp?.type ?? 'slobodan';
        const p = date >= t ? plan(date, days, null, logs, s) : null;
        return (
          <div key={date}>
            {i % 7 === 0 && <h2>{i === 0 ? 'Ovaj tjedan' : i === 7 ? 'Sljedeći tjedan' : 'Za dva tjedna'}</h2>}
            <div className="card" style={{ padding: 10, opacity: date < t ? 0.5 : 1, borderColor: date === t ? 'var(--acc)' : undefined }}>
              <div className="row between">
                <b>{dayShort(date)} {fmtDate(date)}{date === t ? ' · danas' : ''}</b>
                {p?.main && <span className="badge acc">{TPL[p.main.key].emoji} {TPL[p.main.key].short}</span>}
              </div>
              <div className="chips" style={{ marginTop: 6 }}>
                {TYPES.map((k) => (
                  <button key={k} className={`chip ${type === k ? 'on' : ''}`} style={{ padding: '5px 9px', fontSize: '.8rem', minHeight: 32 }} onClick={() => setDay(date, { type: k })}>
                    {DAY_EMOJI[k]} {DAY_LABEL[k]}
                  </button>
                ))}
              </div>
              {(type === 'smjena' || type === 'teska') && (
                <div className="chips" style={{ marginTop: 6 }}>
                  {SHIFTS.map((x) => (
                    <button key={x.v} className={`chip ${dp?.shift === x.v ? 'on' : ''}`} style={{ padding: '4px 9px', fontSize: '.78rem', minHeight: 30 }} onClick={() => setDay(date, { shift: x.v })}>{x.l}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <p className="tiny">Prijedlozi za buduće dane računaju se bez check-ina; točan plan dobiješ ujutro nakon check-ina.</p>
    </div>
  );
}
