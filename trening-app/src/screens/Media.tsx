import { useEffect, useMemo, useRef, useState } from 'react';
import { EX, EXERCISES, JOINTS } from '../data/exercises';
import { db, useLive, type Media, type Shape } from '../db';
import { fmtDate, today } from '../lib/util';
import { shareOrDownload } from '../lib/backup';
import { Chips, Sheet, Top, go, toast } from '../components/ui';

const TAGS: { v: Media['tag']; l: string }[] = [{ v: 'forma', l: '🎯 Forma' }, { v: 'postura', l: '🧍 Postura' }, { v: 'napredak', l: '📈 Napredak' }, { v: 'ostalo', l: '📎 Ostalo' }];

function useObjectUrl(blob?: Blob) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
function toBlob(c: HTMLCanvasElement, type = 'image/jpeg', q = 0.88) {
  return new Promise<Blob>((res) => c.toBlob((b) => res(b!), type, q));
}
async function imageToStored(src: Blob | HTMLCanvasElement) {
  let w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  if (src instanceof Blob) {
    const url = URL.createObjectURL(src); const img = await loadImg(url); URL.revokeObjectURL(url);
    w = img.naturalWidth; h = img.naturalHeight; draw = (ctx, W, H) => ctx.drawImage(img, 0, 0, W, H);
  } else { w = src.width; h = src.height; draw = (ctx, W, H) => ctx.drawImage(src, 0, 0, W, H); }
  const k = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  draw(c.getContext('2d')!, c.width, c.height);
  const blob = await toBlob(c);
  const t = document.createElement('canvas'); const kt = 360 / Math.max(c.width, c.height);
  t.width = Math.round(c.width * kt); t.height = Math.round(c.height * kt); t.getContext('2d')!.drawImage(c, 0, 0, t.width, t.height);
  return { blob, thumb: t.toDataURL('image/jpeg', 0.7), w: c.width, h: c.height };
}
function videoThumb(blob: Blob): Promise<{ thumb: string; w: number; h: number }> {
  return new Promise((res) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    const url = URL.createObjectURL(blob); v.src = url;
    const done = (thumb: string) => { URL.revokeObjectURL(url); res({ thumb, w: v.videoWidth, h: v.videoHeight }); };
    const fallback = setTimeout(() => done(''), 6000);
    v.onloadeddata = () => { v.currentTime = Math.min(0.2, (v.duration || 1) / 2); };
    v.onseeked = () => {
      clearTimeout(fallback);
      const c = document.createElement('canvas'); const k = 360 / Math.max(v.videoWidth, v.videoHeight || 1);
      c.width = Math.round(v.videoWidth * k) || 270; c.height = Math.round(v.videoHeight * k) || 360;
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
      done(c.toDataURL('image/jpeg', 0.7));
    };
  });
}

