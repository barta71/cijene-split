import { useState } from 'react';
import { Figure } from '../anim/figure';
import { EX } from '../data/exercises';
import { saveSettings, DEFAULT_SETTINGS } from '../db';
import { Stepper, go } from '../components/ui';

export function Welcome({ onDone }: { onDone: () => void }) {
  const [db, setDb] = useState(DEFAULT_SETTINGS.dbMaxKg);
  const [kb, setKb] = useState(DEFAULT_SETTINGS.kbKg);
  const [bar, setBar] = useState(DEFAULT_SETTINGS.barKg);
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
  const finish = async () => {
    await saveSettings({ dbMaxKg: db, kbKg: kb, barKg: bar, onboarded: true });
    onDone(); go('/raspored');
  };
  return (
    <div>
      <Figure spec={EX.kb_swing.anim} className="fig" />
      <h1 style={{ marginTop: 12 }}>Forma 👋</h1>
      <p className="muted">Tvoj osobni trener za kratke, fokusirane treninge, mobilnost i oporavak. Sve ostaje na tvom mobitelu, bez prijave i interneta.</p>

      {!standalone && (
        <div className="card hero">
          <h3>1. Instaliraj na početni zaslon (iPhone)</h3>
          <ol className="steps">
            <li>Ova stranica mora biti otvorena u <b>Safariju</b>.</li>
            <li>Dolje tapni <b>Dijeli</b> (kvadrat sa strelicom ↑).</li>
            <li>Odaberi <b>Dodaj na početni zaslon</b> → <b>Dodaj</b>.</li>
            <li>Otvaraj app s ikone <b>Forma</b>. Tako radi offline, preko cijelog ekrana, i iPhone neće brisati podatke.</li>
          </ol>
          <p className="tiny">Ako si već instalirao, samo nastavi.</p>
        </div>
      )}

      <div className="card">
        <h3>{standalone ? '1.' : '2.'} Tvoja oprema (možeš promijeniti kasnije)</h3>
        <p className="small muted">Bučica (podesiva), najveća težina:</p>
        <Stepper value={db} onChange={setDb} step={1} min={2} max={40} label="kg bučica max" />
        <p className="small muted">Girja:</p>
        <Stepper value={kb} onChange={setKb} step={2} min={4} max={32} label="kg girja" />
        <p className="small muted">Šipka s klupe (sa svim pločama koje imaš):</p>
        <Stepper value={bar} onChange={setBar} step={2.5} min={0} max={100} label="kg šipka" />
        <p className="tiny" style={{ marginTop: 8 }}>Uz to računam: klupa, prostirka, žuta traka, roler. Podrum: bez skakanja preko prepreka, sve na mjestu.</p>
      </div>

      <div className="card warn">
        <h3>🛟 Vrat (disk)</h3>
        <p className="small">Program nema teret na vratu ni ramenima (nema čučnja sa šipkom, potiska iznad glave ni slijeganja). Kod svake vježbe piše na što paziti za vrat. Ako se javi <b>trnac, utrnulost ili slabost u ruci</b>, check-in će ti zaustaviti trening.</p>
      </div>

      <button className="btn pri big" onClick={finish}>Spremi i unesi raspored smjena →</button>
      <p className="tiny" style={{ textAlign: 'center', marginTop: 10 }}>Napomena: app ne zamjenjuje liječnika ni fizioterapeuta.</p>
    </div>
  );
}
