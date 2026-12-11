import { useEffect, useMemo, useState } from 'react';
import { db, getFavs, getKv, NO_PREFS, saveFavs, saveSettings, setKv, useFavs, useKv, type EatAdj, type FavMeal, type FoodPrefs, type Water, type CalEvent, useLive, useSettings, type Meal, type MealItem, type Settings } from '../db';
import { CAT_LABEL, FOOD, FOODS, IDEAS, ideaTotals, type Food, type FoodCat, type Idea } from '../data/foods';
import { eatWindow, fastStatus, hShort, itemFrom, nextPoint, nutriSchedule, nutriTip, r1, regram, suggestIdeas, sumItems, sumMeals, targets, waterTarget } from '../engine/nutrition';
import { addWater } from '../components/NutriToday';
import { exportNutriIcs } from '../lib/backup';
import { fromMin, toMin, useEvents } from '../engine/calendar';
import { addDays, dayShort, fmtDate, today } from '../lib/util';
import { GEMINI_URL, geminiPrompt, parseGemini, type ParsedMeal } from '../lib/gemini';
import { Chips, Sheet, Stepper, Toggle, toast } from '../components/ui';

const hhmm = (ts: number) => new Date(ts).toLocaleTimeString('hr-HR', { hour: '2-digit', minute: '2-digit' });

function Bar({ l, v, t, u, col }: { l: string; v: number; t: number; u: string; col: string }) {
  const pct = Math.min(1, v / Math.max(t, 1));
  return (
    <div style={{ marginTop: 8 }}>
      <div className="row between" style={{ alignItems: 'baseline' }}><span className="lbl-up">{l}</span><span className="bignum">{Math.round(v)}<span className="muted"> / {t} {u}</span>{pct >= 1 ? ' ✓' : ''}</span></div>
      <div className="progress" style={{ height: 8 }}><div style={{ width: `${pct * 100}%`, background: col }} /></div>
    </div>
  );
}

