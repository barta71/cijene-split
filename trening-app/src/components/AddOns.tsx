import { EX } from '../data/exercises';
import { ADDON_BASES, STRETCH_FOR, TPL, addonKey, splitAddon } from '../data/sessions';
import { estimateMin } from '../engine/build';
import { useSettings } from '../db';

const LS = (b: string) => `addons_${b}`;
/** Zapamćeni dodaci za trening (mobilnost kukova / istezanje). */
export function getAddons(base: string): { m: boolean; s: boolean } {
  const v = localStorage.getItem(LS(base)) ?? '';
  return { m: v.includes('M'), s: v.includes('S') };
}
export function setAddons(base: string, m: boolean, s: boolean) { localStorage.setItem(LS(base), (m ? 'M' : '') + (s ? 'S' : '')); }
/** Ključ za pokretanje treninga sa zapamćenim dodacima (FB_A → FB_A_MS…). */
export function withAddons(key: string) {
  if (!ADDON_BASES.includes(key)) return key;
  const a = getAddons(key);
  return addonKey(key, a.m, a.s);
}

export function AddOns({ tplKey, onChange }: { tplKey: string; onChange: (key: string) => void }) {
  const s = useSettings();
  const { base, m, s: st } = splitAddon(tplKey);
  if (!ADDON_BASES.includes(base)) return null;
  const mobItems = TPL[addonKey(base, true, false)].items.filter((i) => i.addon);
  const strItems = STRETCH_FOR[base].items;
  const set = (nm: boolean, ns: boolean) => { setAddons(base, nm, ns); onChange(addonKey(base, nm, ns)); };
  const Row = ({ on, title, sub, min, names, onTap, id }: { on: boolean; title: string; sub: string; min: number; names: string; onTap: () => void; id: string }) => (
    <button className={`addon ${on ? 'on' : ''}`} onClick={onTap} data-testid={id} aria-pressed={on}>
      <span className="addon-box">{on ? '✓' : '+'}</span>
      <span className="grow" style={{ textAlign: 'left' }}>
        <b>{title}</b> <span className="muted">· ~{min} min</span>
        <span className="tiny" style={{ display: 'block', marginTop: 2 }}>{sub}</span>
        {on && <span className="tiny" style={{ display: 'block', marginTop: 4, color: 'var(--tx2)' }}>{names}</span>}
      </span>
    </button>
  );
  const nm = (items: typeof strItems) => items.map((i) => EX[i.ex]?.name).join(' · ');
  return (
    <div className="addons">
      <div className="eyebrow" style={{ margin: '0 2px 8px' }}>Dodaj na kraj treninga</div>
      <Row id="add-mob" on={m} title="Mobilnost kukova" sub="Svi smjerovi kuka — za golmana i smjene na nogama" min={estimateMin(mobItems, s)} names={nm(mobItems)} onTap={() => set(!m, st)} />
      <Row id="add-str" on={st} title="Istezanje" sub={STRETCH_FOR[base].what} min={estimateMin(strItems, s)} names={nm(strItems)} onTap={() => set(m, !st)} />
    </div>
  );
}
