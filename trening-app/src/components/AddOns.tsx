import { EX } from '../data/exercises';
import { ADDON_BASES, HIP_MOB, MOB_FOR, SEC_DEFAULT, STRETCH_FOR, TPL, parseFlags, secFlags, secKey, splitAddon, type Secs } from '../data/sessions';
import { adapt, estimateMin } from '../engine/build';
import { saveSettings, useSettings } from '../db';

const LS = (b: string) => `secs_${b}`;
/** Zapamćeni dijelovi treninga (zagrijavanje / mobilnost / glavni / istezanje), po treningu. */
export function getSecs(base: string): Secs {
  const v = localStorage.getItem(LS(base));
  if (v !== null) return parseFlags(v);
  const old = localStorage.getItem(`addons_${base}`) ?? '';
  return { ...SEC_DEFAULT, k: old.includes('M'), s: old.includes('S') };
}
export function setSecs(base: string, c: Secs) { localStorage.setItem(LS(base), secFlags(c)); }
/** Ključ za pokretanje treninga sa zapamćenim dijelovima (FB_A → FB_A~zmgs…). */
export function withAddons(key: string) {
  const { base } = splitAddon(key);
  if (!ADDON_BASES.includes(base)) return key;
  return secKey(base, getSecs(base));
}

const min = (items: Parameters<typeof estimateMin>[0], s: Parameters<typeof estimateMin>[1]) => estimateMin(items, s);

/** Odabir dijelova treninga: zagrijavanje → mobilnost → glavni trening → istezanje. */
export function AddOns({ tplKey, onChange, title = 'Dijelovi treninga' }: { tplKey: string; onChange: (key: string) => void; title?: string }) {
  const s = useSettings();
  const { base, ...cur } = splitAddon(tplKey);
  if (!ADDON_BASES.includes(base)) return null;
  const t = TPL[base];
  const warm = t.items.filter((i) => i.role === 'warm');
  const mainOnly = adapt({ ...t, items: t.items.filter((i) => i.role !== 'warm') }, { variant: 'full', energy: 3 });
  const mob = MOB_FOR(base); const str = STRETCH_FOR[base];
  const set = (p: Partial<Secs>) => {
    const n = { ...cur, ...p };
    if (!secFlags(n)) return; // barem jedan dio
    setSecs(base, n); onChange(secKey(base, n));
  };
  const nm = (items: typeof warm) => items.map((i) => EX[i.ex]?.name).filter(Boolean).join(' · ');
  const rows: { id: string; k: keyof Secs; title: string; sub: string; m: number; names: string }[] = [
    { id: 'sec-z', k: 'z', title: 'Zagrijavanje', sub: 'Disanje i CARs — priprema vrata i zglobova', m: min(warm, s), names: nm(warm) },
    { id: 'sec-m', k: 'm', title: 'Mobilnost (cijelo tijelo)', sub: mob.what, m: min(mob.items, s), names: nm(mob.items) },
    { id: 'sec-k', k: 'k', title: 'Mobilnost kukova', sub: 'Svi smjerovi kuka — za golmana i smjene na nogama', m: min(HIP_MOB, s), names: nm(HIP_MOB) },
    { id: 'sec-g', k: 'g', title: 'Glavni trening', sub: t.short.split(' • ')[0], m: min(mainOnly, s), names: nm(mainOnly.filter((i) => i.role !== 'fin')) },
    { id: 'sec-s', k: 's', title: 'Istezanje', sub: str.what, m: min(str.items, s), names: nm(str.items) },
  ];
  return (
    <div className="addons">
      <div className="eyebrow" style={{ margin: '0 2px 8px' }}>{title}</div>
      {rows.map((r, i) => {
        const on = cur[r.k];
        return (
          <button key={r.k} className={`addon ${on ? 'on' : ''}`} onClick={() => set({ [r.k]: !on })} data-testid={r.id} aria-pressed={on}>
            <span className="addon-box">{on ? '✓' : i + 1}</span>
            <span className="grow" style={{ textAlign: 'left' }}>
              <b>{r.title}</b> <span className="muted">· ~{r.m} min</span>
              <span className="tiny" style={{ display: 'block', marginTop: 2 }}>{r.sub}</span>
              {on && r.k !== 'g' && <span className="tiny" style={{ display: 'block', marginTop: 4, color: 'var(--tx2)' }}>{r.names}</span>}
            </span>
          </button>
        );
      })}
      <RestPick />
    </div>
  );
}

const REST_OPTS = [40, 60, 80, 100];
/** Prilagodba odmora između serija i krugova (% od zadanog). */
export function RestPick() {
  const s = useSettings();
  const v = s.restPct ?? 100;
  const ex = (sec: number) => Math.max(5, Math.round((sec * v) / 100 / 5) * 5);
  return (
    <div className="qc-row" style={{ marginTop: 6, flexWrap: 'wrap', gap: 8 }} data-testid="rest-pick">
      <span className="qc-l">Odmor</span>
      <div className="seg sm">
        {REST_OPTS.map((o) => <button key={o} className={v === o ? 'on' : ''} onClick={() => saveSettings({ restPct: o })}>{o === 40 ? 'Kratko' : o === 100 ? 'Puno' : `${o}%`}</button>)}
      </div>
      <span className="tiny" style={{ width: '100%' }}>{v}% zadanog — npr. 90 s → {ex(90)} s, 60 s → {ex(60)} s</span>
    </div>
  );
}