export function NutritionScreen() {
  const [favsOpen, setFavsOpen] = useState(false);
  const s = useSettings();
  const t0 = today();
  const [d, setD] = useState(t0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i); }, []);
  const ev = useEvents(addDays(t0, -1), addDays(t0, 1));
  const meals = useLive(() => db.meals.where('date').equals(d).sortBy('ts'), [d], [] as Meal[]);
  const week = useLive(() => db.meals.where('date').between(addDays(t0, -6), t0, true, true).toArray(), [t0], [] as Meal[]);
  const last = useLive(() => db.meals.orderBy('ts').last(), [], undefined as Meal | undefined);
  const T = targets(s);
  const tot = sumMeals(meals);
  const adj = useKv<EatAdj>('eatAdj', {});
  const water = useKv<Water>('water', {});
  const fs = fastStatus(now, ev, s, last?.ts ?? null, adj);
  const win = eatWindow(t0, ev, s, adj);
  const ideas = suggestIdeas(s, tot, T);

  const [edit, setEdit] = useState<null | { meal: Meal; comment?: string; loading?: boolean }>(null);
  const [goals, setGoals] = useState(false);
  const [quick, setQuick] = useState(false);
  const [allIdeas, setAllIdeas] = useState(false);
  const [paste, setPaste] = useState<null | { text: string; err?: string }>(null);
  const newMeal = (p: Partial<Meal> = {}): Meal => ({ date: d, ts: d === t0 ? Date.now() : new Date(`${d}T12:00`).getTime(), items: [], src: 'rucno', ...p });

  const openParsed = (r: ParsedMeal) => {
    setEdit({ meal: newMeal({ src: 'gemini', note: r.title || undefined, items: r.items }), comment: r.comment ? `🤖 ${r.comment}` : (r.items.length ? undefined : 'Gemini nije našao hranu na slici — dodaj ručno.') });
  };
  /** Pročitaj međuspremnik; ako ne ide ili nije prepoznato, otvori polje za ručno lijepljenje. */
  const pasteFromClipboard = async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { setPaste({ text: '', err: 'Ne mogu sam pročitati međuspremnik. Dugo pritisni polje ispod → Zalijepi (Paste).' }); return; }
    const r = parseGemini(text);
    if (r) { setPaste(null); openParsed(r); return; }
    setPaste({ text, err: text.trim() ? 'Ne prepoznajem ovaj tekst kao obrok. Provjeri jesi li kopirao Geminijev odgovor (tipka Kopiraj ispod odgovora).' : 'Međuspremnik je prazan. U Geminiju tapni Kopiraj ispod odgovora pa probaj opet.' });
  };
  const fromIdea = (i: Idea) => setEdit({ meal: newMeal({ src: 'ideja', note: i.t, items: i.items.filter(([id]) => FOOD[id]).map(([id, g]) => itemFrom(FOOD[id], g)) }) });

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(t0, i - 6));

  return (
    <div>
      <div className="row between">
        <h1>Prehrana</h1>
        <button className="btn ghost sm" onClick={() => setGoals(true)}>⚙️ Ciljevi</button>
      </div>

      {!s.kg && (
        <button className="card warn row" style={{ width: '100%', textAlign: 'left', color: 'var(--tx)' }} onClick={() => setGoals(true)}>
          <div className="grow small"><b>Upiši težinu, visinu i godine</b> — da izračunam tvoj cilj proteina (sad je okvirno 140 g).</div><span>›</span>
        </button>
      )}

      <FavCard onAte={async (f) => { const tot = sumItems(f.items); await db.meals.add(newMeal({ src: 'rucno', note: f.name, items: f.items })); toast(`Pojeo: ${f.name} ✅ +${Math.round(tot.p)} g proteina`); }} />
      <GeminiCard s={s} onPaste={pasteFromClipboard} onManual={() => setPaste({ text: '' })} />
      <div className="row" style={{ gap: 8, marginBottom: 10 }}>
        <button className="btn pri grow" data-testid="quick-open" onClick={() => setQuick(true)}>⚡ Brzo od oka</button>
        <button className="btn grow" onClick={() => setEdit({ meal: newMeal() })}>✍️ Po namirnicama</button>
      </div>
      <button className="btn" data-testid="favs-open" style={{ width: '100%', marginBottom: 10 }} onClick={() => setFavsOpen(true)}>💾 Spremljeni obroci ›</button>

      {d === t0 && (
        <div className="card hero">
          <div style={{ fontWeight: 750, fontSize: '1.2rem' }}>{fs.label}</div>
          <div className="tiny">{fs.sub}</div>
          <div className="progress" style={{ height: 8, marginTop: 8 }}><div style={{ width: `${fs.pct * 100}%`, background: fs.state === 'posti' ? 'var(--warn)' : 'var(--ok)' }} /></div>
          <FastStrip s={s} ev={ev} adj={adj} now={now} />
        </div>
      )}

      <div className="row between" style={{ marginTop: 6 }}>
        <button className="btn ghost sm" onClick={() => setD(addDays(d, -1))}>‹</button>
        <b>{d === t0 ? 'Danas' : `${dayShort(d)}, ${fmtDate(d)}`}</b>
        <button className="btn ghost sm" disabled={d >= t0} onClick={() => setD(addDays(d, 1))}>›</button>
      </div>

      <div className="card">
        <Bar l="Protein" v={tot.p} t={T.p} u="g" col="var(--acc)" />
        <Bar l="Vlakna" v={tot.f} t={T.f} u="g" col="var(--tx)" />
        <div className="row between tiny" style={{ marginTop: 8 }}>
          <span>🔥 {Math.round(tot.k)} kcal{T.k ? ` / ~${T.k}` : ''}</span><span>cilj proteina: {T.pNote}</span>
        </div>
        {tot.hasCM && <div className="tiny" style={{ marginTop: 4 }} data-testid="day-cm"><span className="macro">🍚 UH {Math.round(tot.c)} g</span><span className="macro">🧈 Masti {Math.round(tot.m)} g</span></div>}
        {d === t0 && <div className="small" style={{ marginTop: 8 }}>💡 {nutriTip(tot, T)}</div>}
      </div>

      {d === t0 && <ScheduleCard s={s} win={win} T={T} fiber={tot.f} glasses={water[t0] ?? 0} now={now} />}

      <h2>Obroci</h2>
      {meals.length === 0 && <div className="card tiny">Još nema obroka{d === t0 ? ' danas' : ''}.</div>}
      <div className="list">
        {meals.map((m) => {
          const st = sumItems(m.items);
          return (
            <button key={m.id} className="item" style={{ textAlign: 'left', width: '100%' }} onClick={() => setEdit({ meal: m })}>
              {m.photo ? <img src={m.photo} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10 }} /> : <div className="em">{m.src === 'ideja' ? '💡' : m.src === 'gemini' ? '✨' : m.src === 'brzo' ? '⚡' : '🍽️'}</div>}
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="tiny">{hhmm(m.ts)}{m.note ? ` · ${m.note}` : ''}</div>
                <div className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.items.map((i) => i.n).join(', ') || '—'}</div>
                <div className="tiny">P {Math.round(st.p)} g · V {Math.round(st.f)} g · {Math.round(st.k)} kcal{st.hasCM ? ` · UH ${Math.round(st.c)} · M ${Math.round(st.m)}` : ''}</div>
              </div>
              <span className="muted">›</span>
            </button>
          );
        })}
      </div>

      {d === t0 && (
        <>
          <h2>💡 Što sad pojesti</h2>
          <div className="list">
            {(allIdeas ? IDEAS.filter((i) => !i.items.some(([id]) => s.dislikes.includes(id))).map((i) => ({ ...i, tot: ideaTotals(i) })) : ideas).map((i) => (
              <details key={i.id} className="card" style={{ padding: 10, margin: 0 }}>
                <summary style={{ cursor: 'pointer' }}>
                  <b>{i.e} {i.t}</b>
                  <div className="tiny">{i.when} · P {Math.round(i.tot.p)} g · V {Math.round(i.tot.f)} g · {Math.round(i.tot.k)} kcal</div>
                </summary>
                <div className="small" style={{ marginTop: 6 }}>{i.items.map(([id, g]) => `${FOOD[id]?.n} ${g} g`).join(' · ')}</div>
                <div className="tiny" style={{ marginTop: 4 }}>{i.how}</div>
                <button className="btn sm pri" style={{ marginTop: 8 }} onClick={() => fromIdea(i)}>＋ Pojeo</button>
              </details>
            ))}
          </div>
          <button className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setAllIdeas(!allIdeas)}>{allIdeas ? 'Prikaži samo prijedloge' : `Sve ideje (${IDEAS.length})`}</button>
        </>
      )}

      <h2>Zadnjih 7 dana</h2>
      <div className="card">
        <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 90 }}>
          {weekDays.map((x) => {
            const st = sumMeals(week.filter((m) => m.date === x));
            return (
              <button key={x} className="grow col" style={{ alignItems: 'center', gap: 2, background: 'none', border: 0, color: 'var(--tx)', padding: 0 }} onClick={() => setD(x)}>
                <div className="row" style={{ gap: 2, alignItems: 'flex-end', height: 64 }}>
                  <div style={{ width: 9, height: `${Math.min(1, st.p / T.p) * 64}px`, background: 'var(--acc)', borderRadius: 3 }} />
                  <div style={{ width: 9, height: `${Math.min(1, st.f / T.f) * 64}px`, background: 'var(--tx)', borderRadius: 3 }} />
                </div>
                <span className="tiny" style={{ fontWeight: x === d ? 800 : 400 }}>{dayShort(x)}</span>
              </button>
            );
          })}
        </div>
        <div className="tiny" style={{ marginTop: 6 }}>Tirkizno = protein, zeleno = vlakna (puni stupac = cilj). Tapni dan za detalje.</div>
      </div>

      {paste && <PasteSheet init={paste.text} err={paste.err} onClose={() => setPaste(null)} onOk={(r) => { setPaste(null); openParsed(r); }} />}
      {edit && <MealEditor init={edit.meal} comment={edit.comment} loading={edit.loading} s={s} onClose={() => setEdit(null)} />}
      <GoalsSheet open={goals} onClose={() => setGoals(false)} s={s} />
      <FavsSheet open={favsOpen} onClose={() => setFavsOpen(false)}
        onAte={async (f) => { const tot = sumItems(f.items); await db.meals.add(newMeal({ src: 'rucno', note: f.name, items: f.items })); toast(`Pojeo: ${f.name} ✅ +${Math.round(tot.p)} g proteina`); setFavsOpen(false); }}
        onOpen={(f) => { setFavsOpen(false); setEdit({ meal: newMeal({ src: 'rucno', note: f.name, items: f.items.map((x) => ({ ...x })) }) }); }} />
      {quick && <QuickSheet onClose={() => setQuick(false)} onSave={async (items) => { await db.meals.add(newMeal({ src: 'brzo', note: '⚡ Od oka', items })); const t = sumItems(items); toast(`Spremljeno ✅ +${Math.round(t.p)} g proteina`); setQuick(false); }} />}
    </div>
  );
}

