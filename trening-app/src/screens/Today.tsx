import { db, useLive, useSettings, type DayPlan, type DayType } from '../db';
import { rotationFor, TEMPLATES, TPL } from '../data/sessions';
import { DAY_EMOJI, DAY_LABEL, plan } from '../engine/planner';
import { adapt, estimateMin } from '../engine/build';
import { addDays, dayLong, dayShort, fmtDate, today } from '../lib/util';
import { backupNow } from '../lib/backup';
import { EV_META, fmtIv, freeSlots, suggestSlot, useCalendar } from '../engine/calendar';
import { go, toast } from '../components/ui';
import { NutritionCard } from './Nutrition';

export function useDays(from: string, to: string) {
  const arr = useLive(() => db.days.where('date').between(from, to, true, true).toArray(), [from, to], [] as DayPlan[]);
  return Object.fromEntries(arr.map((d) => [d.date, d])) as Record<string, DayPlan>;
}

export async function setDay(date: string, p: Partial<DayPlan>) {
  const cur = (await db.days.get(date)) ?? { date, type: 'slobodan' as DayType, shift: null };
  const next = { ...cur, ...p };
  if (next.type !== 'smjena' && next.type !== 'teska') next.shift = null;
  await db.days.put(next);
}

export function Today() {
  const d = today();
  const s = useSettings();
  const { ev, days } = useCalendar(d, addDays(d, 1));
  const checkin = useLive(() => db.checkins.get(d), [d], undefined);
  const logs = useLive(() => db.logs.where('date').aboveOrEqual(addDays(d, -60)).toArray(), [d], []);
  const runner = useLive(() => db.kv.get('runner'), [], undefined);
  const p0 = plan(d, days, checkin, logs, s);
  const mainMin = p0.main ? estimateMin(adapt(TPL[p0.main.key], { variant: 'full', energy: 3 }), s) : 0;
  const slot = p0.main && TPL[p0.main.key].kind === 'snaga' ? suggestSlot(d, ev, s, mainMin) : null;
  const p = slot ? plan(d, days, checkin, logs, s, `${fmtIv(slot)} (slobodan termin)`) : p0;
  const todayEv = ev[d] ?? [];
  const free = freeSlots(d, ev, s);
  const dayType = days[d]?.type ?? 'slobodan';
  const shift = days[d]?.shift ?? null;
  const doneKeys = new Set(logs.filter((l) => l.date === d).map((l) => l.key));
  const week = Array.from({ length: 7 }, (_, i) => addDays(d, i - 6));
  const backupDue = logs.length > 0 && Date.now() - s.lastBackup > 7 * 864e5;
  const r = runner?.value as { title: string; i: number; steps: unknown[] } | undefined;

  const Block = ({ k, when, note, optional }: { k: string; when: string; note?: string; optional?: boolean }) => {
    const t = TPL[k]; const done = doneKeys.has(k);
    return (
      <a className={`item ${done ? 'done' : ''}`} href={`#/start/${k}`}>
        <div className="em">{done ? '✅' : t.emoji}</div>
        <div className="grow">
          <div style={{ fontWeight: 650 }}>{t.title}</div>
          <div className="tiny">{when} · ~{estimateMin(adapt(t, { variant: 'full', energy: 3 }), s)} min{optional ? ' · opcionalno' : ''}</div>
          {note && <div className="tiny">{note}</div>}
        </div>
        <span className="muted">›</span>
      </a>
    );
  };

  return (
    <div>
      <div className="row between">
        <div>
          <div className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>{dayLong(d)}, {fmtDate(d)}</div>
          <h1>Danas</h1>
        </div>
        <a className="btn ghost sm" href="#/postavke" aria-label="Postavke">⚙️</a>
      </div>

      {r && (
        <div className="card hero row">
          <div className="grow"><b>Nedovršeno:</b> {r.title}<div className="tiny">korak {r.i + 1}/{r.steps.length}</div></div>
          <a className="btn pri" href="#/run">Nastavi ▶</a>
        </div>
      )}

      <a className="btn pri big" href="#/otkaz" style={{ margin: '6px 0' }}>💥 Otkaz i progresija</a>

      <a className="card" href="#/raspored" style={{ display: 'block', textDecoration: 'none', color: 'var(--tx)', padding: 10 }}>
        <div className="row between"><b>{DAY_EMOJI[dayType]} {DAY_LABEL[dayType]}{shift ? ` · ${shift === 'jutro' ? 'jutarnja' : 'popodnevna'}` : ''}</b><span className="tiny">kalendar ›</span></div>
        {todayEv.length ? (
          <div className="col" style={{ gap: 3, marginTop: 6 }}>
            {todayEv.map((e) => <div key={e.id} className="small"><span className="tiny">{e.start}–{e.end}</span> {EV_META[e.type].e} {e.title}</div>)}
          </div>
        ) : <div className="tiny" style={{ marginTop: 4 }}>Nema upisanih obaveza. Tapni da dodaš smjenu, sport, učenje…</div>}
        {free.length > 0 && <div className="tiny" style={{ marginTop: 6 }}>🟢 Slobodno: {free.map(fmtIv).join(' · ')}</div>}
      </a>

      <NutritionCard />

      {!checkin ? (
        <a className="card row" href="#/checkin" style={{ textDecoration: 'none', color: 'var(--tx)' }}>
          <div style={{ fontSize: 28 }}>📝</div>
          <div className="grow"><b>Check-in · 20 sekundi</b><div className="tiny">San, energija, vrat, noge — app prema tome prilagodi dan.</div></div>
          <span className="btn pri sm">Kreni</span>
        </a>
      ) : (
        <a className="card row" href="#/checkin" style={{ textDecoration: 'none', color: 'var(--tx)' }}>
          <Ring v={p.score ?? 0} />
          <div className="grow"><b>Spremnost {p.score}%</b><div className="tiny">San {checkin.sleepH} h · energija {checkin.energy}/5 · vrat {checkin.neck}/4 · noge {checkin.legs}/5</div></div>
          <span className="tiny">uredi</span>
        </a>
      )}

      {p.warnings.map((w, i) => <div key={i} className="card warn small">⚠️ {w}</div>)}

      {p.main ? (
        <div className="card hero">
          <div className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--acc)' }}>Prijedlog za danas</div>
          <h2 style={{ margin: '4px 0' }}>{TPL[p.main.key].emoji} {TPL[p.main.key].title}</h2>
          <div className="small muted">{TPL[p.main.key].desc}</div>
          <ul className="clean small">{p.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <div className="tiny">⏰ Kad: {p.main.when}{p.main.note ? ` · ${p.main.note}` : ''}</div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn pri big" onClick={() => go(`/start/${p.main!.key}`)}>
              {doneKeys.has(p.main.key) ? '✅ Odrađeno · ponovi' : `▶ Kreni · ~${estimateMin(adapt(TPL[p.main.key], { variant: 'full', energy: 3 }), s)} min`}
            </button>
          </div>
          {p.mainAlt.length > 0 && (
            <div className="row wrap" style={{ marginTop: 8 }}>
              <span className="tiny">Ili:</span>
              {p.mainAlt.map((k) => <a key={k} className="chip" href={`#/start/${k}`}>{TPL[k].emoji} {TPL[k].short}</a>)}
            </div>
          )}
        </div>
      ) : (
        <div className="card hero"><b>🎉 {p.reasons[0]}</b></div>
      )}

      <h2>Dnevni reseti</h2>
      <div className="list">{p.blocks.map((b) => <Block key={b.key} k={b.key} when={b.when} note={b.note} optional={b.optional} />)}</div>

      <details className="card" style={{ padding: 10 }}>
        <summary style={{ fontWeight: 650, cursor: 'pointer' }}>📚 Svi treninzi — odaberi sam</summary>
        {([['Snaga · vlastita težina', (k: string) => k.startsWith('BW_')], ['Snaga · s opremom', (k: string) => ['A', 'B', 'C', 'G'].includes(k)], ['Mobilnost i istezanje', (k: string) => ['HIPS', 'MOB', 'STRETCH', 'NECK'].includes(k)], ['Reseti i oporavak', (k: string) => k.startsWith('R_') || k.startsWith('MATCH')]] as [string, (k: string) => boolean][]).map(([l, f]) => (
          <div key={l}>
            <div className="tiny" style={{ margin: '10px 0 4px', textTransform: 'uppercase', letterSpacing: '.06em' }}>{l}{l.includes('vlastita') && rotationFor(s.phase)[0] === 'BW_A' ? ' · tvoja faza' : l.includes('opremom') && s.phase === 'oprema' ? ' · tvoja faza' : ''}</div>
            <div className="list">{TEMPLATES.filter((t) => f(t.key)).map((t) => <Block key={t.key} k={t.key} when={t.short} />)}</div>
          </div>
        ))}
      </details>

      <h2>Zadnjih 7 dana</h2>
      <div className="card">
        <div className="daystrip">
          {week.map((x) => {
            const l = logs.filter((q) => q.date === x);
            const st = l.some((q) => q.kind === 'snaga'); const mo = l.length > 0;
            return (
              <div key={x} className={`d ${x === d ? 'today' : ''}`}>
                {dayShort(x)}
                <div className={`dot ${st ? 's' : mo ? 'm' : ''}`}>{st ? '💪' : mo ? l.length : ''}</div>
              </div>
            );
          })}
        </div>
        <div className="tiny" style={{ marginTop: 8 }}>💪 = snaga · broj = reseti/mobilnost</div>
      </div>

      {backupDue && (
        <div className="card warn row">
          <div className="grow small">💾 Prošlo je 7+ dana od zadnje sigurnosne kopije.</div>
          <button className="btn sm" onClick={async () => { if (await backupNow()) toast('Backup spremljen ✅'); }}>Spremi</button>
        </div>
      )}
    </div>
  );
}

export function Ring({ v, size = 54 }: { v: number; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  const col = v >= 70 ? 'var(--ok)' : v >= 45 ? 'var(--warn)' : 'var(--bad)';
  return (
    <svg width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--bg3)" strokeWidth={6} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={6} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fill="var(--tx)" fontSize={size / 3.6} fontWeight={800}>{v}</text>
    </svg>
  );
}
