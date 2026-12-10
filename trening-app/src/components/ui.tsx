import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function useHash() {
  const [h, setH] = useState(location.hash.slice(1) || '/');
  useEffect(() => {
    const f = () => { setH(location.hash.slice(1) || '/'); document.querySelector('.scroller')?.scrollTo(0, 0); };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  return h;
}
export const go = (path: string) => { location.hash = path; };

export function Top({ title, back = '/', right }: { title: string; back?: string | false; right?: ReactNode }) {
  return (
    <div className="topbar">
      {back !== false && <a className="back" href={`#${back}`} onClick={(e) => { if (history.length > 1 && back === '/') { e.preventDefault(); history.back(); } }}>‹</a>}
      <h1 className="grow" style={{ fontSize: '1.35rem' }}>{title}</h1>
      {right}
    </div>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, label, fmt }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; label?: string; fmt?: (v: number) => string }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, +v.toFixed(2))));
  return (
    <div className="stepper">
      <button onClick={() => set(value - step)} aria-label="manje">−</button>
      <div className="v">{fmt ? fmt(value) : value}{label && <small>{label}</small>}</div>
      <button onClick={() => set(value + step)} aria-label="više">+</button>
    </div>
  );
}

export function Scale({ value, onChange, opts }: { value: number; onChange: (v: number) => void; opts: { v: number; e: string; l?: string }[] }) {
  return (
    <div className="scale" style={{ gridTemplateColumns: `repeat(${opts.length}, 1fr)` }}>
      {opts.map((o) => (
        <button key={o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)}>{o.e}{o.l && <small>{o.l}</small>}</button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="toggle" onClick={() => onChange(!on)}>
      <div><div>{label}</div>{hint && <div className="tiny">{hint}</div>}</div>
      <div className={`sw ${on ? 'on' : ''}`} />
    </div>
  );
}

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  // Portal u <body>: na iOS-u fixed element unutar skrolajućeg .scroller zna krivo primati tapove
  return createPortal(
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>,
    document.body,
  );
}

let toastSet: ((s: string | null) => void) | null = null;
export function toast(s: string) { toastSet?.(s); setTimeout(() => toastSet?.(null), 2400); }
export function ToastHost() {
  const [s, set] = useState<string | null>(null);
  useEffect(() => { toastSet = set; return () => { toastSet = null; }; }, []);
  return s ? <div className="toast">{s}</div> : null;
}

export function Chips<T extends string | number>({ value, onChange, opts, scroll }: { value: T | null; onChange: (v: T) => void; opts: { v: T; l: string }[]; scroll?: boolean }) {
  return (
    <div className={`chips ${scroll ? 'scroll' : ''}`}>
      {opts.map((o) => <button key={String(o.v)} className={`chip ${value === o.v ? 'on' : ''}`} onClick={() => onChange(o.v)}>{o.l}</button>)}
    </div>
  );
}