function MealEditor({ init, comment, loading, s, onClose }: { init: Meal; comment?: string; loading?: boolean; s: Settings; onClose: () => void }) {
  const [items, setItems] = useState<MealItem[]>(init.items);
  const [time, setTime] = useState(hhmm(init.ts));
  const [date, setDate] = useState(init.date);
  const [picking, setPicking] = useState(init.items.length === 0 && !loading && init.src !== 'gemini');
  useEffect(() => { setItems(init.items); }, [init.items]);
  const st = sumItems(items);
  const saveFav = async () => {
    if (!items.length) { toast('Dodaj barem jednu namirnicu'); return; }
    const name = prompt('Ime spremljenog obroka (npr. Zobena s proteinom):', init.note || '')?.trim();
    if (!name) return;
    await saveFavs([...(await getFavs()), { id: String(Date.now()), name, items }]);
    toast(`💾 Spremljeno u Spremljene obroke: ${name}`);
  };
  const save = async () => {
    if (!items.length) { toast('Dodaj barem jednu namirnicu'); return; }
    const [h, m] = time.split(':').map(Number);
    const dt = new Date(`${date}T00:00`); dt.setHours(h || 0, m || 0);
    const meal: Meal = { ...init, date, items, ts: dt.getTime() };
    if (meal.id) await db.meals.put(meal); else await db.meals.add(meal);
    const pr = await getKv<FoodPrefs>('foodPrefs', NO_PREFS); const g = { ...pr.g };
    for (const it of items) if (it.id && FOOD[it.id]) g[it.id] = it.g;
    await setKv('foodPrefs', { ...pr, g });
    if (meal.src === 'gemini' && !s.geminiSetup) await saveSettings({ geminiSetup: true });
    toast(`Spremljeno ✅ +${Math.round(st.p)} g proteina`); onClose();
  };
  return (
    <Sheet open onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>{init.id ? 'Uredi obrok' : init.src === 'gemini' ? '✨ Obrok iz Geminija' : 'Novi obrok'}</h2><button className="btn ghost sm" onClick={onClose}>✕</button></div>
      {init.photo && <img src={init.photo} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12, marginTop: 8 }} />}
      {loading && <div className="card small">🔍 Prepoznajem obrok… (5–15 s)</div>}
      {init.note && <div className="small" style={{ marginTop: 6 }}><b>{init.note}</b></div>}
      {comment && <div className="card small">{comment}</div>}
      {init.src === 'gemini' && !init.id && items.length > 0 && <p className="tiny" style={{ margin: '4px 0' }}>Provjeri grame (− / +), sve se preračuna. Onda „Spremi obrok".</p>}

      {items.map((it, i) => (
        <div key={i} className="card" style={{ padding: 10, margin: '6px 0' }}>
          <div className="row between"><b className="small">{it.id ? FOOD[it.id]?.e : '🍽️'} {it.n}</b><button className="btn ghost sm" onClick={() => setItems(items.filter((_, j) => j !== i))}>🗑</button></div>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <div style={{ flex: '0 0 170px' }}><Stepper value={it.g} step={10} min={5} max={2000} label="g" onChange={(g) => setItems(items.map((x, j) => (j === i ? regram(x, g) : x)))} /></div>
            <div className="tiny">P {it.p} · V {it.f} · {it.k} kcal{it.c !== undefined || it.m !== undefined ? <><br />UH {it.c ?? '–'} · M {it.m ?? '–'}</> : null}</div>
          </div>
        </div>
      ))}

      {picking ? <FoodPicker s={s} onPick={(it) => { setItems([...items, it]); toast(`+ ${it.n}`); }} onDone={() => setPicking(false)} /> : (
        <button className="btn" style={{ width: '100%', marginTop: 6 }} onClick={() => setPicking(true)}>＋ Dodaj namirnicu</button>
      )}

      <div className="card row between" style={{ marginTop: 10 }}>
        <div className="small" data-testid="meal-total"><b>Ukupno:</b> P {r1(st.p)} g · V {r1(st.f)} g · {Math.round(st.k)} kcal{st.hasCM && <div className="tiny">UH {r1(st.c)} g · masti {r1(st.m)} g</div>}</div>
        <div className="col" style={{ gap: 4 }}>
          <input className="input" type="date" data-testid="meal-date" max={today()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} style={{ width: 140 }} />
          <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} style={{ width: 140 }} />
        </div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        {init.id && <button className="btn danger" onClick={async () => { if (confirm('Obrisati obrok?')) { await db.meals.delete(init.id!); onClose(); } }}>🗑</button>}
        <button className="btn pri big grow" disabled={loading} onClick={save}>✓ Spremi obrok</button>
      </div>
      <button className="btn ghost" style={{ width: '100%', marginTop: 8 }} disabled={loading || !items.length} onClick={saveFav}>💾 U spremljene</button>
    </Sheet>
  );
}

