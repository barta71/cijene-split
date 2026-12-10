import { useEffect, useState } from 'react';
import { ToastHost, useHash } from './components/ui';
import { db, getSettings } from './db';
import { Today } from './screens/Today';
import { CalendarScreen } from './screens/Calendar';
import { Library, ExerciseDetail } from './screens/Library';
import { Cheat } from './screens/Cheat';
import { PreStart } from './screens/PreStart';
import { Runner } from './screens/Runner';
import { CheckInScreen } from './screens/CheckIn';
import { Stats } from './screens/Stats';
import { MediaScreen, MediaView, Compare } from './screens/Media';
import { SettingsScreen } from './screens/Settings';
import { Welcome } from './screens/Welcome';
import { NutritionScreen } from './screens/Nutrition';
import { GoalsScreen } from './screens/Goals';
import { BuilderScreen } from './screens/Builder';
import { FailScreen } from './screens/Fail';
import { loadCustom } from './lib/custom';

const I = (d: string) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TABS = [
  { p: '/', ic: I('M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5'), l: 'Danas' },
  { p: '/salabahter', ic: I('M9 4h6v3H9zM7 5.5H5.5V21h13V5.5H17M9 12h6M9 16h4'), l: 'Šalabahter' },
  { p: '/prehrana', ic: I('M12 21c-4-2-7-6-7-11a7 7 0 0 1 14 0c0 5-3 9-7 11zM12 21V10'), l: 'Prehrana' },
  { p: '/napredak', ic: I('M4 20V10M10 20V4M16 20v-7M22 20H2'), l: 'Napredak' },
];

export function App() {
  const h = useHash();
  const [ready, setReady] = useState<null | boolean>(null);
  useEffect(() => { Promise.all([getSettings(), loadCustom()]).then(([s]) => setReady(s.onboarded)); }, [h]);
  useEffect(() => { db.open().catch((e) => alert('Baza se ne može otvoriti: ' + e)); }, []);
  if (ready === null) return null;
  if (!ready && !h.startsWith('/postavke')) return <div className="shell"><main className="scroller"><div className="app"><Welcome onDone={() => setReady(true)} /></div></main></div>;

  const [, a, b, c] = h.split('/');
  let page;
  switch (a) {
    case '': page = <Today />; break;
    case 'raspored': page = <CalendarScreen />; break;
    case 'vjezbe': page = <Library />; break;
    case 'vjezba': page = <ExerciseDetail id={b} />; break;
    case 'salabahter': page = <Cheat key={(b ?? '') + (c ?? '')} kind={b === 'ex' ? 'ex' : 't'} id={c} />; break;
    case 'start': page = <PreStart tplKey={b} />; break;
    case 'run': return <><Runner /><ToastHost /></>;
    case 'checkin': page = <CheckInScreen />; break;
    case 'napredak': page = <Stats />; break;
    case 'snimke': page = <MediaScreen preEx={b} />; break;
    case 'snimka': page = <MediaView id={Number(b)} />; break;
    case 'usporedi': page = <Compare a={Number(b)} b={Number(c)} />; break;
    case 'otkaz': page = <FailScreen />; break;
    case 'ciljevi': page = <GoalsScreen />; break;
    case 'slozi': page = <BuilderScreen key={b ?? ''} editKey={b} />; break;
    case 'prehrana': page = <NutritionScreen />; break;
    case 'postavke': page = <SettingsScreen />; break;
    default: page = <Today />;
  }
  const TRAIN = ['salabahter', 'vjezbe', 'vjezba', 'otkaz', 'snimke', 'snimka', 'usporedi', 'ciljevi', 'slozi'];
  const tab = TRAIN.includes(a) ? '/salabahter' : a === 'prehrana' ? '/prehrana' : a === 'napredak' ? '/napredak' : '/';
  return (
    <div className="shell">
      <main className="scroller"><div className="app">{page}</div></main>
      <nav className="tabbar noprint">
        {TABS.map((t) => (
          <a key={t.p} aria-label={t.l} href={`#${t.p}`} className={tab === t.p ? 'on' : ''}><span className="ic">{t.ic}</span><span className="lbl">{t.l}</span></a>
        ))}
      </nav>
      <ToastHost />
    </div>
  );
}
