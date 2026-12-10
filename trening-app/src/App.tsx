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

const TABS = [
  { p: '/', ic: '🏠', l: 'Danas' },
  { p: '/raspored', ic: '🗓️', l: 'Kalendar' },
  { p: '/prehrana', ic: '🥗', l: 'Prehrana' },
  { p: '/vjezbe', ic: '📚', l: 'Vježbe' },
  { p: '/snimke', ic: '🎥', l: 'Snimke' },
  { p: '/napredak', ic: '📈', l: 'Napredak' },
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
    case 'salabahter': page = <Cheat kind={b as 'ex' | 't'} id={c} />; break;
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
  const tab = '/' + (a === 'vjezba' || a === 'salabahter' ? 'vjezbe' : a === 'otkaz' ? 'vjezbe' : a === 'snimka' || a === 'usporedi' ? 'snimke' : a === 'start' || a === 'checkin' || a === 'postavke' ? '' : a);
  return (
    <div className="shell">
      <main className="scroller"><div className="app">{page}</div></main>
      <nav className="tabbar noprint">
        {TABS.map((t) => (
          <a key={t.p} aria-label={t.l} href={`#${t.p}`} className={tab === t.p || (t.p === '/' && tab === '/') ? 'on' : ''}><span className="ic">{t.ic}</span>{t.l}</a>
        ))}
      </nav>
      <ToastHost />
    </div>
  );
}
