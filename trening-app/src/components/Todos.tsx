import { useState } from 'react';
import { addDays, dayLong, dayShort, fmtDate, today } from '../lib/util';
import { deleteTodo, isDone, overdue, REP_LABEL, stopTodo, todosOn, toggleTodo, upsertTodo, useTodos, type Todo, type TodoRep } from '../lib/todo';
import { Chips, Sheet, toast } from './ui';

type Draft = { id?: string; title: string; note?: string; date: string; time?: string; rep: TodoRep; done?: string[]; created?: number; until?: string };

/** Jedan red zadatka: kvačica + naziv + vrijeme/ponavljanje. Tap na tekst = uredi. */
export function TodoRow({ t, d, onEdit, late }: { t: Todo; d: string; onEdit: (t: Todo) => void; late?: boolean }) {
  const done = isDone(t, d);
  return (
    <div className={`todo ${done ? 'done' : ''}`} data-testid="todo">
      <button className="todo-box" aria-label={done ? 'Vrati' : 'Odrađeno'} data-testid="todo-check" onClick={async () => { await toggleTodo(t.id, t.rep === 'ne' ? t.date : d); if (!done) toast('✓ Odrađeno'); }}>{done ? '✓' : ''}</button>
      <button className="todo-t" onClick={() => onEdit(t)}>
        <span className="todo-n">{t.title}</span>
        <span className="tiny">{t.time ? `${t.time} · ` : ''}{t.rep !== 'ne' ? `↻ ${REP_LABEL[t.rep]}` : late ? `kasni · ${fmtDate(t.date)}` : 'jednom'}{t.note ? ' · 📝' : ''}</span>
      </button>
    </div>
  );
}

