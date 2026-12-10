import { useEffect, useRef, useState } from 'react';

/*
  Mini "skeletal" animacijski sustav.
  Koordinate: SVG (y raste prema dolje), viewBox 0 0 240 190, pod na y=180.
  Kutovi u stupnjevima: 0 = desno (naprijed), 90 = dolje, -90 = gore, 180 = lijevo.
  Poza se zadaje položajem kuka + kut trupa/glave + ciljevi za šake i gležnjeve (IK).
*/

export const FLOOR = 180;
export const ANK = 177; // y gležnja kad stoji na podu
const T = 50, NECK = 7, HEAD_R = 9, UA = 27, FA = 25, TH = 40, SH = 38, FT = 12;

type V = [number, number];
export interface Pose {
  hip: V;
  t: number; // trup (kuk -> rame)
  h?: number; // glava (default = trup)
  hand?: V; hand2?: V; // ciljevi šaka (bliža / dalja)
  ua?: number; fa?: number; ua2?: number; fa2?: number; // alternativa: kutovi ruku
  ank?: V; ank2?: V;
  th?: number; sh?: number; th2?: number; sh2?: number;
  ft?: number; ft2?: number; // kut stopala
  eb?: number; eb2?: number; kb?: number; kb2?: number; // smjer savijanja lakta/koljena (+1/-1)
  sw?: number; hw?: number; // poluširina ramena/kukova (za pogled sprijeda)
  face?: 0 | 1; // 0 = pogled sprijeda (bez nosa)
  as?: number; // skala ruku (skraćenje kad ruka ide prema kameri)
}

export type Prop =
  | { type: 'kb'; at: 'hand' | 'hand2' | 'hands' }
  | { type: 'db'; at: 'hand' | 'hand2' | 'hands' | 'hip' }
  | { type: 'bar'; at: 'hands' | 'hip' }
  | { type: 'band'; from: Anchor; to: Anchor }
  | { type: 'bench'; x: number; y: number; w: number }
  | { type: 'roller'; at: V | Anchor }
  | { type: 'wall'; x: number }
  | { type: 'ball'; at: V };

type Anchor = 'hand' | 'hand2' | 'ank' | 'ank2' | 'hip' | 'knee' | 'knee2' | 'calf' | 'thigh' | 'tspine' | V;