function FoodPicker({ s, onPick, onDone }: { s: Settings; onPick: (it: MealItem) => void; onDone: () => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FoodCat | 'cesto'>('cesto');
  const [custom, setCustom] = useState(false);
  const prefs = useKv<FoodPrefs>('foodPrefs', NO_PREFS);
  const recent = useLive(() => db.meals.orderBy('ts').reverse().limit(40).toArray(), [], [] as Meal[]);
  /** Zadnje korištene (redom, bez omiljenih) i „često“ (po broju korištenja + osnovni popis). */
  const { lastIds, freq } = useMemo(() => {
    const c: Record<string, number> = {}; const order: string[] = [];
    for (const m of recent) for (const i of m.items) if (i.id && FOOD[i.id]) { c[i.id] = (c[i.id] ?? 0) + 1; if (!order.includes(i.id)) order.push(i.id); }
    const lastIds = order.filter((id) => !prefs.fav.includes(id)).slice(0, 8);
    const ids = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    const base = ['jaje', 'skyr', 'piletina', 'grah', 'zob', 'kruh_raz', 'svjezi_sir', 'jabuka', 'maline', 'salata', 'leca', 'bademi'];
    const freq = [...new Set([...ids, ...base])].filter((id) => !prefs.fav.includes(id) && !lastIds.includes(id)).slice(0, 10);
    return { lastIds, freq };
  }, [recent, prefs.fav]);
  const toggleFav = async (id: string) => {
    const cur = await getKv<FoodPrefs>('foodPrefs', NO_PREFS);
    const fav = cur.fav.includes(id) ? cur.fav.filter((x) => x !== id) : [...cur.fav, id];
    await setKv('foodPrefs', { ...cur, fav });
    toast(fav.includes(id) ? `☆ ${FOOD[id]?.n} u omiljenima` : `Maknuto iz omiljenih`);
  };
  const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const ok = (f?: Food) => !!f && (!s.dislikes.includes(f.id) || !!q);
  const gOf = (f: Food) => prefs.g[f.id] ?? f.g;
  const Row = ({ f }: { f: Food }) => (
    <div className="fp-row">
      <button className="item" style={{ padding: '6px 10px', textAlign: 'left' }} data-testid={`fp-${f.id}`} onClick={() => onPick(itemFrom(f, gOf(f)))}>
        <div style={{ fontSize: 22 }}>{f.e}</div>
        <div className="grow"><div className="small">{f.n}</div><div className="tiny">{prefs.g[f.id] ? `zadnje ${gOf(f)} g` : `${f.u} (${f.g} g)`} · P {r1(f.p * gOf(f) / 100)} · V {r1(f.f * gOf(f) / 100)}</div></div>
        <b style={{ color: 'var(--acc)' }}>＋</b>
      </button>
      <button className="fp-star" aria-label="Omiljena" data-testid={`star-${f.id}`} onClick={() => toggleFav(f.id)}>{prefs.fav.includes(f.id) ? '★' : '☆'}</button>
    </div>
  );
  const sec = (title: string, ids: string[]) => {
    const fs = ids.map((id) => FOOD[id]).filter(ok) as Food[];
    return fs.length ? <><div className="fp-h">{title}</div>{fs.map((f) => <Row key={f.id} f={f} />)}</> : null;
  };
  const list = q ? FOODS.filter((f) => norm(f.n).includes(norm(q))) : cat === 'cesto' ? [] : FOODS.filter((f) => f.c === cat);
  const shown = list.filter(ok);
  const [cn, setCn] = useState({ n: '', g: 100, p: 0, f: 0, k: 0 });
  return (
    <div className="card" style={{ padding: 10 }}>
      <div className="row" style={{ gap: 6 }}>
        <input className="input grow" placeholder="🔎 Traži (npr. jaje, grah…)" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn sm" onClick={onDone}>Gotovo</button>
      </div>
      {!q && <div style={{ marginTop: 6 }}><Chips scroll value={cat} onChange={setCat} opts={[{ v: 'cesto' as const, l: '⭐ Moje' }, ...(Object.keys(CAT_LABEL) as FoodCat[]).map((c) => ({ v: c, l: CAT_LABEL[c] }))]} /></div>}
      <div className="col" style={{ gap: 4, marginTop: 6, maxHeight: 340, overflowY: 'auto' }}>
        {!q && cat === 'cesto' ? <>
          {sec('★ Omiljene', prefs.fav)}
          {!prefs.fav.length && <div className="tiny">Tapni ☆ uz namirnicu da je staviš u omiljene — onda je uvijek ovdje na vrhu.</div>}
          {sec('🕘 Zadnje', lastIds)}
          {sec('Često', freq)}
        </> : shown.map((f) => <Row key={f.id} f={f} />)}
        {(q || cat !== 'cesto') && !shown.length && <div className="tiny">Nema u bazi — dodaj kao vlastitu namirnicu ↓</div>}
      </div>
      {custom ? (
        <div className="col" style={{ marginTop: 8, gap: 6 }}>
          <input className="input" placeholder="Naziv (npr. burek, sendvič…)" value={cn.n} onChange={(e) => setCn({ ...cn, n: e.target.value })} />
          <div className="grid2">
            {([['g', 'grama'], ['p', 'protein g'], ['f', 'vlakna g'], ['k', 'kcal']] as const).map(([k, l]) => (
              <label key={k} className="tiny">{l}<input className="input" type="number" inputMode="decimal" value={cn[k] || ''} onChange={(e) => setCn({ ...cn, [k]: +e.target.value })} /></label>
            ))}
          </div>
          <button className="btn" disabled={!cn.n} onClick={() => { onPick({ n: cn.n, g: cn.g, p: cn.p, f: cn.f, k: cn.k }); setCn({ n: '', g: 100, p: 0, f: 0, k: 0 }); setCustom(false); }}>＋ Dodaj</button>
        </div>
      ) : <button className="btn ghost sm" style={{ marginTop: 6 }} onClick={() => setCustom(true)}>✏️ Vlastita namirnica</button>}
    </div>
  );
}

function GoalsSheet({ open, onClose, s }: { open: boolean; onClose: () => void; s: Settings }) {
  const up = (p: Partial<Settings>) => saveSettings(p);
  const T = targets(s);
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>Ciljevi prehrane</h2><button className="btn ghost sm" onClick={onClose}>✕</button></div>
      <div className="grid3" style={{ marginTop: 8 }}>
        <label className="tiny">Težina (kg)<input className="input" type="number" inputMode="decimal" value={s.kg || ''} onChange={(e) => up({ kg: +e.target.value })} /></label>
        <label className="tiny">Visina (cm)<input className="input" type="number" inputMode="numeric" value={s.cm || ''} onChange={(e) => up({ cm: +e.target.value })} /></label>
        <label className="tiny">Godine<input className="input" type="number" inputMode="numeric" value={s.age || ''} onChange={(e) => up({ age: +e.target.value })} /></label>
      </div>
      <div className="small" style={{ marginTop: 8 }}>Cilj: <b>skinuti mast i graditi mišić</b> → protein <b>{T.p} g</b>, vlakna <b>{T.f} g</b>{T.k ? <>, okvirno <b>{T.k} kcal</b></> : ''} dnevno.</div>
      <div className="small muted" style={{ marginTop: 8 }}>Protein po kg tjelesne težine</div>
      <Stepper value={s.protPerKg} step={0.1} min={1.2} max={2.6} label="g/kg" onChange={(v) => up({ protPerKg: v })} />
      <div className="small muted" style={{ marginTop: 8 }}>Vlakna dnevno</div>
      <Stepper value={s.fiberT} step={5} min={20} max={60} label="g" onChange={(v) => up({ fiberT: v })} />
      <p className="tiny">Vlakna povećavaj postupno (+5 g tjedno) i pij više vode — inače nadutost.</p>

      <h3>⏳ Post</h3>
      <Chips value={s.fastH} onChange={(v) => up({ fastH: v })} opts={[{ v: 12, l: '12:12' }, { v: 14, l: '14:10' }, { v: 16, l: '16:8' }]} />
      <Toggle on={s.fastShift} onChange={(v) => up({ fastShift: v })} label="Pomiči prozor prema smjeni" hint="Jutarnja smjena: jedeš od početka smjene · popodnevna: zadnji obrok na kraju smjene · slobodan dan: sat nakon buđenja" />
      {!s.fastShift && <label className="small">Početak jela<input className="input" type="time" value={s.eatStart} onChange={(e) => up({ eatStart: e.target.value })} /></label>}

      <h3>🚫 Ne jedem / ne paše mi</h3>
      <p className="tiny" style={{ marginTop: 0 }}>Označeno se ne predlaže i skriveno je u brzom unosu.</p>
      {(Object.keys(CAT_LABEL) as FoodCat[]).map((c) => (
        <details key={c} style={{ margin: '4px 0' }}>
          <summary className="small" style={{ cursor: 'pointer' }}>{CAT_LABEL[c]} {FOODS.filter((f) => f.c === c && s.dislikes.includes(f.id)).length ? `· ${FOODS.filter((f) => f.c === c && s.dislikes.includes(f.id)).map((f) => f.n).join(', ')}` : ''}</summary>
          <div className="chips" style={{ marginTop: 6 }}>
            {FOODS.filter((f) => f.c === c).map((f) => {
              const no = s.dislikes.includes(f.id);
              return <button key={f.id} className={`chip ${no ? 'on' : ''}`} style={no ? { background: 'var(--bad-soft)', borderColor: 'var(--bad)', color: 'var(--bad)' } : {}} onClick={() => up({ dislikes: no ? s.dislikes.filter((x) => x !== f.id) : [...s.dislikes, f.id] })}>{no ? '🚫 ' : ''}{f.n}</button>;
            })}
          </div>
        </details>
      ))}

      <h3>✨ Gemini</h3>
      <p className="tiny" style={{ marginTop: 0 }}>Ako promijeniš „Ne jedem" ili želiš ponovno postaviti Gemini, kopiraj upute opet i zamijeni ih u svom Gemu.</p>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn sm" onClick={() => copyPrompt(s)}>📋 Kopiraj upute</button>
        {s.geminiSetup && <button className="btn sm ghost" onClick={() => up({ geminiSetup: false })}>Prikaži vodič opet</button>}
      </div>
      <button className="btn" style={{ width: '100%', marginTop: 14 }} onClick={onClose}>Gotovo</button>
    </Sheet>
  );
}