export function MediaScreen({ preEx }: { preEx?: string }) {
  const [tag, setTag] = useState<Media['tag'] | 'sve'>('sve');
  const [joint, setJoint] = useState('sve');
  const [exF, setExF] = useState(preEx ?? '');
  const [pending, setPending] = useState<File | null>(null);
  const [cmp, setCmp] = useState<number[] | null>(null);
  const all = useLive(() => db.media.orderBy('created').reverse().toArray(), [], [] as Media[]);
  const list = all.filter((m) => (tag === 'sve' || m.tag === tag) && (joint === 'sve' || m.joints.includes(joint)) && (!exF || m.exId === exF));
  const vidRef = useRef<HTMLInputElement>(null); const imgRef = useRef<HTMLInputElement>(null);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) setPending(f); e.target.value = ''; };
  const toggleCmp = (id: number) => setCmp((c) => (c!.includes(id) ? c!.filter((x) => x !== id) : [...c!, id].slice(-2)));

  return (
    <div>
      <Top title="Snimke" back="/salabahter" right={<button className={`btn sm ${cmp ? 'pri' : ''}`} onClick={() => setCmp(cmp ? null : [])}>⇆ Usporedi</button>} />
      <div className="grid2">
        <button className="btn pri" onClick={() => vidRef.current?.click()}>📹 Snimi video</button>
        <button className="btn" onClick={() => imgRef.current?.click()}>🖼️ Slika / foto</button>
      </div>
      <input ref={vidRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={onPick} />
      <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
      <p className="tiny" style={{ margin: '8px 0' }}>Snimi seriju sa strane (mobitel na podu/klupi, cijelo tijelo u kadru, max ~15 s). Zatim uspori, uhvati kadar i izmjeri kut.</p>

      {cmp && <div className="card hero small row"><div className="grow">Odaberi 2 slike za usporedbu ({cmp.length}/2)</div>
        <button className="btn pri sm" disabled={cmp.length !== 2} onClick={() => go(`/usporedi/${cmp[0]}/${cmp[1]}`)}>Usporedi</button></div>}

      <Chips<Media['tag'] | 'sve'> scroll value={tag} onChange={setTag} opts={[{ v: 'sve', l: 'Sve' }, ...TAGS]} />
      <div style={{ marginTop: 6 }}><Chips<string> scroll value={joint} onChange={setJoint} opts={[{ v: 'sve', l: 'Svi zglobovi' }, ...JOINTS.map((j) => ({ v: j, l: j }))]} /></div>
      <select className="input" style={{ margin: '8px 0' }} value={exF} onChange={(e) => setExF(e.target.value)}>
        <option value="">Sve vježbe</option>
        {EXERCISES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>

      <div className="media-grid">
        {list.map((m) => (
          <a key={m.id} className={`m ${cmp?.includes(m.id!) ? 'sel' : ''}`} href={`#/snimka/${m.id}`} onClick={(e) => { if (cmp) { e.preventDefault(); if (m.kind === 'image') toggleCmp(m.id!); else toast('Za usporedbu odaberi slike (iz videa uhvati kadar)'); } }}>
            {m.thumb ? <img src={m.thumb} alt="" /> : <div style={{ padding: 20 }}>🎞️</div>}
            {m.kind === 'video' && <span className="vid">▶️</span>}
            <div className="lbl">{fmtDate(m.date)} · {m.exId ? EX[m.exId]?.name : m.tag}</div>
          </a>
        ))}
      </div>
      {!list.length && <p className="muted small" style={{ textAlign: 'center', marginTop: 20 }}>Još nema snimki. Animacije svih vježbi su u kartici <a href="#/vjezbe">Vježbe</a> — ovdje spremaš svoje snimke forme za usporedbu.</p>}

      <Sheet open={!!pending} onClose={() => setPending(null)}>
        {pending && <TagForm file={pending} preEx={exF || preEx} onDone={(id) => { setPending(null); if (id) go(`/snimka/${id}`); }} />}
      </Sheet>
    </div>
  );
}

function TagForm({ file, preEx, onDone }: { file: File; preEx?: string; onDone: (id?: number) => void }) {
  const [exId, setExId] = useState(preEx ?? '');
  const [tag, setTag] = useState<Media['tag']>('forma');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const isVid = file.type.startsWith('video');
  const save = async () => {
    setBusy(true);
    try {
      const base = { created: Date.now(), date: today(), exId: exId || undefined, joints: exId ? EX[exId].joints : [], tag, note: note || undefined };
      let id: number;
      if (isVid) {
        if (file.size > 120e6) { toast('Video je prevelik (>120 MB) — snimi kraće'); setBusy(false); return; }
        const t = await videoThumb(file);
        id = await db.media.add({ ...base, kind: 'video', mime: file.type || 'video/mp4', blob: file, thumb: t.thumb, w: t.w, h: t.h });
      } else {
        const s = await imageToStored(file);
        id = await db.media.add({ ...base, kind: 'image', mime: 'image/jpeg', blob: s.blob, thumb: s.thumb, w: s.w, h: s.h });
      }
      toast('Spremljeno ✅'); onDone(id);
    } catch (e) { toast('Greška: ' + e); setBusy(false); }
  };
  return (
    <div className="col">
      <h2 style={{ marginTop: 0 }}>{isVid ? '📹 Novi video' : '🖼️ Nova slika'}</h2>
      <label className="small muted">Vježba</label>
      <select className="input" value={exId} onChange={(e) => setExId(e.target.value)}>
        <option value="">— bez vježbe —</option>
        {EXERCISES.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
      <label className="small muted">Vrsta</label>
      <Chips<Media['tag']> value={tag} onChange={setTag} opts={TAGS} />
      <input className="input" placeholder="Bilješka (opcionalno)" value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn pri big" disabled={busy} onClick={save}>{busy ? 'Spremam…' : '💾 Spremi'}</button>
    </div>
  );
}

export function MediaView({ id }: { id: number }) {
  const m = useLive(() => db.media.get(id), [id], undefined as Media | undefined);
  if (!m) return <div><Top title="Snimka" back="/snimke" /><p className="muted">Učitavam…</p></div>;
  return (
    <div>
      <Top title={m.exId ? EX[m.exId]?.name ?? 'Snimka' : 'Snimka'} back="/snimke" right={
        <button className="btn danger sm" onClick={async () => { if (confirm('Obrisati?')) { await db.media.delete(id); go('/snimke'); } }}>🗑</button>} />
      <div className="tiny" style={{ marginBottom: 6 }}>{fmtDate(m.date)} · {TAGS.find((t) => t.v === m.tag)?.l}{m.note ? ` · ${m.note}` : ''}</div>
      {m.kind === 'video' ? <VideoView m={m} /> : <Annotator m={m} />}
      {m.exId && <p className="small" style={{ marginTop: 10 }}>📚 Usporedi s ispravnom izvedbom: <a href={`#/vjezba/${m.exId}`}>{EX[m.exId]?.name}</a></p>}
    </div>
  );
}

function VideoView({ m }: { m: Media }) {
  const url = useObjectUrl(m.blob);
  const v = useRef<HTMLVideoElement>(null);
  const [rate, setRate] = useState(0.5);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (v.current) v.current.playbackRate = rate; }, [rate, url]);
  const step = (d: number) => { const el = v.current!; el.pause(); setPlaying(false); el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + d)); };
  const grab = async () => {
    const el = v.current!; el.pause(); setPlaying(false);
    const c = document.createElement('canvas'); c.width = el.videoWidth; c.height = el.videoHeight;
    c.getContext('2d')!.drawImage(el, 0, 0);
    const s = await imageToStored(c);
    const nid = await db.media.add({ created: Date.now(), date: today(), kind: 'image', mime: 'image/jpeg', blob: s.blob, thumb: s.thumb, w: s.w, h: s.h, exId: m.exId, joints: m.joints, tag: m.tag, parentId: m.id, note: `kadar ${el.currentTime.toFixed(2)} s` });
    toast('Kadar spremljen — sad crtaj/mjeri kut'); go(`/snimka/${nid}`);
  };
  return (
    <div className="col">
      <video ref={v} src={url} playsInline muted loop style={{ width: '100%', borderRadius: 12, background: '#000', maxHeight: '60vh' }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => { setDur(e.currentTarget.duration); e.currentTarget.playbackRate = rate; }}
        onClick={() => { const el = v.current!; if (el.paused) { el.play(); setPlaying(true); } else { el.pause(); setPlaying(false); } }} />
      <input type="range" min={0} max={dur || 1} step={0.01} value={t} onChange={(e) => { v.current!.currentTime = +e.target.value; }} />
      <div className="row between tiny"><span>{t.toFixed(2)} s</span><span>{dur.toFixed(1)} s</span></div>
      <div className="grid3">
        <button className="btn" onClick={() => step(-1 / 30)}>◀︎ kadar</button>
        <button className="btn pri" onClick={() => { const el = v.current!; if (el.paused) { el.play(); setPlaying(true); } else { el.pause(); setPlaying(false); } }}>{playing ? '⏸' : '▶'}</button>
        <button className="btn" onClick={() => step(1 / 30)}>kadar ▶︎</button>
      </div>
      <Chips<number> value={rate} onChange={setRate} opts={[{ v: 0.1, l: '0.1×' }, { v: 0.25, l: '0.25×' }, { v: 0.5, l: '0.5×' }, { v: 1, l: '1×' }]} />
      <button className="btn big" onClick={grab}>📸 Uhvati ovaj kadar (za crtanje i kutove)</button>
      <button className="btn ghost sm" onClick={() => shareOrDownload(m.blob, `forma-video-${m.date}.${m.mime.includes('quicktime') ? 'mov' : 'mp4'}`)}>⤴︎ Podijeli/spremi video</button>
    </div>
  );
}

