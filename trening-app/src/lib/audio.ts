// Zvuk, glas, vibracija i "ekran ne gasi" — sve s tihim fallbackom (iPhone nema vibraciju u webu).
import { getSettings } from '../db';

let ctx: AudioContext | null = null;
let cfg = { voice: true, sound: true, vibrate: true };
export async function loadAudioCfg() { const s = await getSettings(); cfg = { voice: s.voice, sound: s.sound, vibrate: s.vibrate }; }

export function unlockAudio() {
  // iOS: zvuk se smije pokrenuti samo nakon dodira — zovemo ovo na "Kreni"
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
    if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  } catch { /* ignore */ }
}

export function beep(freq = 880, ms = 140, vol = 0.25) {
  if (!cfg.sound) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq; g.gain.value = vol;
    o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch { /* ignore */ }
}
export const beepEnd = () => { beep(660, 160); setTimeout(() => beep(990, 260), 180); };

let hrVoice: SpeechSynthesisVoice | null | undefined;
function pickVoice() {
  if (hrVoice !== undefined && hrVoice !== null) return hrVoice;
  const vs = speechSynthesis.getVoices();
  hrVoice = vs.find((v) => v.lang.toLowerCase().startsWith('hr')) || vs.find((v) => /sr|bs|sl/i.test(v.lang)) || null;
  return hrVoice;
}
export function speak(text: string) {
  if (!cfg.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'hr-HR'; const v = pickVoice(); if (v) u.voice = v; u.rate = 1.02;
    speechSynthesis.speak(u);
  } catch { /* ignore */ }
}
export function vibrate(p: number | number[]) { if (cfg.vibrate && 'vibrate' in navigator) try { navigator.vibrate(p); } catch { /* ignore */ } }

let lock: any = null;
export async function keepAwake(on: boolean) {
  try {
    if (on) { if ('wakeLock' in navigator && !lock) { lock = await (navigator as any).wakeLock.request('screen'); lock.addEventListener?.('release', () => { lock = null; }); } }
    else if (lock) { await lock.release(); lock = null; }
  } catch { /* ignore */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (window as any).__awake) keepAwake(true); });
export function setAwake(on: boolean) { (window as any).__awake = on; keepAwake(on); }
