import { createRoot } from 'react-dom/client';
import { App } from './App';
import { loadAudioCfg } from './lib/audio';
import './styles.css';
import { applyTheme } from './lib/theme';
import { initViewport } from './lib/viewport';

applyTheme();
initViewport();
loadAudioCfg();
// zatraži trajnu pohranu (smanjuje rizik da iOS/Android obriše podatke)
navigator.storage?.persist?.().catch(() => {});
createRoot(document.getElementById('root')!).render(<App />);
