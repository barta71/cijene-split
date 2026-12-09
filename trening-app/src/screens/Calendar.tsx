import { useState } from 'react';
import { db, useLive, useSettings, type CalEvent, type DayType, type EvType } from '../db';
import { TPL } from '../data/sessions';
import { DAY_EMOJI, DAY_LABEL, plan } from '../engine/planner';
import { adapt, estimateMin } from '../engine/build';
import { addEvent, EV_META, fmtIv, freeSlots, suggestSlot, useCalendar, evDur } from '../engine/calendar';
import { addDays, dayLong, fmtDate, mondayOf, today } from '../lib/util';
import { exportIcs } from '../lib/backup';
import { Chips, Sheet, Toggle, Top, toast } from '../components/ui';

const TYPES = Object.keys(EV_META) as EvType[];
const SPORTS = ['Pickleball', 'Padel', 'Nogomet', 'Trening ekipe', 'Tenis', 'Trčanje'];

type Draft = Omit<CalEvent, 'id'> & { id?: number; weeks: number };

export function CalendarScreen() {
  const t = today();
  const [wk, setWk] = useState(mondayOf(t));
  const end = addDays(wk, 6);
  const s = useSettings();
  const { ev, days, manual } = useCalendar(wk, end);
  const logs = useLive(() => db.logs.where('date').aboveOrEqual(addDays(wk, -30)).toArray(), [wk], []);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [typeFor, setTypeFor] = useState<string | null>(null);
  const list = Array.from({ length: 7 }, (_, i) => addDays(wk, i));

  const newEv = (date: string, type: EvType = 'posao') => {
    const [st, en] = type === 'posao' ? s.shiftJ : ['18:00', '19:30'];
    setDraft({ date, start: st, end: en, type, title: type === 'posao' ? 'Jutarnja smjena' : '', weeks: 1 });
  };

  const save = async () => {
    if (!draft) return;
    const { id, weeks, ...e } = draft;
    const title = e.title.trim() || EV_META[e.type].l;
    if (id) await db.events.put({ ...e, title, id });
    else await addEvent({ ...e, title }, weeks);
    setDraft(null);
    toast(weeks > 1 && !id ? `Dodano za ${weeks} tjedana ✅` : 'Spremljeno ✅');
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
      <Top title="Kalendar" back={false} right={<button className="btn sm" onClick={() => exportIcs()}>📅 iPhone</button>} />
      <p className="small muted" style={{ marginTop: 0 }}>Upiši smjene, sport, učenje i obaveze. App iz toga zna kakav ti je dan i u slobodno vrijeme predlaže trening.</p>
      <div className="row between" style={{ margin: '6px 0 10px' }}>
        <button className="btn sm" onClick={() => setWk(addDays(wk, -7))}>‹</button>
        <button className="btn ghost sm" onClick={() => setWk(mondayOf(t))}><b>{fmtDate(wk)} – {fmtDate(end)}</b>{wk === mondayOf(t) ? ' · ovaj tjedan' : ''}</button>
        <button className="btn sm" onClick={() => setWk(addDays(wk, 7))}>›</button>
      </div>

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
                <button key={e.id} className="evrow" style={{ borderLeftColor: EV_META[e.type].c }} onClick={() => setDraft({ ...e, weeks: 1 })}>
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

      <div className="row wrap" style={{ margin: '4px 0 8px' }}>
        <button className="btn sm" onClick={copyWeek}>📋 Kopiraj tjedan → sljedeći</button>
        <button className="btn sm" onClick={() => exportIcs()}>📅 Plan treninga u iPhone kalendar</button>
      </div>
      <p className="tiny">Tip dana se računa sam (smjena ≥ 9 h ili „teška" = teška smjena, sport = trening ekipe, utakmica = utakmica). Tapni oznaku dana da ga ručno promijeniš. Vrijeme buđenja/spavanja i smjene mijenjaš u Postavkama.</p>

      <Sheet open={!!typeFor} onClose={() => setTypeFor(null)}>
        {typeFor && (
          <>
            <h2 style={{ marginTop: 0 }}>Tip dana · {fmtDate(typeFor)}</h2>
            <div className="chips">
              <button className={`chip ${!manual[typeFor] ? 'on' : ''}`} onClick={() => setManual(typeFor, 'auto')}>🤖 Auto iz kalendara</button>
              {(Object.keys(DAY_LABEL) as DayType[]).map((k) => (
                <button key={k} className={`chip ${manual[typeFor]?.type === k ? 'on' : ''}`} onClick={() => setManual(typeFor, k)}>{DAY_EMOJI[k]} {DAY_LABEL[k]}</button>
              ))}
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={!!draft} onClose={() => setDraft(null)}>
        {draft && (
          <div className="col">
            <h2 style={{ margin: 0 }}>{draft.id ? 'Uredi' : 'Novo'} · {dayLong(draft.date)} {fmtDate(draft.date)}</h2>
            <Chips<EvType> value={draft.type} onChange={(v) => { if (v === draft.type) return; const [a, b] = v === 'posao' ? s.shiftJ : v === 'ucenje' ? ['17:00', '19:00'] : v === 'obaveza' || v === 'ostalo' ? ['12:00', '13:00'] : ['19:00', '20:30']; setDraft({ ...draft, type: v, title: v === 'posao' ? 'Jutarnja smjena' : '', start: draft.id ? draft.start : a, end: draft.id ? draft.end : b }); }} opts={TYPES.map((k) => ({ v: k, l: `${EV_META[k].e} ${EV_META[k].l}` }))} />
            {draft.type === 'posao' && (
              <div className="chips">
                {([['Jutarnja', s.shiftJ], ['Popodnevna', s.shiftP], ['Noćna', s.shiftN]] as [string, [string, string]][]).map(([l, [a, b]]) => (
                  <button key={l} className={`chip ${draft.title === l + ' smjena' ? 'on' : ''}`} onClick={() => setDraft({ ...draft, title: l + ' smjena', start: a, end: b })}>{l} {a}–{b}</button>
                ))}
              </div>
            )}
            {draft.type === 'sport' && (
              <div className="chips">{SPORTS.map((x) => <button key={x} className={`chip ${draft.title === x ? 'on' : ''}`} onClick={() => setDraft({ ...draft, title: x })}>{x}</button>)}</div>
            )}
            <input className="input" placeholder="Naziv (npr. ispit, zubar, padel s ekipom)" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <div className="grid3">
              <label className="small">Datum<input className="input" type="date" value={draft.date} onChange={(e) => e.target.value && setDraft({ ...draft, date: e.target.value })} /></label>
              <label className="small">Od<input className="input" type="time" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></label>
              <label className="small">Do<input className="input" type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></label>
            </div>
            <div className="tiny">Trajanje {Math.floor(evDur(draft) / 60)} h {evDur(draft) % 60} min{draft.end <= draft.start ? ' · završava sljedeći dan' : ''}</div>
            {(draft.type === 'posao' || draft.type === 'sport') && (
              <Toggle on={!!draft.heavy} onChange={(v) => setDraft({ ...draft, heavy: v })} label={draft.type === 'posao' ? 'Cijelo vrijeme na nogama / teško' : 'Intenzivno'} hint="Tada app čuva noge i predlaže gornji dio ili oporavak" />
            )}
            {!draft.id && (
              <>
                <div className="small muted">Ponavljaj svaki tjedan</div>
                <Chips<number> value={draft.weeks} onChange={(v) => setDraft({ ...draft, weeks: v })} opts={[1, 2, 4, 8, 12].map((n) => ({ v: n, l: n === 1 ? 'Ne' : `${n} tj.` }))} />
              </>
            )}
            <button className="btn pri big" onClick={save}>Spremi</button>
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