async function copyPrompt(s: Settings) {
  const txt = geminiPrompt(s.dislikes);
  try { await navigator.clipboard.writeText(txt); toast('📋 Upute kopirane — zalijepi ih u Gemini'); return true; }
  catch { prompt('Kopiraj ovaj tekst (označi sve → Kopiraj):', txt); return false; }
}

/** Gemini: prvi put vodič u 3 koraka, poslije kompaktni gumbi. */
function GeminiCard({ s, onPaste, onManual }: { s: Settings; onPaste: () => void; onManual: () => void }) {
  const [copied, setCopied] = useState(false);
  const [opened, setOpened] = useState(false);
  const openBtn = (cls: string, onClick?: () => void, label = '✨ Otvori Gemini ↗') => <a className={cls} href={GEMINI_URL} target="_blank" rel="noopener" onClick={onClick}>{label}</a>;
  if (s.geminiSetup) {
    return (
      <div className="card gem" style={{ padding: 12 }}>
        <div className="row between"><b>📸 Obrok iz Geminija</b><span className="tiny">slikaj → Kopiraj → Zalijepi</span></div>
        <div className="grid2" style={{ marginTop: 8 }}>
          {openBtn('btn big', undefined, '✨ Gemini ↗')}
          <button className="btn pri big" onClick={onPaste}>📥 Zalijepi odgovor</button>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn sm grow" data-testid="gem-copy" onClick={async () => { await copyPrompt(s); setCopied(true); }}>{copied ? '✓ Upute kopirane' : '📋 Kopiraj upute'}</button>
          <button className="btn ghost sm" onClick={onManual}>✍️ Ručno</button>
        </div>
        {copied && <div className="tiny" style={{ marginTop: 4 }}>Zalijepi u Gemini (ili u Gem „Forma“ → Upute), pa slikaj obrok.</div>}
      </div>
    );
  }
  return (
    <div className="card gem">
      <div style={{ fontWeight: 750, fontSize: '1.1rem' }}>📸 Obrok iz Geminija</div>
      <div className="tiny">Postavi jednom (2 min). Poslije je svaki obrok: slikaj u Geminiju → Kopiraj → ovdje Zalijepi → Spremi.</div>
      <div style={{ marginTop: 6 }}>
        <div className={`gem-step ${copied ? 'done' : ''}`}>
          <div className="gem-n">{copied ? '✓' : 1}</div>
          <div className="grow">
            <button className="btn pri" style={{ width: '100%' }} onClick={async () => { await copyPrompt(s); setCopied(true); }}>📋 Kopiraj upute</button>
            <div className="tiny" style={{ marginTop: 4 }}>Najbolje kao <b>Gem</b>: u Geminiju ☰ izbornik → <b>Gems</b> → <b>Novi Gem</b> → ime „Forma" → zalijepi u <b>Upute</b> → Spremi. Ili zalijepi kao prvu poruku u novi chat i uvijek koristi taj chat.</div>
          </div>
        </div>
        <div className={`gem-step ${opened ? 'done' : ''}`}>
          <div className="gem-n">{opened ? '✓' : 2}</div>
          <div className="grow">
            {openBtn('btn', () => setOpened(true))}
            <div className="tiny" style={{ marginTop: 4 }}>Otvori Gem „Forma" (ili svoj chat), tapni 📷 i slikaj obrok. Kad odgovori, tapni <b>Kopiraj</b> ispod odgovora.</div>
          </div>
        </div>
        <div className="gem-step">
          <div className="gem-n">3</div>
          <div className="grow">
            <button className="btn pri" style={{ width: '100%' }} onClick={onPaste}>📥 Zalijepi odgovor</button>
            <div className="tiny" style={{ marginTop: 4 }}>Vrati se ovdje i tapni. iPhone pita „Zalijepi" — dopusti. Provjeriš grame i tapneš <b>Spremi obrok</b>. <button className="btn ghost sm" style={{ minHeight: 0, padding: '0 4px' }} onClick={onManual}>✍️ ručno</button></div>
          </div>
        </div>
      </div>
      <button className="btn ghost sm" onClick={() => saveSettings({ geminiSetup: true })}>✓ Već sam postavio — sakrij vodič</button>
    </div>
  );
}

