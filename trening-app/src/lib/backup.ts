import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { db, getSettings, saveSettings, type CalEvent, type Media } from '../db';
import { effectiveDays, freeSlots, fromMin, suggestSlot, toMin } from '../engine/calendar';
import { adapt, estimateMin } from '../engine/build';
import { EX } from '../data/exercises';
import { TPL } from '../data/sessions';
import { plan } from '../engine/planner';
import { addDays, today } from './util';

/** Podijeli datoteku (iPhone: "Spremi u Datoteke"/iCloud) ili je preuzmi. */
export async function shareOrDownload(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
  const nav = navigator as any;
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return true; } catch (e: any) { if (e?.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

const ext = (mime: string) => (mime.includes('png') ? 'png' : mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : mime.includes('quicktime') ? 'mov' : mime.includes('mp4') ? 'mp4' : mime.includes('webm') ? 'webm' : 'bin');

export async function buildBackup(): Promise<Blob> {
  const [kv, days, checkins, logs, exstate, media, events] = await Promise.all([db.kv.toArray(), db.days.toArray(), db.checkins.toArray(), db.logs.toArray(), db.exstate.toArray(), db.media.toArray(), db.events.toArray()]);
  const meals = await db.meals.toArray();
  const files: Record<string, Uint8Array> = {};
  const mediaMeta = [] as Omit<Media, 'blob'>[];
  for (const m of media) {
    const { blob, ...rest } = m;
    files[`media/${m.id}.${ext(m.mime)}`] = new Uint8Array(await blob.arrayBuffer());
    mediaMeta.push(rest);
  }
  const data = { app: 'forma', version: 3, exported: new Date().toISOString(), kv: kv.filter((k) => k.key !== 'runner').map((k) => (k.key === 'settings' ? { ...k, value: Object.fromEntries(Object.entries(k.value as object).filter(([x]) => x !== 'aiKey')) } : k)), days, events, meals, checkins, logs, exstate, media: mediaMeta };
  files['data.json'] = strToU8(JSON.stringify(data));
  files['treninzi.csv'] = strToU8(await buildCsv());
  const zip = zipSync(files, { level: 0 });
  return new Blob([zip as BlobPart], { type: 'application/zip' });
}

export async function backupNow() {
  const blob = await buildBackup();
  const ok = await shareOrDownload(blob, `forma-backup-${today()}.zip`);
  if (ok) await saveSettings({ lastBackup: Date.now() });
  return ok;
}

export async function restoreBackup(file: File) {
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  if (!files['data.json']) throw new Error('Ovo nije Forma backup (nema data.json).');
  const data = JSON.parse(strFromU8(files['data.json']));
  await db.transaction('rw', [db.kv, db.days, db.checkins, db.logs, db.exstate, db.media, db.events, db.meals], async () => {
    await Promise.all([db.kv.clear(), db.days.clear(), db.checkins.clear(), db.logs.clear(), db.exstate.clear(), db.media.clear(), db.events.clear(), db.meals.clear()]);
    if (data.meals) await db.meals.bulkPut(data.meals);
    if (data.events) await db.events.bulkPut(data.events);
    await db.kv.bulkPut(data.kv); await db.days.bulkPut(data.days); await db.checkins.bulkPut(data.checkins);
    await db.logs.bulkPut(data.logs); await db.exstate.bulkPut(data.exstate);
    for (const m of data.media as Omit<Media, 'blob'>[]) {
      const f = files[`media/${m.id}.${ext(m.mime)}`];
      if (f) await db.media.put({ ...m, blob: new Blob([f as BlobPart], { type: m.mime }) });
    }
  });
}

export async function buildCsv() {
  const logs = await db.logs.orderBy('date').toArray();
  const rows = [['datum', 'trening', 'vjezba', 'serija', 'strana', 'ponavljanja', 'kg', 'RIR', 'sekunde', 'trajanje_min', 'osjecaj']];
  for (const l of logs) {
    if (!l.sets.length) rows.push([l.date, l.title, '', '', '', '', '', '', '', String(Math.round(l.durationSec / 60)), String(l.feel ?? '')]);
    for (const s of l.sets) rows.push([l.date, l.title, EX[s.exId]?.name ?? s.exId, String(s.set), s.side ?? '', String(s.reps ?? ''), String(s.kg ?? ''), String(s.rir ?? ''), String(s.sec ?? ''), String(Math.round(l.durationSec / 60)), String(l.feel ?? '')]);
  }
  return '\ufeff' + rows.map((r) => r.map((c) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\n');
}

export async function exportCsv() {
  await shareOrDownload(new Blob([await buildCsv()], { type: 'text/csv' }), `forma-treninzi-${today()}.csv`);
}

/** Kalendar za idućih 14 dana s podsjetnicima (radi na iPhoneu: otvori → Dodaj sve). */
export async function exportIcs() {
  const s = await getSettings();
  const from = today(); const to = addDays(from, 13);
  const daysArr = await db.days.toArray();
  const manual = Object.fromEntries(daysArr.map((d) => [d.date, d]));
  const evArr = await db.events.where('date').between(addDays(from, -1), to, true, true).toArray();
  const evm: Record<string, CalEvent[]> = {};
  for (const e of evArr) (evm[e.date] ??= []).push(e);
  const days = effectiveDays(addDays(from, -8), addDays(to, 1), evm, manual);
  const logs = await db.logs.toArray();
  const ev: string[] = [];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const dt = (date: string, hm: string) => `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`;
  const add = (date: string, a: number, b: number, title: string, desc: string, id: string) => {
    const endDate = b >= 1440 ? addDays(date, 1) : date;
    ev.push(['BEGIN:VEVENT', `UID:${id}-${date}@forma`, `DTSTAMP:${stamp}`, `DTSTART:${dt(date, fromMin(a))}`, `DTEND:${dt(endDate, fromMin(b % 1440))}`, `SUMMARY:${title}`, `DESCRIPTION:${desc.replace(/\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c)}`, 'BEGIN:VALARM', 'TRIGGER:-PT5M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  };
  for (let i = 0; i < 14; i++) {
    const date = addDays(from, i);
    const p = plan(date, days, null, logs, s);
    const free = freeSlots(date, evm, s);
    const m0 = free[0]?.[0] ?? toMin(s.morningTime);
    add(date, m0, m0 + 6, '🌅 Jutarnji reset (5 min)', 'Otvori Forma app → Danas.', 'morning');
    if (p.main) {
      const t = TPL[p.main.key];
      const need = estimateMin(adapt(t, { variant: 'full', energy: 3 }), s);
      const match = (evm[date] ?? []).find((e) => e.type === 'utakmica');
      const slot = t.key === 'MATCH_PRE' && match ? [toMin(match.start) - 45] : suggestSlot(date, evm, s, need);
      const a = slot ? slot[0] : toMin(s.trainTime);
      add(date, a, a + need, `${t.emoji} ${t.title}`, `${p.reasons.join(' ')}\nKad: ${p.main.when}`, 'main');
    }
    const ev0 = toMin(s.sleep ?? s.eveningTime) - 30;
    add(date, ev0, ev0 + 6, '🌙 Večernje gašenje (5 min)', 'Disanje i opuštanje prije spavanja.', 'evening');
  }
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forma//HR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Forma trening', ...ev, 'END:VCALENDAR'].join('\r\n');
  await shareOrDownload(new Blob([ics], { type: 'text/calendar' }), `forma-plan-${today()}.ics`);
}