/** Uređivanje / novi zadatak. */
export function TodoSheet({ draft, setDraft }: { draft: Draft | null; setDraft: (d: Draft | null) => void }) {
  const t0 = today();
  const save = async () => {
    if (!draft || !draft.title.trim()) { toast('Upiši zadatak'); return; }
    await upsertTodo({ ...draft, title: draft.title.trim(), time: draft.time || undefined, note: draft.note || undefined });
    toast(draft.id ? 'Spremljeno ✓' : 'Zadatak dodan ✓'); setDraft(null);
  };
  return (
    <Sheet open={!!draft} onClose={() => setDraft(null)}>
      {draft && (
        <div className="col" data-testid="todo-sheet">
          <h2 style={{ margin: 0 }}>{draft.id ? 'Uredi zadatak' : 'Novi zadatak'}</h2>
          <input className="input" data-testid="todo-title" placeholder="Što treba napraviti?" value={draft.title} autoFocus={!draft.id} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <div className="grid2">
            <label className="small">Datum<input className="input" type="date" value={draft.date} onChange={(e) => e.target.value && setDraft({ ...draft, date: e.target.value })} /></label>
            <label className="small">Vrijeme (neobavezno)<input className="input" type="time" value={draft.time ?? ''} onChange={(e) => setDraft({ ...draft, time: e.target.value || undefined })} /></label>
          </div>
          <div className="small muted">Ponavljaj</div>
          <Chips<TodoRep> value={draft.rep} onChange={(v) => setDraft({ ...draft, rep: v })} opts={(Object.keys(REP_LABEL) as TodoRep[]).map((k) => ({ v: k, l: REP_LABEL[k] }))} />
          <textarea className="input" rows={2} placeholder="Bilješka (neobavezno)" value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          <button className="btn pri big" data-testid="todo-save" onClick={save}>Spremi</button>
          {draft.id && (
            <div className="grid2">
              {draft.rep !== 'ne' && <button className="btn" onClick={async () => { await stopTodo(draft.id!, t0); setDraft(null); toast('Ponavljanje završeno'); }}>⏹ Završi ponavljanje</button>}
              <button className="btn danger" onClick={async () => { if (confirm('Obrisati zadatak (i povijest)?')) { await deleteTodo(draft.id!); setDraft(null); toast('Obrisano'); } }}>🗑 Obriši</button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

export const newDraft = (date: string): Draft => ({ title: '', date, rep: 'ne' });

/** Zadaci jednog dana (za dnevni prikaz kalendara i Danas). */
export function DayTodos({ d, compact }: { d: string; compact?: boolean }) {
  const l = useTodos();
  const [draft, setDraft] = useState<Draft | null>(null);
  const t0 = today();
  const list = todosOn(l, d);
  const late = d === t0 ? overdue(l, t0) : [];
  const open = list.filter((t) => !isDone(t, d)).length + late.length;
  if (compact && !list.length && !late.length) return null;
  return (
    <div className="todos" data-testid="day-todos">
      <div className="row between">
        <span className="lbl-up">Zadaci{open ? ` · ${open}` : list.length ? ' · ✓' : ''}</span>
        <button className="btn ghost sm" data-testid="todo-add" onClick={() => setDraft(newDraft(d))}>＋ Zadatak</button>
      </div>
      {late.map((t) => <TodoRow key={t.id} t={t} d={t.date} late onEdit={(x) => setDraft(x)} />)}
      {list.map((t) => <TodoRow key={t.id} t={t} d={d} onEdit={(x) => setDraft(x)} />)}
      {!list.length && !late.length && <div className="tiny" style={{ padding: '6px 0' }}>Nema zadataka za ovaj dan.</div>}
      <TodoSheet draft={draft} setDraft={setDraft} />
    </div>
  );
}

/** Cijeli pregled: kasni, danas, sutra, idućih 7 dana, ponavljajući. */
export function TodoBoard() {
  const l = useTodos();
  const [draft, setDraft] = useState<Draft | null>(null);
  const t0 = today();
  const late = overdue(l, t0);
  const days = Array.from({ length: 8 }, (_, i) => addDays(t0, i));
  const reps = l.filter((t) => t.rep !== 'ne' && (!t.until || t.until >= t0));
  const head = (d: string, i: number) => (i === 0 ? 'Danas' : i === 1 ? 'Sutra' : `${dayLong(d)} ${fmtDate(d)}`);
  return (
    <div data-testid="todo-board">
      <button className="btn pri big" data-testid="todo-add" onClick={() => setDraft(newDraft(t0))}>＋ Novi zadatak</button>
      {late.length > 0 && <><h2>Kasni</h2>{late.map((t) => <TodoRow key={t.id} t={t} d={t.date} late onEdit={(x) => setDraft(x)} />)}</>}
      {days.map((d, i) => {
        // od prekosutra bez dnevnih (već se vide u Danas/Sutra i u „Ponavljajući“)
        const list = todosOn(l, d).filter((t) => i < 2 || (t.rep !== 'dan' && t.rep !== 'radni'));
        if (i > 1 && !list.length) return null;
        return (
          <div key={d}>
            <div className="row between"><h2 style={{ textTransform: i > 1 ? 'uppercase' : undefined }}>{head(d, i)}</h2><button className="btn ghost sm" onClick={() => setDraft(newDraft(d))}>＋</button></div>
            {list.map((t) => <TodoRow key={t.id} t={t} d={d} onEdit={(x) => setDraft(x)} />)}
            {!list.length && <div className="tiny">Ništa.</div>}
          </div>
        );
      })}
      {reps.length > 0 && (
        <>
          <h2>Ponavljajući</h2>
          {reps.map((t) => (
            <button key={t.id} className="todo-rep" onClick={() => setDraft(t)}>
              <span className="todo-n">{t.title}</span><span className="tiny">↻ {REP_LABEL[t.rep]}{t.rep === 'tjedan' || t.rep === 'dvatj' ? ` · ${dayShort(t.date)}` : t.rep === 'mjesec' ? ` · ${Number(t.date.slice(8))}.` : ''}{t.time ? ` · ${t.time}` : ''}</span>
            </button>
          ))}
        </>
      )}
      <TodoSheet draft={draft} setDraft={setDraft} />
    </div>
  );
}