const COLORS = ['#2dd4bf', '#f59e0b', '#f87171', '#ffffff'];
type Tool = 'pen' | 'line' | 'arrow' | 'angle' | 'text';
const TOOLS: { v: Tool; l: string }[] = [{ v: 'angle', l: '📐 Kut' }, { v: 'line', l: '╱ Linija' }, { v: 'arrow', l: '➜ Strelica' }, { v: 'pen', l: '✏️ Olovka' }, { v: 'text', l: 'T Tekst' }];

function angleDeg(a: number[], o: number[], b: number[]) {
  const v1 = [a[0] - o[0], a[1] - o[1]], v2 = [b[0] - o[0], b[1] - o[1]];
  const d = Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1));
  return Math.round((d * 180) / Math.PI);
}

function drawShapes(ctx: CanvasRenderingContext2D, shapes: Shape[], W: number, H: number, grid: boolean) {
  const lw = Math.max(3, W / 140);
  if (grid) {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, W / 800);
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo((W * i) / 6, 0); ctx.lineTo((W * i) / 6, H); ctx.stroke(); }
    for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, (H * i) / 8); ctx.lineTo(W, (H * i) / 8); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(45,212,191,.7)'; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of shapes) {
    ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = lw;
    if (s.k === 'pen') { ctx.beginPath(); for (let i = 0; i < s.pts.length; i += 2) (i ? ctx.lineTo : ctx.moveTo).call(ctx, s.pts[i], s.pts[i + 1]); ctx.stroke(); }
    if (s.k === 'line' || s.k === 'arrow') {
      ctx.beginPath(); ctx.moveTo(...s.a); ctx.lineTo(...s.b); ctx.stroke();
      if (s.k === 'arrow') {
        const ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); const L = lw * 5;
        ctx.beginPath(); ctx.moveTo(...s.b); ctx.lineTo(s.b[0] - L * Math.cos(ang - 0.45), s.b[1] - L * Math.sin(ang - 0.45)); ctx.lineTo(s.b[0] - L * Math.cos(ang + 0.45), s.b[1] - L * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
      }
    }
    if (s.k === 'angle') {
      ctx.beginPath(); ctx.moveTo(...s.a); ctx.lineTo(...s.o); ctx.lineTo(...s.b); ctx.stroke();
      for (const p of [s.a, s.o, s.b]) { ctx.beginPath(); ctx.arc(p[0], p[1], lw * 1.4, 0, 7); ctx.fill(); }
      const deg = angleDeg(s.a, s.o, s.b);
      const a1 = Math.atan2(s.a[1] - s.o[1], s.a[0] - s.o[0]), a2 = Math.atan2(s.b[1] - s.o[1], s.b[0] - s.o[0]);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      ctx.beginPath(); ctx.arc(s.o[0], s.o[1], lw * 8, a1, a1 + d, d < 0); ctx.stroke();
      const mid = a1 + d / 2; const fs = Math.max(16, W / 22);
      ctx.font = `800 ${fs}px -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tx = s.o[0] + Math.cos(mid) * lw * 15, ty = s.o[1] + Math.sin(mid) * lw * 15;
      ctx.fillStyle = 'rgba(0,0,0,.65)'; const tw = ctx.measureText(`${deg}°`).width; ctx.fillRect(tx - tw / 2 - 6, ty - fs / 2 - 4, tw + 12, fs + 8);
      ctx.fillStyle = s.c; ctx.fillText(`${deg}°`, tx, ty);
    }
    if (s.k === 'text') {
      const fs = Math.max(16, W / 24); ctx.font = `700 ${fs}px -apple-system, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const tw = ctx.measureText(s.s).width; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(s.p[0] - 6, s.p[1] - 4, tw + 12, fs + 8);
      ctx.fillStyle = s.c; ctx.fillText(s.s, s.p[0], s.p[1]);
    }
  }
}