export interface AnimSpec {
  frames: Pose[];
  ms?: number | number[]; // trajanje prijelaza
  hold?: number[]; // zadržavanje na svakom keyframeu
  loop?: 'pingpong' | 'cycle';
  props?: Prop[];
  noFloor?: boolean; // pogled odozgo
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const dir = (a: number): V => [Math.cos(rad(a)), Math.sin(rad(a))];
const add = (p: V, a: number, l: number): V => { const d = dir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };
const perp = (a: number): V => { const d = dir(a); return [-d[1], d[0]]; };

function ik(base: V, target: V, l1: number, l2: number, sign: number): [number, number] {
  const dx = target[0] - base[0], dy = target[1] - base[1];
  let d = Math.hypot(dx, dy);
  const a = deg(Math.atan2(dy, dx));
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const off = deg(Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const a1 = a + sign * off;
  const mid = add(base, a1, l1);
  const a2 = deg(Math.atan2(target[1] - mid[1], target[0] - mid[0]));
  return [a1, a2];
}

interface Solved {
  hip: V; hipN: V; hipF: V; sh: V; shN: V; shF: V; neck: V; head: V; nose: V | null;
  elb: V; hnd: V; elb2: V; hnd2: V; kne: V; ank: V; toe: V; kne2: V; ank2: V; toe2: V;
}

function normalize(p: Pose) {
  // vrati sve ciljeve kao točke, da se mogu linearno interpolirati
  const sw = p.sw ?? 0, hw = p.hw ?? 0;
  const s = add(p.hip, p.t, T);
  const pn = perp(p.t);
  const shN: V = [s[0] + pn[0] * sw, s[1] + pn[1] * sw];
  const shF: V = [s[0] - pn[0] * sw, s[1] - pn[1] * sw];
  const hipN: V = [p.hip[0] + pn[0] * hw, p.hip[1] + pn[1] * hw];
  const hipF: V = [p.hip[0] - pn[0] * hw, p.hip[1] - pn[1] * hw];
  const as = p.as ?? 1;
  const hand = p.hand ?? add(add(shN, p.ua ?? 90, UA * as), p.fa ?? 90, FA * as);
  const hand2 = p.hand2 ?? (p.ua2 !== undefined ? add(add(shF, p.ua2, UA * as), p.fa2 ?? 90, FA * as) : hand);
  const ank = p.ank ?? add(add(hipN, p.th ?? 90, TH), p.sh ?? 90, SH);
  const ank2 = p.ank2 ?? (p.th2 !== undefined ? add(add(hipF, p.th2, TH), p.sh2 ?? 90, SH) : ank);
  return {
    hip: p.hip, t: p.t, h: p.h ?? p.t, hand, hand2, ank, ank2,
    ft: p.ft ?? 0, ft2: p.ft2 ?? p.ft ?? 0,
    eb: p.eb ?? 1, eb2: p.eb2 ?? p.eb ?? 1, kb: p.kb ?? -1, kb2: p.kb2 ?? p.kb ?? -1,
    sw, hw, face: p.face ?? 1, as,
  };
}
type NPose = ReturnType<typeof normalize>;

function solve(n: NPose): Solved {
  const s = add(n.hip, n.t, T);
  const pn = perp(n.t);
  const shN: V = [s[0] + pn[0] * n.sw, s[1] + pn[1] * n.sw];
  const shF: V = [s[0] - pn[0] * n.sw, s[1] - pn[1] * n.sw];
  const hipN: V = [n.hip[0] + pn[0] * n.hw, n.hip[1] + pn[1] * n.hw];
  const hipF: V = [n.hip[0] - pn[0] * n.hw, n.hip[1] - pn[1] * n.hw];
  const neck = add(s, n.h, NECK);
  const head = add(s, n.h, NECK + HEAD_R);
  const hp = perp(n.h);
  const nose: V | null = n.face ? [head[0] + hp[0] * HEAD_R * 1.15, head[1] + hp[1] * HEAD_R * 1.15] : null;
  const ul = UA * n.as, fl = FA * n.as;
  const [ua, fa] = ik(shN, n.hand, ul, fl, n.eb);
  const elb = add(shN, ua, ul); const hnd = add(elb, fa, fl);
  const [ua2, fa2] = ik(shF, n.hand2, ul, fl, n.eb2);
  const elb2 = add(shF, ua2, ul); const hnd2 = add(elb2, fa2, fl);
  const [th, sh] = ik(hipN, n.ank, TH, SH, n.kb);
  const kne = add(hipN, th, TH); const ank = add(kne, sh, SH);
  const [th2, sh2] = ik(hipF, n.ank2, TH, SH, n.kb2);
  const kne2 = add(hipF, th2, TH); const ank2 = add(kne2, sh2, SH);
  return {
    hip: n.hip, hipN, hipF, sh: s, shN, shF, neck, head, nose, elb, hnd, elb2, hnd2,
    kne, ank, toe: add(ank, n.ft, FT), kne2, ank2, toe2: add(ank2, n.ft2, FT),
  };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpV = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const lerpA = (a: number, b: number, k: number) => { let d = ((b - a + 540) % 360) - 180; return a + d * k; };

function blend(a: NPose, b: NPose, k: number): NPose {
  return {
    hip: lerpV(a.hip, b.hip, k), t: lerpA(a.t, b.t, k), h: lerpA(a.h, b.h, k),
    hand: lerpV(a.hand, b.hand, k), hand2: lerpV(a.hand2, b.hand2, k),
    ank: lerpV(a.ank, b.ank, k), ank2: lerpV(a.ank2, b.ank2, k),
    ft: lerpA(a.ft, b.ft, k), ft2: lerpA(a.ft2, b.ft2, k),
    eb: a.eb, eb2: a.eb2, kb: a.kb, kb2: a.kb2,
    sw: lerp(a.sw, b.sw, k), hw: lerp(a.hw, b.hw, k), face: a.face, as: lerp(a.as, b.as, k),
  };
}

const ease = (k: number) => 0.5 - 0.5 * Math.cos(Math.PI * k);

function anchorPt(s: Solved, a: Anchor): V {
  if (Array.isArray(a)) return a;
  switch (a) {
    case 'hand': return s.hnd; case 'hand2': return s.hnd2;
    case 'ank': return s.ank; case 'ank2': return s.ank2;
    case 'hip': return s.hip; case 'knee': return s.kne; case 'knee2': return s.kne2;
    case 'calf': return lerpV(s.kne, s.ank, 0.5);
    case 'thigh': return lerpV(s.hip, s.kne, 0.5);
    case 'tspine': return lerpV(s.hip, s.sh, 0.75);
  }
}

const pts = (...p: V[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');

function Body({ s, ghost }: { s: Solved; ghost?: boolean }) {
  const near = ghost ? 'var(--fig-ghost)' : 'var(--fig-near)';
  const far = ghost ? 'var(--fig-ghost)' : 'var(--fig-far)';
  const torso = ghost ? 'var(--fig-ghost)' : 'var(--fig-torso)';
  const o = ghost ? 0.35 : 1;
  return (
    <g opacity={o} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <polyline points={pts(s.hipF, s.kne2, s.ank2, s.toe2)} stroke={far} strokeWidth={7} />
      <polyline points={pts(s.shF, s.elb2, s.hnd2)} stroke={far} strokeWidth={6} />
      <polyline points={pts(s.hipN, s.hip, s.hipF)} stroke={torso} strokeWidth={10} />
      <polyline points={pts(s.hip, s.sh)} stroke={torso} strokeWidth={11} />
      <polyline points={pts(s.shN, s.sh, s.shF)} stroke={torso} strokeWidth={9} />
      <polyline points={pts(s.sh, s.neck)} stroke={torso} strokeWidth={6} />
      <circle cx={s.head[0]} cy={s.head[1]} r={HEAD_R} fill={ghost ? 'none' : 'var(--fig-head)'} stroke={torso} strokeWidth={2.5} />
      {s.nose && !ghost && <circle cx={s.nose[0]} cy={s.nose[1]} r={1.8} fill={torso} stroke="none" />}
      <polyline points={pts(s.hipN, s.kne, s.ank, s.toe)} stroke={near} strokeWidth={8} />
      <polyline points={pts(s.shN, s.elb, s.hnd)} stroke={near} strokeWidth={7} />
      {!ghost && [s.kne, s.elb].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={2.2} fill="var(--fig-joint)" stroke="none" />)}
    </g>
  );
}

function Props({ s, props }: { s: Solved; props: Prop[] }) {
  return (
    <g>
      {props.map((p, i) => {
        switch (p.type) {
          case 'bench':
            return (
              <g key={i} stroke="var(--prop)" strokeWidth={3} strokeLinecap="round">
                <rect x={p.x} y={p.y} width={p.w} height={6} rx={2} fill="var(--prop)" />
                <line x1={p.x + 6} y1={p.y + 6} x2={p.x + 6} y2={FLOOR} />
                <line x1={p.x + p.w - 6} y1={p.y + 6} x2={p.x + p.w - 6} y2={FLOOR} />
              </g>
            );
          case 'wall':
            return <rect key={i} x={p.x} y={20} width={6} height={FLOOR - 20} fill="var(--prop)" opacity={0.6} />;
          case 'band': {
            const a = anchorPt(s, p.from), b = anchorPt(s, p.to);
            return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--tx)" strokeWidth={3} strokeLinecap="round" />;
          }
          case 'roller': {
            const c = anchorPt(s, p.at);
            return <circle key={i} cx={c[0]} cy={c[1]} r={9} fill="var(--tx2)" opacity={0.85} />;
          }
          case 'ball':
            return <circle key={i} cx={p.at[0]} cy={p.at[1]} r={8} fill="var(--tx2)" />;
          case 'kb': {
            const hs = p.at === 'hands' ? [lerpV(s.hnd, s.hnd2, 0.5)] : [p.at === 'hand' ? s.hnd : s.hnd2];
            return hs.map((h, j) => (
              <g key={`${i}-${j}`}>
                <path d={`M${h[0] - 5},${h[1] + 6} Q${h[0]},${h[1] - 6} ${h[0] + 5},${h[1] + 6}`} stroke="var(--weight)" strokeWidth={3} fill="none" />
                <circle cx={h[0]} cy={h[1] + 13} r={9} fill="var(--weight)" />
              </g>
            ));
          }
          case 'db': {
            const hs = p.at === 'hands' ? [s.hnd, s.hnd2] : p.at === 'hip' ? [s.hip] : [p.at === 'hand' ? s.hnd : s.hnd2];
            return hs.map((h, j) => <circle key={`${i}-${j}`} cx={h[0]} cy={h[1]} r={8} fill="var(--weight)" stroke="var(--bg)" strokeWidth={2} />);
          }
          case 'bar': {
            const h = p.at === 'hands' ? lerpV(s.hnd, s.hnd2, 0.5) : [s.hip[0] + 2, s.hip[1] - 10] as V;
            return (
              <g key={i}>
                <circle cx={h[0]} cy={h[1]} r={15} fill="var(--weight)" opacity={0.9} />
                <circle cx={h[0]} cy={h[1]} r={3} fill="var(--bg)" />
              </g>
            );
          }
        }
      })}
    </g>
  );
}

function frameAt(spec: AnimSpec, norm: NPose[], tms: number): NPose {
  const n = norm.length;
  if (n === 1) return norm[0];
  const msArr = Array.isArray(spec.ms) ? spec.ms : Array(n).fill(spec.ms ?? 1200);
  const hold = spec.hold ?? Array(n).fill(250);
  const order: number[] = spec.loop === 'cycle' ? [...Array(n).keys(), 0] : [...Array(n).keys(), ...Array.from({ length: n - 2 }, (_, i) => n - 2 - i), 0];
  const segs: { a: number; b: number; d: number; h: number }[] = [];
  for (let i = 0; i < order.length - 1; i++) {
    const a = order[i], b = order[i + 1];
    segs.push({ a, b, h: hold[a] ?? 250, d: msArr[Math.min(a, b)] ?? 1200 });
  }
  const total = segs.reduce((s, g) => s + g.h + g.d, 0);
  let t = tms % total;
  for (const g of segs) {
    if (t < g.h) return norm[g.a];
    t -= g.h;
    if (t < g.d) return blend(norm[g.a], norm[g.b], ease(t / g.d));
    t -= g.d;
  }
  return norm[0];
}

export function Figure({ spec, playing = true, frame, speed = 1, className, ghost = true }: {
  spec: AnimSpec; playing?: boolean; frame?: number; speed?: number; className?: string; ghost?: boolean;
}) {
  const norm = useRef<NPose[]>([]);
  norm.current = spec.frames.map(normalize);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!playing || frame !== undefined) return;
    let raf = 0; const start = performance.now();
    const loop = (now: number) => { setT((now - start) * speed); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, frame, speed, spec]);
  const pose = frame !== undefined ? norm.current[Math.min(frame, norm.current.length - 1)] : frameAt(spec, norm.current, t);
  const s = solve(pose);
  const g = ghost && spec.frames.length > 1 ? solve(norm.current[norm.current.length > 1 ? 1 : 0]) : null;
  return (
    <svg viewBox="0 0 240 190" className={className} role="img">
      {spec.noFloor ? <rect x={20} y={20} width={200} height={150} rx={8} fill="var(--mat)" opacity={0.35} /> : <>
        <rect x={0} y={FLOOR} width={240} height={10} fill="var(--floor)" />
        <rect x={30} y={FLOOR - 2} width={180} height={3} rx={1.5} fill="var(--mat)" />
      </>}
      <Props s={s} props={(spec.props ?? []).filter((p) => p.type === 'bench' || p.type === 'wall')} />
      {g && frame === undefined && <Body s={g} ghost />}
      <Body s={s} />
      <Props s={s} props={(spec.props ?? []).filter((p) => p.type !== 'bench' && p.type !== 'wall')} />
    </svg>
  );
}