function PasteSheet({ init, err, onClose, onOk }: { init: string; err?: string; onClose: () => void; onOk: (r: ParsedMeal) => void }) {
  const [txt, setTxt] = useState(init);
  const [e, setE] = useState(err);
  const go = () => { const r = parseGemini(txt); if (r) onOk(r); else setE('Ne prepoznajem obrok u ovom tekstu. Zalijepi cijeli Geminijev odgovor.'); };
  return (
    <Sheet open onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>📥 Zalijepi odgovor</h2><button className="btn ghost sm" onClick={onClose}>✕</button></div>
      {e && <div className="card warn small">{e}</div>}
      <textarea className="input paste-ta" data-testid="paste-ta" placeholder="Dugo pritisni ovdje → Zalijepi (Paste)" value={txt} onChange={(x) => { setTxt(x.target.value); setE(undefined); }} />
      <button className="btn pri big" style={{ marginTop: 8 }} disabled={!txt.trim()} onClick={go}>✓ Učitaj obrok</button>
    </Sheet>
  );
}

/** Mala kartica za početni ekran. */
export function NutritionCard() {
  const s = useSettings();
  const d = today();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i); }, []);
  const ev = useEvents(addDays(d, -1), addDays(d, 1));
  const meals = useLive(() => db.meals.where('date').equals(d).toArray(), [d], [] as Meal[]);
  const last = useLive(() => db.meals.orderBy('ts').last(), [], undefined as Meal | undefined);
  const T = targets(s); const tot = sumMeals(meals);
  const fs = fastStatus(now, ev, s, last?.ts ?? null);
  return (
    <a className="card" href="#/prehrana" style={{ display: 'block', textDecoration: 'none', color: 'var(--tx)', padding: 10 }}>
      <div className="row between"><b>{fs.label}</b><span className="tiny">prehrana ›</span></div>
      <div className="tiny">{fs.sub}</div>
      <div className="grid2" style={{ marginTop: 6 }}>
        <div className="tiny">🥩 {Math.round(tot.p)}/{T.p} g<div className="progress"><div style={{ width: `${Math.min(100, tot.p / T.p * 100)}%` }} /></div></div>
        <div className="tiny">🌾 {Math.round(tot.f)}/{T.f} g<div className="progress"><div style={{ width: `${Math.min(100, tot.f / T.f * 100)}%`, background: 'var(--tx)' }} /></div></div>
      </div>
    </a>
  );
}

/** Spremljeni obroci: jedan tap = „pojeo sam" (upiše obrok sa sadašnjim vremenom). */
function FavCard({ onAte }: { onAte: (f: FavMeal) => void }) {
  const favs = useFavs();
  const [editing, setEditing] = useState(false);
  return (
    <div className="card">
      <div className="row between"><h2 style={{ margin: 0 }}>💾 Spremljeni obroci</h2>{favs.length > 0 && <button className="btn ghost sm" onClick={() => setEditing(!editing)}>{editing ? 'Gotovo' : '✏️'}</button>}</div>
      {!favs.length && <div className="tiny" style={{ marginTop: 4 }}>Napravi obrok (npr. iz Geminija), pa u njemu tapni <b>💾 Spremi u Spremljene obroke</b>. Poslije ga ovdje upišeš jednim tapom.</div>}
      {favs.map((f) => {
        const t = sumItems(f.items);
        return (
          <div key={f.id} className="row between" style={{ gap: 8, marginTop: 6 }}>
            <div className="grow small"><b>{f.name}</b><div className="tiny">{f.items.map((x) => `${x.n} ${x.g} g`).join(', ')}</div><div className="tiny">P {r1(t.p)} g · V {r1(t.f)} g · {Math.round(t.k)} kcal</div></div>
            {editing
              ? <button className="btn danger sm" onClick={async () => { if (confirm(`Obrisati „${f.name}"?`)) await saveFavs((await getFavs()).filter((x) => x.id !== f.id)); }}>🗑</button>
              : <button className="btn pri sm" data-testid="fav-ate" onClick={() => onAte(f)}>✓ Pojeo sam</button>}
          </div>
        );
      })}
    </div>
  );
}

