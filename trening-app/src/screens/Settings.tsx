import { useEffect, useRef, useState } from 'react';
import { RestPick } from '../components/AddOns';
import { db, saveSettings, useSettings, type Settings } from '../db';
import { backupNow, exportCsv, exportIcs, restoreBackup } from '../lib/backup';
import { loadAudioCfg, speak, unlockAudio, beepEnd } from '../lib/audio';
import { Stepper, Toggle, Top, toast } from '../components/ui';
import { getTheme, setTheme } from '../lib/theme';
import { getTbPad, setTbPad, viewportInfo } from '../lib/viewport';

export function SettingsScreen() {
  const s = useSettings();
  const up = async (p: Partial<Settings>) => { await saveSettings(p); loadAudioCfg(); };
  const fileRef = useRef<HTMLInputElement>(null);
  const [usage, setUsage] = useState('');
  const [persist, setPersist] = useState<boolean | null>(null);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsage(`${((e.usage ?? 0) / 1e6).toFixed(1)} MB zauzeto`));
    navigator.storage?.persisted?.().then(setPersist);
  }, []);
  const last = s.lastBackup ? new Date(s.lastBackup).toLocaleDateString('hr-HR') : 'nikad';

  return (
    <div>
      <Top title="Postavke" />

      <ThemeCard />
      <h2>🎯 Faza treninga</h2>
      <div className="card col">
        <div className="chips">
          <button className={`chip ${s.phase === 'hibrid' ? 'on' : ''}`} onClick={() => up({ phase: 'hibrid' })}>Hibrid A/B + Gornji AB</button>
          <button className={`chip ${s.phase === 'bw' ? 'on' : ''}`} onClick={() => up({ phase: 'bw' })}>🔥 Vlastita težina (krugovi)</button>
          <button className={`chip ${s.phase === 'oprema' ? 'on' : ''}`} onClick={() => up({ phase: 'oprema' })}>🏋️ S opremom (girja, bučica, šipka)</button>
        </div>
        <p className="tiny" style={{ margin: 0 }}>Ekran Danas nudi treninge odabrane faze: na radni dan brzi trening od 25 min, na slobodan dan sljedeći po redu. Uz svaki trening možeš dodati mobilnost i istezanje. Vlastita težina: čučnjevi, sklekovi, iskoraci… u krugovima s kratkim prijelazima (zadišeš se). Kad lako radiš 3 kruga po 20+ sklekova i 25 čučnjeva, prebaci na opremu.</p>
      </div>

      <h2>⏸️ Odmor između serija</h2>
      <div className="card col"><RestPick /></div>

      <h2>🕒 Dan i smjene</h2>
      <div className="card col">
        <div className="grid2">
          <label className="small">⏰ Buđenje<input className="input" type="time" value={s.wake} onChange={(e) => up({ wake: e.target.value })} /></label>
          <label className="small">😴 Spavanje<input className="input" type="time" value={s.sleep} onChange={(e) => up({ sleep: e.target.value })} /></label>
        </div>
        {([['shiftJ', '🌄 Jutarnja'], ['shiftP', '🌇 Popodnevna']] as const).map(([k, l]) => (
          <div key={k} className="grid3" style={{ alignItems: 'end' }}>
            <span className="small">{l}</span>
            <input className="input" type="time" value={s[k][0]} onChange={(e) => up({ [k]: [e.target.value, s[k][1]] } as Partial<Settings>)} />
            <input className="input" type="time" value={s[k][1]} onChange={(e) => up({ [k]: [s[k][0], e.target.value] } as Partial<Settings>)} />
          </div>
        ))}
        <p className="tiny" style={{ margin: 0 }}>Ovo su brzi gumbi kad u kalendar dodaješ smjenu. Trening se predlaže samo između buđenja i spavanja, u slobodnim prozorima.</p>
      </div>

      <h2>🏋️ Oprema</h2>
      <div className="card col">
        <div className="small muted">Bučica: najveća težina</div>
        <Stepper value={s.dbMaxKg} onChange={(v) => up({ dbMaxKg: v })} min={2} max={40} label="kg" />
        <div className="small muted">Bučica: korak podešavanja</div>
        <Stepper value={s.dbStep} onChange={(v) => up({ dbStep: v })} step={0.5} min={0.5} max={5} label="kg" />
        <div className="small muted">Girja</div>
        <Stepper value={s.kbKg} onChange={(v) => up({ kbKg: v })} step={2} min={4} max={40} label="kg" />
        <div className="small muted">Šipka (s pločama)</div>
        <Stepper value={s.barKg} onChange={(v) => up({ barKg: v })} step={2.5} min={0} max={150} label="kg" />
      </div>

      <h2>⏱️ Timer</h2>
      <div className="card col">
        <div className="small muted">PAILs/RAILs — pasivno zadržavanje</div>
        <Stepper value={s.passiveSec} onChange={(v) => up({ passiveSec: v })} step={15} min={30} max={180} label="sekundi" />
        <div className="small muted">Odmor — glavne vježbe</div>
        <Stepper value={s.restMain} onChange={(v) => up({ restMain: v })} step={15} min={30} max={240} label="sekundi" />
        <div className="small muted">Odmor — pomoćne vježbe</div>
        <Stepper value={s.restAcc} onChange={(v) => up({ restAcc: v })} step={15} min={15} max={180} label="sekundi" />
        <div className="small muted">Treninga snage tjedno (cilj)</div>
        <Stepper value={s.weeklyTarget} onChange={(v) => up({ weeklyTarget: v })} min={1} max={5} label="puta" />
      </div>

      <h2>🔊 Zvuk i glas</h2>
      <div className="card">
        <Toggle on={s.voice} onChange={(v) => up({ voice: v })} label="Glasovne upute (hrvatski)" hint="Na iPhoneu: Postavke → Pristupačnost → Izgovoreni sadržaj → Glasovi → Hrvatski (preuzmi 'Lana' za bolji glas)" />
        <Toggle on={s.sound} onChange={(v) => up({ sound: v })} label="Zvučni signali" hint="Isključi tihi način (prekidač sa strane iPhonea) da čuješ" />
        <Toggle on={s.vibrate} onChange={(v) => up({ vibrate: v })} label="Vibracija" hint="Radi na Androidu; iPhone ne dopušta vibraciju iz web-aplikacija" />
        <button className="btn" style={{ marginTop: 10, width: '100%' }} onClick={async () => { unlockAudio(); await loadAudioCfg(); beepEnd(); setTimeout(() => speak('Bok! Ovako zvuče upute. Odmor devedeset sekundi.'), 500); }}>🔈 Testiraj zvuk i glas</button>
      </div>

      <h2>📅 Podsjetnici (kalendar)</h2>
      <div className="card col">
        <p className="small muted" style={{ margin: 0 }}>iPhone pouzdano podsjeća preko Kalendara. Postavi vremena pa izvezi plan za 14 dana — svaki događaj ima podsjetnik 5 min prije.</p>
        <div className="grid3">
          <label className="small">🌅 Jutro<input className="input" type="time" value={s.morningTime} onChange={(e) => up({ morningTime: e.target.value })} /></label>
          <label className="small">🏋️ Trening*<input className="input" type="time" value={s.trainTime} onChange={(e) => up({ trainTime: e.target.value })} /></label>
          <label className="small">🌙 Večer<input className="input" type="time" value={s.eveningTime} onChange={(e) => up({ eveningTime: e.target.value })} /></label>
        </div>
        <button className="btn" onClick={() => exportIcs()}>📅 Plan u kalendar</button>
        <p className="tiny" style={{ margin: 0 }}>*Trening se stavlja u slobodni termin iz kalendara; ovo vrijeme se koristi samo kad slobodnog termina nema. Nakon promjene kalendara izvezi ponovno (stari događaji se zamijene).</p>
      </div>

      <h2>💾 Podaci i backup</h2>
      <div className="card col">
        <div className="small">Zadnji backup: <b>{last}</b> · {usage}{persist !== null && <> · {persist ? '🔒 trajna pohrana' : '⚠️ pohrana nije trajna — instaliraj app na početni zaslon'}</>}</div>
        <button className="btn pri" onClick={async () => { if (await backupNow()) toast('Backup spremljen ✅'); }}>💾 Spremi backup (ZIP: podaci + snimke)</button>
        <p className="tiny" style={{ margin: 0 }}>Na iPhoneu odaberi <b>Spremi u Datoteke</b> → iCloud Drive. App te svaki tjedan sam podsjeti na početnom ekranu.</p>
        <button className="btn" onClick={() => fileRef.current?.click()}>📥 Vrati iz backupa</button>
        <input ref={fileRef} type="file" accept=".zip,application/zip" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
          if (!confirm('Ovo će ZAMIJENITI sve trenutne podatke podacima iz backupa. Nastaviti?')) return;
          try { await restoreBackup(f); toast('Vraćeno ✅'); setTimeout(() => location.reload(), 800); } catch (err) { alert('Greška: ' + err); }
        }} />
        <button className="btn" onClick={() => exportCsv()}>📊 Izvoz CSV</button>
      </div>

      <TabBarCard />

      <h2>📲 Instalacija na iPhone</h2>
      <div className="card small">
        <ol className="steps">
          <li>Otvori link aplikacije u <b>Safariju</b>.</li>
          <li>Tapni <b>Dijeli</b> (□↑) → <b>Dodaj na početni zaslon</b>.</li>
          <li>Pokreći s ikone <b>Forma</b> — radi bez interneta.</li>
        </ol>
        <p className="tiny">Ekran se tijekom treninga ne gasi (iOS 16.4+). Ako se ipak gasi: Postavke → Zaslon i svjetlina → Automatsko zaključavanje.</p>
      </div>

      <h2>⚠️ Opasna zona</h2>
      <button className="btn danger" style={{ width: '100%' }} onClick={async () => {
        if (!confirm('Obrisati SVE podatke (treninge, check-ine, snimke)?')) return;
        if (prompt('Upiši OBRIŠI za potvrdu') !== 'OBRIŠI') return;
        await db.delete(); location.hash = '/'; location.reload();
      }}>🗑 Obriši sve podatke</button>
      <p className="tiny" style={{ textAlign: 'center', marginTop: 16 }}>Forma v1 · sve lokalno na uređaju · ne zamjenjuje liječnika/fizioterapeuta</p>
    </div>
  );
}

function ThemeCard() {
  const [t, setT] = useState(getTheme());
  return (
    <div className="card">
      <Toggle on={t === 'light'} onChange={(v) => { const n = v ? 'light' : 'dark'; setTheme(n); setT(n); }} label="☀️ Svijetla tema" hint="Isključeno = tamna tema" />
    </div>
  );
}

function TabBarCard() {
  const [pad, setPad] = useState(getTbPad());
  const [info, setInfo] = useState('');
  useEffect(() => setInfo(viewportInfo()), [pad]);
  return (
    <>
      <h2>📱 Donji izbornik</h2>
      <div className="card small">
        <p>Razmak ispod izbornika (na iPhoneu s početnog zaslona). Manje = izbornik niže.</p>
        <Stepper value={pad} min={0} max={40} step={2} label="px" onChange={(v) => { setPad(v); setTbPad(v); }} />
        <p className="tiny muted">{info}</p>
      </div>
    </>
  );
}
