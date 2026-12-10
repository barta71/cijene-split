import { useEffect, useRef, type ReactNode } from 'react';
import type { CalEvent } from '../db';
import { busy, EV_META, fromMin } from '../engine/calendar';

/** Blok za prikaz u mreži (događaj, prijedlog treninga ili obrok). */
export interface GridItem { key: string; a: number; b: number; color: string; label: ReactNode; sub?: string; dashed?: boolean; mini?: boolean; onClick?: () => void }

export function eventItems(date: string, ev: Record<string, CalEvent[]>, onEv: (e: CalEvent) => void): GridItem[] {
  return busy(date, ev).map(({ iv, e }) => ({
    key: `e${e.id}-${iv[0]}`, a: iv[0], b: Math.max(iv[1], iv[0] + 15), color: EV_META[e.type].c,
    label: <>{EV_META[e.type].e} {e.title}{e.heavy ? ' · teško' : ''}</>, sub: `${e.start}–${e.end}`, onClick: () => onEv(e),
  }));
}

/** Raspored preklapanja: svaki blok dobiva stupac i broj stupaca u svojoj grupi. */
function layout(items: GridItem[]) {
  const s = [...items].filter((x) => !x.mini).sort((x, y) => x.a - y.a || y.b - x.b);
  const out: { it: GridItem; col: number; n: number }[] = [];
  let group: { it: GridItem; col: number; n: number }[] = []; let gEnd = -1; let cols: number[] = [];
  const flush = () => { const n = cols.length || 1; group.forEach((g) => (g.n = n)); out.push(...group); group = []; cols = []; };
  for (const it of s) {
    if (it.a >= gEnd) { flush(); gEnd = -1; }
    let c = cols.findIndex((end) => end <= it.a);
    if (c < 0) { c = cols.length; cols.push(it.b); } else cols[c] = it.b;
    group.push({ it, col: c, n: 1 }); gEnd = Math.max(gEnd, it.b);
  }
  flush();
  return out;
}

export function TimeGrid({ dates, items, today, hourPx, onTap, head, scrollTo }: {
  dates: string[]; items: Record<string, GridItem[]>; today: string; hourPx: number;
  onTap: (date: string, min: number) => void; head?: (date: string) => ReactNode; scrollTo: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = Math.max(0, (scrollTo / 60) * hourPx - 20); }, [scrollTo, hourPx, dates[0]]);
  const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes();
  const H = hourPx; const wide = dates.length === 1;
  return (
    <div className="tg">
      {head && (
        <div className="tg-head"><div className="tg-gut" />{dates.map((d) => <div key={d} className="tg-hcell">{head(d)}</div>)}</div>
      )}
      <div className="tg-scroll" ref={ref}>
        <div className="tg-body" style={{ height: 24 * H }}>
          <div className="tg-gut">
            {Array.from({ length: 24 }, (_, h) => <div key={h} className="tg-hour" style={{ top: h * H }}>{h ? `${String(h).padStart(2, '0')}:00` : ''}</div>)}
          </div>
          {dates.map((d) => (
            <div key={d} className={`tg-col ${d === today ? 'today' : ''}`} style={{ backgroundSize: `100% ${H}px` }} data-testid={`col-${d}`}
              onClick={(e) => { const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect(); onTap(d, Math.min(23 * 60 + 30, Math.floor(((e.clientY - r.top) / H) * 2) * 30)); }}>
              {layout(items[d] ?? []).map(({ it, col, n }) => {
                const h = ((it.b - it.a) / 60) * H;
                return (
                  <button key={it.key} className={`tg-ev ${it.dashed ? 'dash' : ''}`}
                    style={{ top: (it.a / 60) * H, height: Math.max(h - 2, 24), left: `calc(${(col / n) * 100}% + 1px)`, width: `calc(${100 / n}% - 3px)`, borderLeftColor: it.color, background: it.dashed ? 'transparent' : `${it.color}33` }}
                    onClick={(e) => { e.stopPropagation(); it.onClick?.(); }}>
                    <div className="tg-t" style={{ fontSize: wide ? '.82rem' : '.62rem' }}>{it.label}</div>
                    {wide && h > 34 && it.sub && <div className="tiny">{it.sub}</div>}
                  </button>
                );
              })}
              {(items[d] ?? []).filter((x) => x.mini).map((it) => (
                <button key={it.key} className="tg-mini" style={{ top: (it.a / 60) * H - 9 }} onClick={(e) => { e.stopPropagation(); it.onClick?.(); }}>{it.label}</button>
              ))}
              {d === today && <div className="tg-now" style={{ top: (nowMin / 60) * H }} title={fromMin(nowMin)} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
