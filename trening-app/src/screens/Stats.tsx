import { useState } from 'react';
import { EX } from '../data/exercises';
import { db, useLive, type SessionLog } from '../db';
import { addDays, fmtDate, mondayOf, today, mmss } from '../lib/util';
import { Top, toast } from '../components/ui';

const C1 = '#0d9488'; // snaga (validirano za tamnu podlogu)
const C2 = '#8b5cf6'; // reseti/mobilnost

type Pt = { x: string; v: number | null; tip: string };

function LineChart({ data, max, color, unit }: { data: Pt[]; max: number; color: string; unit: string }) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 320, H = 130, L = 28, B = 18, T = 8;
  const n = data.length;
  const x = (i: number) => L + (i * (W - L - 6)) / Math.max(1, n - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  let d = ''; let pen = false;
  data.forEach((p, i) => { if (p.v === null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`; pen = true; });
  const pts = data.map((p, i) => ({ ...p, i })).filter((p) => p.v !== null);
  const last = pts[pts.length - 1];
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W;
    let best = -1, bd = 1e9; pts.forEach((p) => { const dd = Math.abs(x(p.i) - px); if (dd < bd) { bd = dd; best = p.i; } });
    setHi(best >= 0 ? best : null);
  };
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" style={{ width: '100%', touchAction: 'pan-y' }} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHi(null)}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - 4} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" strokeWidth={1} /><text x={L - 4} y={y(max * f) + 3} textAnchor="end">{Math.round(max * f)}</text></g>)}
        <text x={L} y={H - 4}>{data[0] ? fmtDate(data[0].x) : ''}</text>
        <text x={W - 4} y={H - 4} textAnchor="end">{data[n - 1] ? fmtDate(data[n - 1].x) : ''}</text>
        <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.v!)} r={hi === p.i ? 5 : 3} fill={color} stroke="var(--bg2)" strokeWidth={2} />)}
        {hi !== null && <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} stroke="var(--tx3)" strokeDasharray="2 3" />}
        {last && hi === null && <text x={x(last.i)} y={y(last.v!) - 8} textAnchor="end" style={{ fill: 'var(--tx)', fontWeight: 700 }}>{last.v}{unit}</text>}
      </svg>
      {hi !== null && <div className="tiny" style={{ position: 'absolute', top: 0, right: 0, background: 'var(--bg3)', padding: '3px 8px', borderRadius: 8, color: 'var(--tx)' }}>{fmtDate(data[hi].x)} · {data[hi].tip}</div>}
    </div>
  );
}

function WeekBars({ weeks }: { weeks: { w: string; s: number; m: number }[] }) {
  const [hi, setHi] = useState<number | null>(null);
  const W = 320, H = 120, B = 18, T = 6;
  const max = Math.max(4, ...weeks.map((w) => w.s + w.m));
  const bw = (W - 10) / weeks.length - 8;
  const y = (v: number) => (v / max) * (H - T - B);
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" style={{ width: '100%' }} onPointerLeave={() => setHi(null)}>
        <line x1={0} x2={W} y1={H - B} y2={H - B} stroke="var(--line)" />
        {weeks.map((w, i) => {
          const x0 = 5 + i * ((W - 10) / weeks.length) + 4;
          const hs = y(w.s), hm = y(w.m);
          return (
            <g key={w.w} onPointerEnter={() => setHi(i)} onPointerDown={() => setHi(i)}>
              <rect x={x0 - 4} y={T} width={bw + 8} height={H - T - B} fill="transparent" />
              {w.s > 0 && <path d={bar(x0, H - B - hs, bw, hs, w.m === 0)} fill={C1} />}
              {w.m > 0 && <path d={bar(x0, H - B - hs - hm - (w.s > 0 ? 2 : 0), bw, hm, true)} fill={C2} />}
              <text x={x0 + bw / 2} y={H - 4} textAnchor="middle">{fmtDate(w.w).split(' ')[0]}</text>
            </g>
          );
        })}
      </svg>
      {hi !== null && <div className="tiny" style={{ position: 'absolute', top: 0, right: 0, background: 'var(--bg3)', padding: '3px 8px', borderRadius: 8, color: 'var(--tx)' }}>tj. od {fmtDate(weeks[hi].w)}: {weeks[hi].s} snaga · {weeks[hi].m} ostalo</div>}
      <div className="row tiny" style={{ gap: 14, marginTop: 4 }}>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: C1, marginRight: 4 }} />Snaga</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: C2, marginRight: 4 }} />Reseti / mobilnost</span>
      </div>
    </div>
  );
}
function bar(x: number, y: number, w: number, h: number, round: boolean) {
  const r = round ? Math.min(4, h) : 0;
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export function Stats() {
  const d = today();
  const logs = useLive(() => db.logs.orderBy('ts').reverse().toArray(), [], [] as SessionLog[]);
  const checkins = useLive(() => db.checkins.where('date').aboveOrEqual(addDays(d, -29)).toArray(), [d], []);
  const [exSel, setExSel] = useState<string>('');
  const [open, setOpen] = useState<number | null>(null);

  // niz dana s bilo kakvom aktivnošću
  const dates = new Set(logs.map((l) => l.date));
  let streak = 0; let cur = dates.has(d) ? d : addDays(d, -1);
  while (dates.has(cur)) { streak++; cur = addDays(cur, -1); }
  const thisW = mondayOf(d);
  const weekS = logs.filter((l) => l.date >= thisW && l.kind === 'snaga').length;
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisW, -7 * (7 - i))).map((w) => {
    const inW = logs.filter((l) => l.date >= w && l.date < addDays(w, 7));
    return { w, s: inW.filter((l) => l.kind === 'snaga').length, m: inW.filter((l) => l.kind !== 'snaga').length };
  });

  const exIds = [...new Set(logs.flatMap((l) => l.sets.filter((s) => s.reps !== undefined).map((s) => s.exId)))];
  const ex = exSel || exIds[0] || '';
  const exPts: Pt[] = [...logs].reverse().filter((l) => l.sets.some((s) => s.exId === ex && s.reps !== undefined)).map((l) => {
    const ss = l.sets.filter((s) => s.exId === ex && s.reps !== undefined);
    const withKg = ss.some((s) => s.kg);
    const best = Math.max(...ss.map((s) => (withKg ? (s.kg ?? 0) * (1 + (s.reps ?? 0) / 30) : (s.reps ?? 0))));
    const top = ss.reduce((a, s) => ((s.kg ?? 0) * 100 + (s.reps ?? 0) > (a.kg ?? 0) * 100 + (a.reps ?? 0) ? s : a), ss[0]);
    return { x: l.date, v: Math.round(best * 10) / 10, tip: `${top.reps}${top.kg ? ' × ' + top.kg + ' kg' : ' pon.'}${withKg ? ` (e1RM ${Math.round(best)})` : ''}` };
  });
  const exUsesKg = logs.some((l) => l.sets.some((s) => s.exId === ex && s.kg));
  const days30 = Array.from({ length: 30 }, (_, i) => addDays(d, i - 29));
  const cMap = Object.fromEntries(checkins.map((c) => [c.date, c]));
  const readPts: Pt[] = days30.map((x) => ({ x, v: cMap[x]?.score ?? null, tip: cMap[x] ? `${cMap[x].score}%` : '' }));
  const neckPts: Pt[] = days30.map((x) => ({ x, v: cMap[x] ? cMap[x].neck : null, tip: cMap[x] ? `vrat ${cMap[x].neck}/4` : '' }));

  return (
    <div>
      <Top title="Napredak" back={false} right={<a className="btn sm" href="#/ciljevi">🎯 Ciljevi</a>} />
      <div className="grid3">
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{streak}🔥</div><div className="tiny">dana zaredom</div></div>
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{weekS}</div><div className="tiny">snaga ovaj tj.</div></div>
        <div className="card" style={{ margin: 0, textAlign: 'center' }}><div className="kpi">{logs.length}</div><div className="tiny">ukupno sesija</div></div>
      </div>

      <h2>Tjedni ritam</h2>
      <div className="card"><WeekBars weeks={weeks} /></div>

      <h2>Napredak vježbe</h2>
      {exIds.length ? (
        <div className="card">
          <select className="input" value={ex} onChange={(e) => setExSel(e.target.value)}>
            {exIds.map((id) => <option key={id} value={id}>{EX[id]?.name ?? id}</option>)}
          </select>
          <div className="tiny" style={{ margin: '6px 0' }}>{exUsesKg ? 'Procijenjeni 1RM (kg) — najbolja serija treninga' : 'Najviše ponavljanja u seriji'}</div>
          {exPts.length > 1 ? <LineChart data={exPts} max={Math.max(...exPts.map((p) => p.v ?? 0)) * 1.15 || 10} color={C1} unit={exUsesKg ? ' kg' : ''} /> : <p className="small muted">Treba barem 2 treninga s ovom vježbom.</p>}
        </div>
      ) : <p className="small muted">Kad odradiš prvi trening snage, ovdje se crta napredak.</p>}

      <h2>Spremnost (30 dana)</h2>
      <div className="card">{checkins.length ? <LineChart data={readPts} max={100} color={C1} unit="%" /> : <p className="small muted">Radi jutarnji check-in pa se ovdje vidi trend.</p>}</div>
      {checkins.some((c) => c.neck > 0) && (
        <>
          <h2>Vrat (0 = ništa, 4 = jako)</h2>
          <div className="card"><LineChart data={neckPts} max={4} color={C2} unit="" /></div>
        </>
      )}

      <h2>Povijest</h2>
      <div className="list">
        {logs.slice(0, 60).map((l) => (
          <div key={l.id} className="item" style={{ flexDirection: 'column', alignItems: 'stretch' }} onClick={() => setOpen(open === l.id ? null : l.id!)}>
            <div className="row between">
              <div><b>{l.title}</b><div className="tiny">{fmtDate(l.date)} · {mmss(l.durationSec)} · {l.done}/{l.total} koraka{l.feel ? ' · ' + ['', '😫', '😕', '😐', '🙂', '🔥'][l.feel] : ''}</div></div>
              <span className="muted">{open === l.id ? '▾' : '▸'}</span>
            </div>
            {open === l.id && (
              <div className="small" style={{ marginTop: 6 }}>
                {[...new Set(l.sets.map((s) => s.exId))].map((id) => (
                  <div key={id}>{EX[id]?.name}: {l.sets.filter((s) => s.exId === id).map((s) => (s.sec ? `${s.sec}s` : `${s.reps}${s.kg ? '×' + s.kg : ''}${s.rir !== undefined ? ' @' + s.rir : ''}`) + (s.side ? s.side : '')).join(', ')}</div>
                ))}
                {l.note && <div className="note" style={{ marginTop: 6 }}>{l.note}</div>}
                <button className="btn danger sm" style={{ marginTop: 8 }} onClick={async (e) => { e.stopPropagation(); if (confirm('Obrisati ovaj zapis?')) { await db.logs.delete(l.id!); toast('Obrisano'); } }}>Obriši</button>
              </div>
            )}
          </div>
        ))}
        {!logs.length && <p className="muted small">Još nema odrađenih sesija.</p>}
      </div>
    </div>
  );
}
