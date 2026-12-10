import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { db, getKv, getSettings, saveSettings, type CalEvent, type EatAdj, type Media } from '../db';
import { eatWindow, nutriSchedule, shortNote, targets, waterTarget } from '../engine/nutrition';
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
    add(date, m0, m0 + 6, '🌅 Jutro u krevetu (6 min)', 'Otvori Forma app → Danas.', 'morning');
    if (p.main) {
      const t = TPL[p.main.key];
      const need = estimateMin(adapt(t, { variant: 'full', energy: 3 }), s);
      const match = (evm[date] ?? []).find((e) => e.type === 'utakmica');
      const slot = t.key === 'MATCH_PRE' && match ? [toMin(match.start) - 45] : suggestSlot(date, evm, s, need);
      const a = slot ? slot[0] : toMin(s.trainTime);
      add(date, a, a + need, `${t.emoji} ${t.title}`, `${p.reasons.join(' ')}\nKad: ${p.main.when}`, 'main');
    }
    const ev0 = toMin(s.sleep ?? s.eveningTime) - 30;
    add(date, ev0, ev0 + 6, '🌙 Večer u krevetu (6 min)', 'Leptir, figura 4, rotacija, noge uza zid.', 'evening');
  }
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forma//HR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Forma trening', ...ev, 'END:VCALENDAR'].join('\r\n');
  await shareOrDownload(new Blob([ics], { type: 'text/calendar' }), `forma-plan-${today()}.ics`);
}

/** Podsjetnici za prehranu za idućih 7 dana (prozor jela, vlakna + voda, zadnji obrok). Svi s prefiksom [Forma]. */
export function buildNutriIcs(s: Awaited<ReturnType<typeof getSettings>>, evm: Record<string, CalEvent[]>, adj: EatAdj, from: string, days = 7): string {
  const T = targets(s);
  const ev: string[] = [];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const at = (date: string, m: number) => { const dd = addDays(date, Math.floor(m / 1440)); return `${dd.replace(/-/g, '')}T${fromMin(((m % 1440) + 1440) % 1440).replace(':', '')}00`; };
  const esc = (x: string) => x.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);
  const add = (date: string, m: number, title: string, desc: string, id: string) => {
    const t = `[Forma] ${title}`;
    ev.push(['BEGIN:VEVENT', `UID:forma-nutri-${id}-${date}@forma`, `DTSTAMP:${stamp}`, `DTSTART:${at(date, m)}`, `DTEND:${at(date, m + 10)}`, `SUMMARY:${esc(t)}`, `DESCRIPTION:${esc(desc)}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  };
  const G = waterTarget(s);
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    const w = eatWindow(date, evm, s, adj);
    const sch = nutriSchedule(w, s, T);
    const win = `${fromMin(w.start % 1440)}–${fromMin(w.end % 1440)}`;
    add(date, w.start, `🍽️ Prozor za jelo ${win}${w.short ? ' · skraćeni post' : ''}`, `${w.why}${w.short ? `\n⚠️ ${shortNote(w)}` : ''}\nPrvi obrok: 30–40 g proteina + vlakna. Cilj danas: ${T.p} g proteina, ${T.f} g vlakana.`, 'open');
    sch.fiber.slice(0, 2).forEach((p, k) => {
      const wp = sch.water.filter((x) => x.at <= p.at).pop();
      add(date, p.at, `🌾 Vlakna ~${p.cum} g · 💧 voda ${wp ? wp.cum : 2}/${G} čaša`, `Do sada bi trebao imati oko ${p.cum} g vlakana (grah, leća, maline, chia, raženi kruh) i popiti ${wp ? wp.cum : 2} čaše vode.`, `fib${k}`);
    });
    add(date, w.end - 30, `⏳ Zadnji obrok — prozor se zatvara u ${fromMin(w.end % 1440)}`, `Sporo probavljivi protein + vlakna (npr. zrnati sir, orasi, kruška). Poslije: voda, crna kava, čaj.`, 'close');
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Forma//HR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Forma prehrana', ...ev, 'END:VCALENDAR'].join('\r\n');
}
export async function exportNutriIcs() {
  const s = await getSettings();
  const from = today(); const to = addDays(from, 7);
  const evArr = await db.events.where('date').between(addDays(from, -1), to, true, true).toArray();
  const evm: Record<string, CalEvent[]> = {};
  for (const e of evArr) (evm[e.date] ??= []).push(e);
  const adj = await getKv<EatAdj>('eatAdj', {});
  await shareOrDownload(new Blob([buildNutriIcs(s, evm, adj, from)], { type: 'text/calendar' }), `forma-prehrana-${from}.ics`);
}