/** Brzi unos od oka: vrsta + porcija (½ / 1 / 2 dlana, šake, šalice). Vrijednosti iz prosječne namirnice u bazi. */
const QUICK: { id: string; e: string; n: string; food: string; g: number; u: string }[] = [
  { id: 'meso', e: '🍗', n: 'Meso / riba', food: 'piletina', g: 120, u: 'dlan' },
  { id: 'jaja', e: '🥚', n: 'Jaja', food: 'jaje', g: 110, u: '2 jaja' },
  { id: 'mlijecno', e: '🥛', n: 'Skyr / jogurt / sir', food: 'skyr', g: 200, u: 'šalica' },
  { id: 'mahunarke', e: '🫘', n: 'Grah / leća / slanutak', food: 'grah', g: 150, u: 'šaka+' },
  { id: 'zitarice', e: '🍞', n: 'Kruh / riža / krumpir', food: 'kruh_int', g: 60, u: 'šaka' },
  { id: 'povrce', e: '🥗', n: 'Povrće / salata', food: 'paprika', g: 150, u: 'dvije šake' },
  { id: 'voce', e: '🍎', n: 'Voće', food: 'jabuka', g: 150, u: 'šaka' },
  { id: 'orasasto', e: '🌰', n: 'Orašasto', food: 'bademi', g: 25, u: 'mala šaka' },
];
const PORT = [0, 0.5, 1, 2];
function QuickSheet({ onClose, onSave }: { onClose: () => void; onSave: (items: MealItem[]) => void }) {
  const [sel, setSel] = useState<Record<string, number>>({});
  const items: MealItem[] = QUICK.filter((q) => sel[q.id]).map((q) => {
    const x = sel[q.id]; const it = itemFrom(FOOD[q.food], Math.round(q.g * x));
    return { n: `${q.n} (od oka, ${x === 0.5 ? '½' : x} × ${q.u})`, g: it.g, p: it.p, f: it.f, k: it.k };
  });
  const t = sumItems(items);
  return (
    <Sheet open onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>⚡ Brzo od oka</h2><button className="btn ghost sm" onClick={onClose}>✕</button></div>
      <p className="tiny" style={{ margin: '4px 0 6px' }}>Odaberi koliko si pojeo. Dlan = veličina i debljina dlana, šaka = puna šaka. Poslije možeš urediti ili zamijeniti Geminijem.</p>
      {QUICK.map((q) => (
        <div key={q.id} className="qk-row" data-testid={`qk-${q.id}`}>
          <div className="em">{q.e}</div>
          <div className="grow"><div className="small">{q.n}</div><div className="tiny">1 = {q.u}</div></div>
          <Chips value={sel[q.id] || null} onChange={(v) => setSel({ ...sel, [q.id]: v })} opts={PORT.map((v) => ({ v, l: v === 0 ? '–' : v === 0.5 ? '½' : String(v) }))} />
        </div>
      ))}
      <div className="card small" data-testid="qk-total" style={{ marginTop: 8 }}><b>Ukupno:</b> P {r1(t.p)} g · V {r1(t.f)} g · {Math.round(t.k)} kcal</div>
      <button className="btn pri big" style={{ width: '100%' }} data-testid="qk-save" disabled={!items.length} onClick={() => onSave(items)}>✓ Spremi obrok</button>
    </Sheet>
  );
}

const pctM = (m: number) => `${Math.min(100, Math.max(0, m / 1440 * 100))}%`;
/** Traka dana 00–24: zeleno = prozor za jelo, sivo = post, crta iznad = smjena. Ručni pomak ±1 h po danu. */
function FastStrip({ s, ev, adj, now }: { s: Settings; ev: Record<string, CalEvent[]>; adj: EatAdj; now: Date }) {
  const [day, setDay] = useState<0 | 1>(0);
  const t0 = today(); const date = addDays(t0, day);
  const w = eatWindow(date, ev, s, adj);
  const pw = eatWindow(addDays(date, -1), ev, s, adj);
  const work = (ev[date] ?? []).filter((e) => e.type === 'posao');
  const nowM = now.getHours() * 60 + now.getMinutes();
  const seg = (a: number, b: number, cls: string, k: string) => <div key={k} className={cls} style={{ left: pctM(a), width: `calc(${pctM(b)} - ${pctM(a)})` }} />;
  const setAdj = async (v: number) => {
    const cur = await getKv<EatAdj>('eatAdj', {});
    const next = { ...cur }; if (v) next[date] = Math.max(-240, Math.min(240, v)); else delete next[date];
    await setKv('eatAdj', next);
  };
  return (
    <div style={{ marginTop: 8 }} data-testid="fstrip">
      <div className="row between">
        <Chips value={day} onChange={setDay} opts={[{ v: 0 as const, l: 'Danas' }, { v: 1 as const, l: 'Sutra' }]} />
        <div className="row" style={{ gap: 4 }}>
          <button className="btn sm" data-testid="adj-minus" onClick={() => setAdj(w.adj - 60)}>−1 h</button>
          <button className="btn sm" data-testid="adj-plus" onClick={() => setAdj(w.adj + 60)}>+1 h</button>
          {w.adj !== 0 && <button className="btn ghost sm" onClick={() => setAdj(0)}>↺</button>}
        </div>
      </div>
      <div className="fstrip">
        <div className="fstrip-bg" />
        {work.map((e, i) => { const a = toMin(e.start), b = toMin(e.end); return seg(a, b <= a ? 1440 : b, 'fstrip-work', `w${i}`); })}
        {pw.end > 1440 && seg(0, pw.end - 1440, 'fstrip-eat', 'p')}
        {seg(w.start, Math.min(1440, w.end), `fstrip-eat ${w.short ? 'short' : ''}`, 'e')}
        {day === 0 && <div className="fstrip-now" style={{ left: pctM(nowM) }} />}
      </div>
      <div className="fstrip-ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
      <div className="small" style={{ marginTop: 6 }} data-testid="eat-win">{day ? 'Sutra' : 'Danas'} jedeš <b>{fromMin(w.start)}–{fromMin(w.end % 1440)}</b>{work.length ? <span className="tiny"> · smjena {work.map((e) => `${e.start}–${e.end}`).join(', ')}</span> : null}</div>
      <div className="tiny">{w.why} · post {s.fastH} h · tijekom posta: voda, crna kava, čaj</div>
      {w.short && <div className="card warn tiny" style={{ marginTop: 6, padding: 8 }} data-testid="short-fast">⚠️ <b>Skraćeni post zbog smjene: {hShort(w.fastBefore)}</b> (između zadnjeg obroka u {fromMin((pw.end) % 1440)} i prvog u {fromMin(w.start)}). Ne treba ga produljivati — to je normalno na prijelazu s popodnevne na jutarnju. Ako možeš, večer prije pojedi zadnji obrok ranije (−1 h).</div>}
    </div>
  );
}