function Annotator({ m }: { m: Media }) {
  const url = useObjectUrl(m.blob);
  const cv = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [shapes, setShapes] = useState<Shape[]>(m.ann ?? []);
  const [tool, setTool] = useState<Tool>('angle');
  const [color, setColor] = useState(COLORS[0]);
  const [grid, setGrid] = useState(false);
  const [draft, setDraft] = useState<Shape | null>(null);
  const [anglePts, setAnglePts] = useState<[number, number][]>([]);
  const drag = useRef(false);

  useEffect(() => { if (url) loadImg(url).then(setImg); }, [url]);
  useEffect(() => {
    const c = cv.current; if (!c || !img) return;
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
    drawShapes(ctx, draft ? [...shapes, draft] : shapes, c.width, c.height, grid);
    const lw = Math.max(3, c.width / 140);
    ctx.fillStyle = color; for (const p of anglePts) { ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(lw * 2, c.width / 70), 0, 7); ctx.fill(); }
  }, [img, shapes, draft, grid, anglePts, color]);

  const pos = (e: React.PointerEvent): [number, number] => {
    const c = cv.current!; const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
  };
  const down = (e: React.PointerEvent) => {
    const p = pos(e);
    if (tool === 'angle') {
      const pts = [...anglePts, p];
      if (pts.length === 3) { setShapes((s) => [...s, { k: 'angle', c: color, a: pts[0], o: pts[1], b: pts[2] }]); setAnglePts([]); }
      else setAnglePts(pts);
      return;
    }
    if (tool === 'text') { const s = prompt('Tekst:'); if (s) setShapes((x) => [...x, { k: 'text', c: color, p, s }]); return; }
    drag.current = true; (e.target as Element).setPointerCapture(e.pointerId);
    setDraft(tool === 'pen' ? { k: 'pen', c: color, pts: [...p] } : { k: tool, c: color, a: p, b: p });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current || !draft) return; const p = pos(e);
    if (draft.k === 'pen') setDraft({ ...draft, pts: [...draft.pts, ...p] });
    else if (draft.k === 'line' || draft.k === 'arrow') setDraft({ ...draft, b: p });
  };
  const up = () => { if (drag.current && draft) setShapes((s) => [...s, draft]); drag.current = false; setDraft(null); };

  const save = async () => { await db.media.update(m.id!, { ann: shapes }); toast('Oznake spremljene ✅'); };
  const exportImg = async () => {
    const c = cv.current!; const b = await toBlob(c, 'image/jpeg', 0.92);
    await shareOrDownload(b, `forma-${m.date}-oznake.jpg`);
  };
  const hint = tool === 'angle' ? ['Tapni 1. točku (npr. rame)', 'Tapni VRH kuta (npr. kuk)', 'Tapni 3. točku (npr. koljeno)'][anglePts.length] : tool === 'pen' ? 'Crtaj prstom' : tool === 'text' ? 'Tapni gdje ide tekst' : 'Povuci prstom';

  return (
    <div className="col">
      <Chips<Tool> scroll value={tool} onChange={(t) => { setTool(t); setAnglePts([]); }} opts={TOOLS} />
      <div className="row between">
        <div className="row" style={{ gap: 6 }}>
          {COLORS.map((c) => <button key={c} onClick={() => setColor(c)} style={{ width: 30, height: 30, borderRadius: 15, background: c, border: color === c ? '3px solid #fff' : '1px solid var(--line)' }} aria-label={c} />)}
        </div>
        <button className={`chip ${grid ? 'on' : ''}`} onClick={() => setGrid(!grid)}># Mreža</button>
      </div>
      <div className="tiny">👉 {hint}</div>
      <div className="canvas-wrap">
        <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
      <div className="grid3">
        <button className="btn" onClick={() => { setAnglePts([]); setShapes((s) => s.slice(0, -1)); }}>↶ Poništi</button>
        <button className="btn" onClick={() => { if (confirm('Obrisati sve oznake?')) setShapes([]); }}>🧽 Očisti</button>
        <button className="btn pri" onClick={save}>💾 Spremi</button>
      </div>
      <button className="btn ghost sm" onClick={exportImg}>⤴︎ Izvezi sliku s oznakama</button>
      <p className="tiny">Savjet za vrat: snimi se sa strane u sjedećem/stojećem položaju i izmjeri kut uho–rame–vertikala (glava naprijed). Usporedi kroz tjedne.</p>
    </div>
  );
}

