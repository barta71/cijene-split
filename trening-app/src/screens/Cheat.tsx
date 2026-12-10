import { useState } from 'react';
import { Guide } from '../components/Guide';
import { Figure } from '../anim/figure';
import { EX, type Exercise } from '../data/exercises';
import { ADDON_BASES, HIP_MOB, quickFor, rotationFor, splitAddon, STRETCH_FOR, TEMPLATES, TPL, upperFor, type Item } from '../data/sessions';
import { Top, go, toast } from '../components/ui';
import { db, useLive, useSettings, type ExState } from '../db';
import { LEVELS, badge, hasLadder, levelText, levelUp, setLevel, shiftVariant } from '../lib/ladder';
import { adapt, estimateMin } from '../engine/build';
import { AddOns, withAddons } from '../components/AddOns';

function Frames({ e }: { e: Exercise }) {
  return (
    <div className="frames">
      {e.anim.frames.map((_, i) => (
        <div key={i} className="f"><span>{i + 1}</span><Figure spec={e.anim} frame={i} className="fig sm" ghost={false} /></div>
      ))}
    </div>
  );
}

export function Cheat({ kind, id }: { kind: 'ex' | 't'; id?: string }) {
  if (kind === 'ex') {
    const e = EX[id ?? ''];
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
  const pid = id && TPL[id] ? id : (localStorage.getItem('cheatTpl') ?? 'FB_A');
  return <PlanCheat key={pid} id={pid} />;
}

/** Prozori po fazi: Hibrid AB, Krugovi (vlastita težina), S opremom — svaki s istim uređivanjem. */
const GROUPS = (['hibrid', 'bw', 'oprema'] as const).map((ph) => ({
  ph, label: ph === 'hibrid' ? 'Hibrid AB' : ph === 'bw' ? 'Krugovi' : 'S opremom',
  keys: [...new Set([...rotationFor(ph), upperFor(ph), quickFor(ph)])],
}));
const MAIN3 = GROUPS.flatMap((g) => g.keys);
const tabName = (k: string) => { const n = TPL[k].short.split(' • ')[0].replace(/^(Trening|Krug|Snaga) /, ''); return n[0].toUpperCase() + n.slice(1); };

const dose = (it: Item, e: Exercise) => e.mode === 'pails' ? 'Pasivno 90 s → (PAILs 10 s · RAILs 10 s · opusti 15 s) × 2' :
  `${it.sets ?? 1} × ${it.sec ? it.sec + ' s' : it.reps ? (it.reps[0] === it.reps[1] ? it.reps[0] : it.reps[0] + '–' + it.reps[1]) : ''}${e.perSide ? ' / strana' : ''}`;

function PlanCheat({ id }: { id: string }) {
  const s = useSettings();
  const st = useLive(() => db.exstate.toArray(), [], [] as ExState[]);
  const stm = Object.fromEntries(st.map((x) => [x.exId, x]));
  const [runKey, setRunKey] = useState(() => withAddons(id));
  const t = TPL[id];
  if (!t) return null;
  localStorage.setItem('cheatTpl', id);
  const warm = t.items.filter((x) => x.role === 'warm');
  const hasSecs = ADDON_BASES.includes(id);
  const secs = splitAddon(runKey);
  const work = t.items.filter((x) => x.role !== 'warm').map((x) => (x.g ? { ...x, sets: t.items.find((y) => y.g === x.g && y.rounds)?.rounds ?? 1 } : x));
  const warmMin = Math.max(1, Math.round(warm.reduce((a, it) => a + (it.sec ?? (it.reps?.[1] ?? 6) * (EX[it.ex]?.perSide ? 12 : 6)), 0) / 60));
  const min = estimateMin(adapt(TPL[runKey] ?? t, { variant: 'full', energy: 3 }), s);
  const others = TEMPLATES.filter((x) => !MAIN3.includes(x.key));
  return (
    <div>
      <div className="noprint">
        <Top title="Šalabahter" back={false} right={<button className="btn sm" aria-label="Ispiši" onClick={() => print()}>🖨️</button>} />
        <div className="seg" role="tablist" style={{ marginBottom: 8 }} data-testid="cheat-groups">
          {GROUPS.map((g) => <a key={g.ph} role="tab" className={g.keys.includes(id) || (g.ph === 'hibrid' && !MAIN3.includes(id)) ? 'on' : ''} href={`#/salabahter/t/${g.keys[0]}`}>{g.label}</a>)}
        </div>
        <div className="seg" role="tablist" style={{ overflowX: 'auto', maxWidth: '100%' }} data-testid="cheat-tabs">
          {(GROUPS.find((g) => g.keys.includes(id)) ?? GROUPS[0]).keys.map((k) => <a key={k} role="tab" className={k === id ? 'on' : ''} href={`#/salabahter/t/${k}`} style={{ whiteSpace: 'nowrap' }}>{tabName(k)}</a>)}
        </div>
      </div>

      <div className="plan">
        <div className="plan-head">
          <h1>{t.title}</h1>
          <p className="muted small">{t.desc}</p>
          <Guide tplKey={id} />
          <div className="row wrap" style={{ gap: 6 }}><span className="badge acc">~{min} min</span>{MAIN3.includes(id) && <span className="badge">RIR 0–1 · do tehničkog otkaza</span>}</div>
        </div>

        {warm.length > 0 && (
          <details className="acc-block" data-testid="cs-z">
            <summary><span>{hasSecs ? `${secs.z ? '✓' : '○'} 1. ` : ''}Zagrijavanje ({warmMin <= 4 ? 4 : warmMin} min)</span><span className="tiny">{warm.length} vježbe</span></summary>
            <div className="warm-list">
              {warm.map((it, i) => { const e = EX[it.ex]; return (
                <a key={i} className="warm-row" href={`#/vjezba/${it.ex}`}>
                  <Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig xs" ghost={false} />
                  <div className="grow"><div className="small" style={{ fontWeight: 600 }}>{e.name}</div><div className="tiny">{dose(it, e)}</div></div>
                </a>
              ); })}
              <div className="tiny" style={{ padding: '4px 2px' }}>Disanje i CARs pripremaju vrat (C5–C6) i kukove za rad. Ne preskači.</div>
            </div>
          </details>
        )}

        {hasSecs && <SecList id="cs-k" title={`${secs.k ? '✓' : '○'} 2. Mobilnost kukova`} items={HIP_MOB} note="Iza zagrijavanja, prije glavnog dijela — svi smjerovi kuka." />}
        {hasSecs && <div className="eyebrow" style={{ margin: '14px 2px 6px' }} data-testid="cs-g">{secs.g ? '✓' : '○'} 3. Glavni trening</div>}
        {work.map((it, i) => <WorkCard key={it.ex + i} it={it} n={i + 1} st={stm[it.ex]} />)}
        {hasSecs && <SecList id="cs-s" title={`${secs.s ? '✓' : '○'} 4. Istezanje`} items={STRETCH_FOR[id].items} note={`Ciljano za ovaj trening: ${STRETCH_FOR[id].what}.`} />}

        {MAIN3.includes(id) && <Ladder />}
        {GROUPS[0].keys.includes(id) && <Why />}

        <div className="noprint" style={{ marginTop: 16 }}>
          <AddOns tplKey={runKey} onChange={setRunKey} />
          <button className="btn pri big" style={{ marginTop: 12 }} data-testid="cheat-kreni" onClick={() => go(`/start/${runKey}`)}>▶ Kreni · ~{min} min</button>
          <div className="row wrap" style={{ gap: 8, marginTop: 14, justifyContent: 'center' }}>
            <a className="chip" href="#/otkaz">Otkaz i progresija</a>
            <a className="chip" href="#/vjezbe">Sve vježbe</a>
            <a className="chip" href="#/snimke">Snimke</a>
            <a className="chip" href="#/ciljevi">Ciljevi</a>
          </div>
          <details className="acc-block" style={{ marginTop: 14 }}>
            <summary><span>Ostali treninzi</span><span className="tiny">{others.length}</span></summary>
            <div className="chips" style={{ padding: '4px 0 8px' }}>
              {others.map((x) => <a key={x.key} className={`chip ${x.key === id ? 'on' : ''}`} href={`#/salabahter/t/${x.key}`}>{x.emoji} {x.short}</a>)}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

function WorkCard({ it, n, st }: { it: Item; n: number; st?: ExState }) {
  const s = useSettings();
  const e = EX[it.ex];
  const [open, setOpen] = useState(false);
  if (!e) return null;
  const ladder = hasLadder(it.ex);
  const lvl = st?.lvl ?? 1;
  const vi = Math.min(st?.variant ?? it.v ?? 0, (e.variants?.length ?? 1) - 1);
  const vname = e.variants?.[vi];
  const kg = st?.kg ?? it.kg;
  const canDown = vi > 0, canUp = !!e.variants && vi < e.variants.length - 1;
  return (
    <div className="wcard" data-testid={`w-${it.ex}`}>
      <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <a href={`#/vjezba/${it.ex}`} className="wfig"><Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig sm" ghost={false} /></a>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="wname">{n}. {e.name}</div>
          <div className="small muted">{dose(it, e)}{kg && (e.load === 'db' || e.load === 'kb') ? ` · ${kg} kg` : ''}</div>
          {vname && <div className="tiny" style={{ marginTop: 2 }}>{vname}</div>}
          {ladder && <div className="badge acc" style={{ marginTop: 6 }} data-testid="badge">{badge(it.ex, lvl, it)}</div>}
        </div>
      </div>

      {ladder && (
        <>
          <div className="steps4" role="group" aria-label="Stupanj progresije">
            {LEVELS.map((L) => (
              <button key={L.n} className={L.n === lvl ? 'on' : L.n < lvl ? 'done' : ''} onClick={() => setLevel(it.ex, it, L.n)}>
                <b>{L.n}</b><span>{L.name}</span>
              </button>
            ))}
          </div>
          <div className="lvl-text small">{levelText(it.ex, lvl, it, s, kg, canUp ? e.variants![vi + 1] : undefined)}</div>
        </>
      )}

      <div className="row noprint" style={{ gap: 8, marginTop: 10 }}>
        {e.variants && <button className="btn sm" disabled={!canDown} onClick={() => shiftVariant(it.ex, it, -1)} aria-label="Lakša varijanta">− Lakša</button>}
        {e.variants && <button className="btn sm" disabled={!canUp} onClick={() => shiftVariant(it.ex, it, 1)} aria-label="Teža varijanta">Teža +</button>}
        <span className="grow" />
        {ladder && <button className="btn sm sec" data-testid="lvl-up" onClick={async () => toast(await levelUp(it.ex, it, s))}>✓ Svladano</button>}
      </div>

      <button className="more" onClick={() => setOpen(!open)}>{open ? 'Manje' : 'Tehnika i vrat'}</button>
      {open && (
        <div className="small" style={{ marginTop: 6 }}>
          <div>{e.cues.slice(0, 3).join(' · ')}</div>
          {e.neck && <div className="note neck" style={{ marginTop: 6 }}>🛟 {e.neck}</div>}
        </div>
      )}
    </div>
  );
}

function Ladder() {
  return (
    <details className="acc-block">
      <summary><span>Ljestve opterećenja · kako napredovati</span></summary>
      <ol className="ladder-list small">
        <li><b>Volumen</b> — dodaj ponavljanja do gornje granice (npr. 8 → 15).</li>
        <li><b>Tempo</b> — spuštanje 3–4 s.</li>
        <li><b>Pauza</b> — 2 s mrtve pauze u najtežoj točki (dno čučnja, prsa uz pod).</li>
        <li><b>Poluga / kilaža</b> — +1 kg (do 15 kg) ili teža varijanta (Bugarski čučanj, sklek sa stopalima na klupi). Zatim opet od stupnja 1.</li>
      </ol>
      <p className="tiny" style={{ margin: '6px 0 4px' }}>Tapni „✓ Svladano“ kad gornju granicu napraviš čisto, s RIR 0–1. Tempo u badgeu: spuštanje–pauza–dizanje (s).</p>
    </details>
  );
}

function Why() {
  return (
    <details className="acc-block">
      <summary><span>Zašto A / B + Gornji AB, a ne Upper/Lower?</span></summary>
      <div className="small" style={{ display: 'grid', gap: 8, paddingBottom: 8 }}>
        <p style={{ margin: 0 }}>Branjenje do 3× tjedno i smjene od 9–10 sati na nogama već jako troše kukove, prepone i tetive. Poseban „Lower“ dan dodao bi previše lokalnog umora.</p>
        <p style={{ margin: 0 }}><b>Rješenje:</b> svaki trening ima malo nogu i malo gornjeg dijela, 1–2 radne serije do otkaza. Tijelo dobiva podražaj često, a oporavak stigne između utakmica.</p>
        <p style={{ margin: 0 }}><b>Tjedan:</b> slobodni dani idu po redu A → B → Gornji AB. Na radni dan app predlaže <b>Brzi AB • 25 min</b>. Kad su noge „beton“ od smjene ili nogometa, odradi <b>Gornji AB</b> (gornji dio + core).</p>
        <p className="tiny" style={{ margin: 0 }}>C5–C6: nema potisaka iznad glave, ništa na ramenima ni vratu, nema aksijalne kompresije.</p>
      </div>
    </details>
  );
}

/** Sklopivi popis vježbi jednog dijela treninga (mobilnost kukova, istezanje). */
function SecList({ id, title, items, note }: { id: string; title: string; items: Item[]; note: string }) {
  const s = useSettings();
  return (
    <details className="acc-block" data-testid={id}>
      <summary><span>{title} (~{estimateMin(items, s)} min)</span><span className="tiny">{items.length} vježbi</span></summary>
      <div className="warm-list">
        {items.map((it, i) => { const e = EX[it.ex]; if (!e) return null; return (
          <a key={i} className="warm-row" href={`#/vjezba/${it.ex}`}>
            <Figure spec={e.anim} frame={e.anim.frames.length > 1 ? 1 : 0} className="fig xs" ghost={false} />
            <div className="grow"><div className="small" style={{ fontWeight: 600 }}>{e.name}</div><div className="tiny">{dose(it, e)}</div></div>
          </a>
        ); })}
        <div className="tiny" style={{ padding: '4px 2px' }}>{note} Uključi ili isključi dolje u „Dijelovi treninga“.</div>
      </div>
    </details>
  );
}