/** Raspored vlakana i vode za danas + brojač vode + izvoz podsjetnika u iPhone kalendar. */
function ScheduleCard({ s, win, T, fiber, glasses, now }: { s: Settings; win: ReturnType<typeof eatWindow>; T: ReturnType<typeof targets>; fiber: number; glasses: number; now: Date }) {
  const sch = nutriSchedule(win, s, T);
  const nm = now.getHours() * 60 + now.getMinutes();
  const G = waterTarget(s);
  const fb = nextPoint(sch.fiber, nm, fiber); const wt = nextPoint(sch.water, nm, glasses);
  const d = today();
  return (
    <div className="card" data-testid="sched">
      <div className="row between"><b>🌾 Vlakna i 💧 voda</b><span className="tiny">prema prozoru {fromMin(win.start)}–{fromMin(win.end % 1440)}</span></div>
      <div className="small" style={{ marginTop: 6 }}>
        🌾 {sch.fiber.map((p, i) => <span key={i} className={p.at <= nm && fiber + 0.01 < p.cum ? 'warn-t' : ''}>{i ? ' · ' : ''}{p.cum} g do {fromMin(p.at % 1440)}{p.at <= nm ? (fiber + 0.01 >= p.cum ? ' ✓' : ' !') : ''}</span>)}
      </div>
      {fb.behind && <div className="tiny warn-t">Kasniš s vlaknima ({Math.round(fiber)}/{fb.expected} g): grah, leća, maline, chia, raženi kruh.</div>}
      <div className="row between" style={{ marginTop: 8 }}>
        <div className="small">💧 <b>{glasses}</b>/{G} čaša (250 ml){wt.next ? <span className={`tiny ${wt.behind ? 'warn-t' : ''}`}> · cilj {wt.next.cum} do {fromMin(wt.next.at % 1440)}</span> : null}</div>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn sm" data-testid="water-minus" onClick={() => addWater(d, -1)}>−</button>
          <button className="btn sm pri" data-testid="water-plus" onClick={() => addWater(d, 1)}>＋ 💧</button>
        </div>
      </div>
      <div className="tiny" style={{ marginTop: 4 }}>Voda: otprilike čaša svaka 2 h od buđenja; i za vrijeme posta.</div>
      <button className="btn" style={{ width: '100%', marginTop: 8 }} data-testid="nutri-ics" onClick={() => exportNutriIcs()}>📅 Podsjetnici · 7 dana</button>
      <div className="tiny" style={{ marginTop: 4 }}>Svi imaju oznaku <b>[Forma]</b>. Kad se promijeni smjena, obriši stare u kalendaru i izvezi ponovno.</div>
    </div>
  );
}

/** Sve spremljene obroke na jednom mjestu: tap na naziv = otvori (promijeni grame pa spremi), ✓ = pojeo sad. */
function FavsSheet({ open, onClose, onAte, onOpen }: { open: boolean; onClose: () => void; onAte: (f: FavMeal) => void; onOpen: (f: FavMeal) => void }) {
  const favs = useFavs();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(false);
  const list = favs.filter((f) => !q || f.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="row between"><h2 style={{ margin: 0 }}>💾 Spremljeni obroci ({favs.length})</h2>{favs.length > 0 && <button className="btn ghost sm" onClick={() => setEditing(!editing)}>{editing ? 'Gotovo' : '✏️'}</button>}</div>
      {favs.length > 5 && <input className="input" style={{ width: '100%', marginTop: 8 }} placeholder="Traži…" value={q} onChange={(e) => setQ(e.target.value)} />}
      {!favs.length && <p className="small" style={{ marginTop: 8 }}>Još nemaš spremljenih obroka. Otvori obrok i tapni <b>💾 Spremi u Spremljene obroke</b>.</p>}
      <div className="list" style={{ marginTop: 6 }}>
        {list.map((f) => {
          const t = sumItems(f.items);
          return (
            <div key={f.id} className="row between" data-testid="fav-row" style={{ gap: 8, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <button className="grow" style={{ textAlign: 'left', background: 'none', border: 0, color: 'var(--tx)', padding: 0, font: 'inherit', minWidth: 0 }} onClick={() => onOpen(f)}>
                <b>{f.name}</b> <span className="tiny">›</span>
                <div className="tiny">{f.items.map((x) => `${x.n} ${x.g} g`).join(', ')}</div>
                <div className="tiny">P {r1(t.p)} g · V {r1(t.f)} g · {Math.round(t.k)} kcal</div>
              </button>
              {editing
                ? <button className="btn danger sm" onClick={async () => { if (confirm(`Obrisati „${f.name}"?`)) await saveFavs((await getFavs()).filter((x) => x.id !== f.id)); }}>🗑</button>
                : <button className="btn pri sm" onClick={() => onAte(f)}>✓ Pojeo</button>}
            </div>
          );
        })}
      </div>
      <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={onClose}>Zatvori</button>
    </Sheet>
  );
}
