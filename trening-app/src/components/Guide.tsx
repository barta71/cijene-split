import { GUIDE } from '../data/guides';
import { splitAddon } from '../data/sessions';

/** Natuknice na početku treninga: kako se radi · opterećenje · fokus (podebljano). */
export function Guide({ tplKey }: { tplKey: string }) {
  const g = GUIDE[splitAddon(tplKey).base];
  if (!g) return null;
  return (
    <div className="soft guide" data-testid="guide" style={{ margin: '10px 0' }}>
      <div className="eyebrow acc" style={{ marginBottom: 6 }}>📌 Kako se radi ovaj trening</div>
      <ul className="small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
        <li><b>Kako:</b> {g.kako}</li>
        <li><b>Opterećenje:</b> {g.opt}</li>
        <li><b>Fokus: {g.fokus}</b></li>
      </ul>
    </div>
  );
}