export function Compare({ a, b }: { a: number; b: number }) {
  const ma = useLive(() => db.media.get(a), [a], undefined as Media | undefined);
  const mb = useLive(() => db.media.get(b), [b], undefined as Media | undefined);
  const [first, second] = ma && mb && ma.created > mb.created ? [mb, ma] : [ma, mb];
  const ua = useObjectUrl(first?.blob); const ub = useObjectUrl(second?.blob);
  const [mode, setMode] = useState<'slider' | 'side' | 'overlay'>('slider');
  const [x, setX] = useState(50);
  const [op, setOp] = useState(50);
  const wrap = useRef<HTMLDivElement>(null);
  const [wh, setWh] = useState(0);
  useEffect(() => { const f = () => setWh(wrap.current?.offsetWidth ?? 0); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [mode, ua]);
  if (!first || !second) return <div><Top title="Usporedba" back="/snimke" /></div>;
  const slide = (e: React.PointerEvent) => { const r = wrap.current!.getBoundingClientRect(); setX(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))); };
  return (
    <div>
      <Top title="Prije / poslije" back="/snimke" />
      <Chips value={mode} onChange={setMode} opts={[{ v: 'slider', l: '⇆ Klizač' }, { v: 'side', l: '▥ Jedna uz drugu' }, { v: 'overlay', l: '◐ Preklop' }]} />
      <div className="row between tiny" style={{ margin: '8px 0' }}><span>⬅ {fmtDate(first.date)} (prije)</span><span>{fmtDate(second.date)} (poslije) ➡</span></div>
      {mode === 'side' && <div className="grid2"><img src={ua} style={{ width: '100%', borderRadius: 10 }} /><img src={ub} style={{ width: '100%', borderRadius: 10 }} /></div>}
      {mode === 'slider' && (
        <div ref={wrap} className="cmp" onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); slide(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') slide(e); }}>
          <img src={ub} alt="" />
          <div className="top" style={{ width: `${x}%` }}><img src={ua} alt="" style={{ width: wh }} /></div>
          <div className="bar" style={{ left: `${x}%` }} />
        </div>
      )}
      {mode === 'overlay' && (
        <>
          <div className="cmp">
            <img src={ua} alt="" />
            <img src={ub} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: op / 100 }} />
          </div>
          <input type="range" min={0} max={100} value={op} onChange={(e) => setOp(+e.target.value)} style={{ width: '100%' }} />
          <div className="tiny">Prozirnost „poslije“ slike: {op}%</div>
        </>
      )}
      <p className="tiny">Najbolje radi kad su slike snimljene s istog mjesta i visine (npr. mobitel uvijek na istoj stepenici/klupi).</p>
    </div>
  );
}
