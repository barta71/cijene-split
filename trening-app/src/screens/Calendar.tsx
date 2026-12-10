import { useState } from 'react';
import { createPortal } from 'react-dom';
import { TimeGrid, eventItems, type GridItem } from '../components/TimeGrid';
import { DayTodos, TodoBoard } from '../components/Todos';
import { db, useLive, useSettings, type CalEvent, type DayType, type EvType, type Meal } from '../db';
import { TPL } from '../data/sessions';
import { DAY_EMOJI, DAY_LABEL, plan } from '../engine/planner';
import { adapt, estimateMin } from '../engine/build';
import { plannedTrain, shiftTimes, addEventDates, EV_META, fmtIv, freeSlots, fromMin, suggestSlot, toMin, useCalendar, evDur } from '../engine/calendar';
import { addDays, dayLong, dayShort, fmtDate, mondayOf, parse, today } from '../lib/util';
import { exportIcs } from '../lib/backup';
import { Chips, Sheet, Toggle, Top, toast } from '../components/ui';

const TYPES = (Object.keys(EV_META) as EvType[]).filter((k) => k !== 'utakmica');
const SPORTS = ['Pickleball', 'Padel', 'Nogomet', 'Tenis', 'Teretana', 'Trčanje'];

type Rep = 'ne' | 'd7' | 'd28' | 'pp4' | 'w4' | 'w8' | 'w12';
const REP: { v: Rep; l: string }[] = [{ v: 'ne', l: 'Ne' }, { v: 'd7', l: 'Svaki dan 1 tj.' }, { v: 'd28', l: 'Svaki dan 4 tj.' }, { v: 'pp4', l: 'Pon–Pet 4 tj.' }, { v: 'w4', l: 'Tjedno 4 tj.' }, { v: 'w8', l: 'Tjedno 8 tj.' }, { v: 'w12', l: 'Tjedno 12 tj.' }];
const repDates = (d: string, r: Rep): string[] => {
  if (r === 'ne') return [d];
  if (r[0] === 'w') return Array.from({ length: +r.slice(1) }, (_, i) => addDays(d, i * 7));
  const n = r === 'd7' ? 7 : 28;
  const all = Array.from({ length: n }, (_, i) => addDays(d, i));
  return r === 'pp4' ? Array.from({ length: 28 }, (_, i) => addDays(d, i)).filter((x) => { const w = parse(x).getDay(); return w >= 1 && w <= 5; }) : all;
};
const DUR: Record<EvType, number> = { faks: 180, posao: 480, ucenje: 120, trening: 60, sport: 90, utakmica: 120, obaveza: 60, osobno: 60, ostalo: 60 };
type View = 'dan' | 'tjedan' | 'lista' | 'zadaci';

type Draft = Omit<CalEvent, 'id'> & { id?: number; rep: Rep; fixed?: boolean };

export function CalendarScreen() {
  const t = today();
  const [d, setD] = useState(t);
  const [view, setViewS] = useState<View>(() => (localStorage.getItem('calView') as View) || 'dan');
  const setView = (v: View) => { localStorage.setItem('calView', v); setViewS(v); };
  const wk = mondayOf(d);
  const setWk = (w: string) => setD(w === mondayOf(t) ? t : w);
  const end = addDays(wk, 6);
  const meals = useLive(() => db.meals.where('date').between(wk, end, true, true).toArray(), [wk], [] as Meal[]);
  const s = useSettings();
  const { ev, days, manual } = useCalendar(wk, end);
  const logs = useLive(() => db.logs.where('date').aboveOrEqual(addDays(wk, -30)).toArray(), [wk], []);
  const [draft, setDraft] = useState<Draft | null>(null);
  const faks = useLive(async () => ((await db.kv.get('faksNames'))?.value as string[]) ?? [], [], [] as string[]);
  const [typeFor, setTypeFor] = useState<string | null>(null);
  const [sug, setSug] = useState<null | { date: string; key: string; start: string; need: number }>(null);
  const list = Array.from({ length: 7 }, (_, i) => addDays(wk, i));

  const newEv = (date: string, type: EvType = 'posao') => {
    const [st, en] = type === 'posao' ? shiftTimes(date, 'J', s) : ['18:00', '19:30'];
    setDraft({ date, start: st, end: en, type, title: type === 'posao' ? 'Jutarnja smjena' : '', rep: 'ne' });
  };
  /** Tap na prazno mjesto u mreži: novi događaj u to vrijeme. */
  const newAt = (date: string, min: number) => setDraft({ date, start: fromMin(min), end: fromMin(Math.min(min + 60, 1439)), type: 'obaveza', title: '', rep: 'ne', fixed: true });
  const fabNew = () => { const n = new Date(); const m = date0 === t ? Math.min((n.getHours() + 1) * 60, 23 * 60) : 9 * 60; newAt(date0, m); };
  const date0 = view === 'dan' ? d : (d >= wk && d <= end ? d : wk);
  const sugFor = (date: string) => {
    if (date < t) return null;
    const p = plan(date, days, null, logs, s);
    const tpl = p?.main ? TPL[p.main.key] : null;
    if (!tpl) return null;
    const need = estimateMin(adapt(tpl, { variant: 'full', energy: 3 }), s);
    return { key: p!.main!.key, tpl, need, slot: suggestSlot(date, ev, s, need) };
  };
  const gridItems = (date: string): GridItem[] => {
    const out = eventItems(date, ev, (e) => setDraft({ ...e, rep: 'ne' }));
    const sg = sugFor(date);
    if (sg?.slot && !plannedTrain(date, ev)) out.push({ key: 'sug', a: sg.slot[0], b: sg.slot[1], color: 'var(--acc)', dashed: true, label: <>{sg.tpl.emoji} {sg.tpl.short} <span className="tiny">prijedlog</span></>, sub: `${fmtIv(sg.slot)} · ~${sg.need} min · tapni za vrijeme`, onClick: () => setSug({ date, key: sg.key, start: fromMin(sg.slot![0]), need: sg.need }) });
    for (const l of logs.filter((x) => x.date === date)) {
      const e = new Date(l.ts); const b = e.getHours() * 60 + e.getMinutes(); const a = Math.max(0, b - Math.max(15, Math.round(l.durationSec / 60)));
      out.push({ key: `l${l.id}`, a, b: Math.max(b, a + 15), color: '#8A8A8A', label: <>✓ {l.title}</>, sub: `odrađeno · ${Math.round(l.durationSec / 60)} min`, onClick: () => { location.hash = '#/napredak'; } });
    }
    for (const m of meals.filter((x) => x.date === date)) {
      const dt = new Date(m.ts); const a = dt.getHours() * 60 + dt.getMinutes();
      out.push({ key: `m${m.id}`, a, b: a, color: '', mini: true, label: <>🍽️{view === 'dan' ? ` ${m.note || 'obrok'} · ${Math.round(m.items.reduce((x, i) => x + i.p, 0))} g P` : ''}</>, onClick: () => { location.hash = '#/prehrana'; } });
    }
    return out;
  };

  const save = async () => {
    if (!draft) return;
    const { id, rep, fixed: _f, ...e } = draft;
    const title = e.title.trim() || EV_META[e.type].l;
    if (e.type === 'faks' && e.title.trim() && !faks.includes(title)) await db.kv.put({ key: 'faksNames', value: [title, ...faks] });
    if (id) await db.events.put({ ...e, title, id });
    else { const ds = repDates(e.date, rep); await addEventDates({ ...e, title }, ds); setDraft(null); toast(ds.length > 1 ? `Dodano ${ds.length}× ✅` : 'Spremljeno ✅'); return; }
    setDraft(null);
    toast('Spremljeno ✅');
  };
  const del = async (all: boolean) => {
    if (!draft?.id) return;
    if (all && draft.series) await db.events.where('series').equals(draft.series).and((x) => x.date >= draft.date).delete();
    else await db.events.delete(draft.id);
    setDraft(null);
    toast('Obrisano');
  };
  const copyWeek = async () => {
    const src = await db.events.where('date').between(wk, end, true, true).toArray();
    const nx = await db.events.where('date').between(addDays(wk, 7), addDays(end, 7), true, true).count();
    if (nx && !confirm('Sljedeći tjedan već ima događaje. Svejedno dodati kopije?')) return;
    for (const e of src) { const { id: _id, series: _s, ...rest } = e; await db.events.add({ ...rest, date: addDays(e.date, 7) }); }
    toast(`Kopirano ${src.length} događaja na sljedeći tjedan ✅`);
    setWk(addDays(wk, 7));
  };
  const setManual = async (date: string, type: DayType | 'auto') => {
    if (type === 'auto') await db.days.delete(date);
    else await db.days.put({ date, type, shift: days[date]?.shift ?? null });
    setTypeFor(null);
  };

  return (
    <div>
      <Top title="Kalendar" back="/" right={<button className="btn sm" onClick={() => exportIcs()}>📅 iPhone</button>} />
      <div className="chips" style={{ margin: '0 0 8px' }}>
        {([['dan', '📅 Dan'], ['tjedan', '🗓️ Tjedan'], ['lista', '📋 Lista'], ['zadaci', '✓ Zadaci']] as [View, string][]).map(([v, l]) => <button key={v} className={`chip ${view === v ? 'on' : ''}`} onClick={() => setView(v)}>{l}</button>)}
      </div>
      {view === 'zadaci' && <TodoBoard />}
      {view !== 'zadaci' && <div className="row between" style={{ margin: '0 0 8px' }}>
        <button className="btn sm" onClick={() => setD(addDays(d, view === 'dan' ? -1 : -7))}>‹</button>
        <button className="btn ghost sm" onClick={() => setD(t)}>
          {view === 'dan' ? <b style={{ textTransform: 'capitalize' }}>{dayLong(d)} {fmtDate(d)}{d === t ? ' · danas' : ''}</b> : <><b>{fmtDate(wk)} – {fmtDate(end)}</b>{wk === mondayOf(t) ? ' · ovaj tjedan' : ''}</>}
        </button>
        <button className="btn sm" onClick={() => setD(addDays(d, view === 'dan' ? 1 : 7))}>›</button>
      </div>}

      {view === 'dan' && (
        <>
          <div className="row" style={{ gap: 4, marginBottom: 8 }}>
            {list.map((x) => (
              <button key={x} className={`chip grow ${x === d ? 'on' : ''}`} style={{ padding: '4px 0', minHeight: 44, flexDirection: 'column', display: 'flex', alignItems: 'center', fontSize: '.72rem', borderColor: x === t ? 'var(--acc)' : undefined }} onClick={() => setD(x)}>
                <span>{dayShort(x)}</span><b style={{ fontSize: '.95rem' }}>{parse(x).getDate()}</b>
                <span style={{ height: 6, display: 'flex', gap: 2 }}>{(ev[x] ?? []).slice(0, 3).map((e) => <i key={e.id} style={{ width: 5, height: 5, borderRadius: 3, background: EV_META[e.type].c }} />)}</span>
              </button>
            ))}
          </div>
          <div className="row between" style={{ marginBottom: 6 }}>
            <button className="chip" style={{ padding: '3px 8px', minHeight: 28, fontSize: '.75rem' }} onClick={() => setTypeFor(d)}>{DAY_EMOJI[days[d].type]} {DAY_LABEL[days[d].type]}{manual[d] ? ' ✎' : ''}</button>
            <span className="tiny">Tapni prazno mjesto = novo</span>
          </div>
          <DayTodos d={d} />
          <TimeGrid dates={[d]} items={{ [d]: gridItems(d) }} today={t} hourPx={56} onTap={newAt} scrollTo={d === t ? Math.max(0, new Date().getHours() * 60 - 120) : toMin(s.wake ?? '07:00')} />
        </>
      )}

      {view === 'tjedan' && (
        <TimeGrid dates={list} items={Object.fromEntries(list.map((x) => [x, gridItems(x)]))} today={t} hourPx={40} onTap={newAt} scrollTo={toMin(s.wake ?? '07:00')}
          head={(x) => <button style={{ background: 'none', border: 0, color: x === t ? 'var(--acc)' : 'var(--tx)', padding: 0, font: 'inherit' }} onClick={() => { setD(x); setView('dan'); }}><div className="tiny">{dayShort(x)}</div><b>{parse(x).getDate()}</b><div style={{ fontSize: '.7rem' }}>{DAY_EMOJI[days[x].type]}</div></button>} />
      )}

      {view === 'lista' && <>
      <p className="small muted" style={{ marginTop: 0 }}>Upiši smjene, sport, učenje i obaveze. App iz toga zna kakav ti je dan i u slobodno vrijeme predlaže trening.</p>
      {list.map((date) => {
        const dp = days[date];
        const evs = ev[date] ?? [];
        const past = date < t;
        const p = !past ? plan(date, days, null, logs, s) : null;
        const tpl = p?.main ? TPL[p.main.key] : null;
        const need = tpl ? estimateMin(adapt(tpl, { variant: 'full', energy: 3 }), s) : 0;
        const slot = tpl ? suggestSlot(date, ev, s, need) : null;
        const free = freeSlots(date, ev, s);
        return (
          <div key={date} className="card" style={{ padding: 10, opacity: past ? 0.55 : 1, borderColor: date === t ? 'var(--acc)' : undefined }}>
            <div className="row between">
              <b style={{ textTransform: 'capitalize' }}>{dayLong(date)} {fmtDate(date)}{date === t ? ' · danas' : ''}</b>
              <button className="chip" style={{ padding: '3px 8px', minHeight: 28, fontSize: '.75rem' }} onClick={() => setTypeFor(date)}>
                {DAY_EMOJI[dp.type]} {DAY_LABEL[dp.type]}{manual[date] ? ' ✎' : ''}
              </button>
            </div>
            <div className="col" style={{ gap: 4, marginTop: 6 }}>
              {evs.map((e) => (
                <button key={e.id} className="evrow" style={{ borderLeftColor: EV_META[e.type].c }} onClick={() => setDraft({ ...e, rep: 'ne' })}>
                  <span className="tiny" style={{ width: 82, flexShrink: 0 }}>{e.start}–{e.end}</span>
                  <span>{EV_META[e.type].e} {e.title}{e.heavy ? ' · teško' : ''}</span>
                </button>
              ))}
              {!past && tpl && (
                <a className="evrow sug" href={`#/start/${p!.main!.key}`}>
                  <span className="tiny" style={{ width: 82, flexShrink: 0 }}>{slot ? fmtIv(slot) : 'kad stigneš'}</span>
                  <span>{tpl.emoji} {tpl.short} · ~{need} min <span className="tiny">prijedlog</span></span>
                </a>
              )}
            </div>
            <div className="row between" style={{ marginTop: 6 }}>
              <span className="tiny grow">{free.length ? `Slobodno: ${free.slice(0, 3).map(fmtIv).join(' · ')}` : 'Nema slobodnog prozora'}</span>
              <button className="btn sm" onClick={() => newEv(date)}>＋</button>
            </div>
          </div>
        );
      })}

      </>}
      {view !== 'zadaci' && createPortal(<button className="fab" aria-label="Novi događaj" onClick={fabNew}>＋</button>, document.body)}

      <div className="row wrap" style={{ margin: '8px 0 8px' }}>
        <button className="btn sm" onClick={copyWeek}>📋 Kopiraj tjedan</button>
        <button className="btn sm" onClick={() => exportIcs()}>📅 U iPhone kalendar</button>
      </div>
      <p className="tiny">Tip dana se računa sam (smjena ≥ 9 h ili „teška" = teška smjena, sport = trening ekipe, utakmica = utakmica). Tapni oznaku dana da ga ručno promijeniš. Vrijeme buđenja/spavanja i smjene mijenjaš u Postavkama.</p>

      <Sheet open={!!typeFor} onClose={() => setTypeFor(null)}>
        {typeFor && (
          <>
            <h2 style={{ marginTop: 0 }}>Tip dana · {fmtDate(typeFor)}</h2>
            <div className="chips">
              <button className={`chip ${!manual[typeFor] ? 'on' : ''}`} onClick={() => setManual(typeFor, 'auto')}>🤖 Auto</button>
              {(Object.keys(DAY_LABEL) as DayType[]).filter((k) => k !== 'utakmica').map((k) => (
                <button key={k} className={`chip ${manual[typeFor]?.type === k ? 'on' : ''}`} onClick={() => setManual(typeFor, k)}>{DAY_EMOJI[k]} {DAY_LABEL[k]}</button>
              ))}
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={!!sug} onClose={() => setSug(null)}>
        {sug && TPL[sug.key] && (
          <div className="col" data-testid="sug-sheet">
            <h2 style={{ margin: 0 }}>{TPL[sug.key].emoji} {TPL[sug.key].short} · {dayLong(sug.date)} {fmtDate(sug.date)}</h2>
            <div className="small muted">~{sug.need} min. Odaberi kad ćeš trenirati — prijedlog se pretvara u tvoj termin u kalendaru.</div>
            <label className="small">Početak<input className="input" type="time" data-testid="sug-time" value={sug.start} onChange={(e) => e.target.value && setSug({ ...sug, start: e.target.value })} /></label>
            <button className="btn pri big" data-testid="sug-save" onClick={async () => {
              const a = toMin(sug.start);
              await db.events.add({ date: sug.date, start: sug.start, end: fromMin(Math.min(a + sug.need, 1439)), type: 'trening', title: TPL[sug.key].short, tpl: sug.key });
              setSug(null); toast(`Trening u ${sug.start} ✅`);
            }}>🕐 Spremi vrijeme</button>
            {sug.date === t && <button className="btn big" onClick={() => { location.hash = `#/start/${sug.key}`; }}>▶ Kreni sad</button>}
          </div>
        )}
      </Sheet>

      <Sheet open={!!draft} onClose={() => setDraft(null)}>
        {draft && (
          <div className="col">
            <h2 style={{ margin: 0 }}>{draft.id ? 'Uredi' : 'Novo'} · {dayLong(draft.date)} {fmtDate(draft.date)}</h2>
            <Chips<EvType> value={draft.type} onChange={(v) => { if (v === draft.type) return; const [a, b] = v === 'posao' ? shiftTimes(draft.date, 'J', s) : v === 'faks' ? ['08:00', '11:00'] : v === 'ucenje' ? ['17:00', '19:00'] : v === 'obaveza' || v === 'ostalo' || v === 'osobno' ? ['12:00', '13:00'] : ['19:00', '20:30']; const keep = draft.id || (draft.fixed && v !== 'posao'); setDraft({ ...draft, rep: v === 'faks' && !draft.id ? 'w12' : draft.rep, type: v, title: v === 'posao' ? 'Jutarnja smjena' : v === 'faks' ? faks[0] ?? '' : '', start: keep ? draft.start : a, end: draft.id ? draft.end : keep ? fromMin(Math.min(toMin(draft.start) + DUR[v], 1439)) : b }); }} opts={TYPES.map((k) => ({ v: k, l: `${EV_META[k].e} ${EV_META[k].l}` }))} />
            {draft.type === 'posao' && (
              <div className="chips">
                {([['Jutarnja', shiftTimes(draft.date, 'J', s)], ['Popodnevna', shiftTimes(draft.date, 'P', s)]] as [string, [string, string]][]).map(([l, [a, b]]) => (
                  <button key={l} className={`chip ${draft.title === l + ' smjena' ? 'on' : ''}`} onClick={() => setDraft({ ...draft, title: l + ' smjena', start: a, end: b })}>{l} {a}–{b}</button>
                ))}
              </div>
            )}
            {draft.type === 'faks' && (
              <div className="chips">
                {faks.map((x) => <button key={x} className={`chip ${draft.title === x ? 'on' : ''}`} onClick={() => setDraft({ ...draft, title: x })}>🎓 {x}</button>)}
                {faks.length > 0 && <button className="chip" onClick={async () => { const n = prompt('Ukloni s popisa (upiši točno ime):', draft.title); if (n) await db.kv.put({ key: 'faksNames', value: faks.filter((f) => f !== n) }); }}>✕ ukloni</button>}
              </div>
            )}
            {draft.type === 'sport' && (
              <div className="chips">{SPORTS.map((x) => <button key={x} className={`chip ${draft.title === x ? 'on' : ''}`} onClick={() => setDraft({ ...draft, title: x })}>{x}</button>)}</div>
            )}
            <input className="input" placeholder={draft.type === "faks" ? "Kolegij (npr. Matematika 1) — zapamtit ću ga" : "Naziv (npr. ispit, zubar, padel)"} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <div className="grid3">
              <label className="small">Datum<input className="input" type="date" value={draft.date} onChange={(e) => e.target.value && setDraft({ ...draft, date: e.target.value })} /></label>
              <label className="small">Od<input className="input" type="time" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></label>
              <label className="small">Do<input className="input" type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></label>
            </div>
            <textarea className="input" rows={2} placeholder="Bilješka (neobavezno)" value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value || undefined })} />
            <div className="tiny">Trajanje {Math.floor(evDur(draft) / 60)} h {evDur(draft) % 60} min{draft.end <= draft.start ? ' · završava sljedeći dan' : ''}</div>
            {(draft.type === 'posao' || draft.type === 'sport') && (
              <Toggle on={!!draft.heavy} onChange={(v) => setDraft({ ...draft, heavy: v })} label={draft.type === 'posao' ? 'Cijelo vrijeme na nogama / teško' : 'Intenzivno'} hint="Tada app čuva noge i predlaže gornji dio ili oporavak" />
            )}
            {!draft.id && (
              <>
                <div className="small muted">Ponavljaj</div>
                <Chips<Rep> value={draft.rep} onChange={(v) => setDraft({ ...draft, rep: v })} opts={REP} />
              </>
            )}
            <button className="btn pri big" onClick={save}>Spremi</button>
            {draft.tpl && TPL[draft.tpl] && <button className="btn big" onClick={() => { location.hash = `#/start/${draft.tpl}`; }}>▶ Kreni sad</button>}
            {draft.id && (
              <div className="grid2">
                <button className="btn" onClick={() => del(false)}>🗑️ Obriši</button>
                {draft.series ? <button className="btn" onClick={() => del(true)}>🗑️ I sve sljedeće</button> : <span />}
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
