import type { CheckIn, DayPlan, DayType, SessionLog, Settings } from '../db';
import { rotationFor, splitAddon, TPL, upperFor } from '../data/sessions';
import { addDays, diffDays, mondayOf } from '../lib/util';

export const DAY_LABEL: Record<DayType, string> = {
  slobodan: 'Slobodan', smjena: 'Smjena', teska: 'Teška smjena', utakmica: 'Utakmica', ekipa: 'Termin', odmor: 'Odmor',
};
export const DAY_EMOJI: Record<DayType, string> = { slobodan: '🟢', smjena: '🟡', teska: '🟠', utakmica: '⚽', ekipa: '🏓', odmor: '💤' };

export function readiness(c?: CheckIn | null): number | null {
  if (!c) return null;
  const sleep = Math.min(1, Math.max(0, (c.sleepH - 4) / 4)) * 0.5 + ((c.sleepQ - 1) / 4) * 0.5;
  const v = 0.25 * sleep + 0.25 * ((c.energy - 1) / 4) + 0.15 * (1 - (c.legs - 1) / 4) + 0.1 * (1 - (c.sore - 1) / 4) + 0.1 * (1 - (c.stress - 1) / 4) + 0.15 * (1 - c.neck / 4);
  return Math.round(v * 100);
}

export interface Block { key: string; when: string; optional?: boolean; note?: string }
export interface Plan {
  main: Block | null; mainAlt: string[]; reasons: string[]; blocks: Block[]; warnings: string[]; score: number | null; trainHint?: string;
}

export function plan(date: string, days: Record<string, DayPlan>, checkin: CheckIn | null | undefined, logs: SessionLog[], s: Settings, slotIn?: string): Plan {
  let slot = slotIn;
  const ROT = rotationFor(s.phase);
  const G = upperFor(s.phase);
  const lastMob = logs.filter((l) => (l.key === 'MOB' || l.key === 'HIPS') && l.date <= date).sort((a, b) => b.ts - a.ts)[0];
  const MOBK = lastMob?.key === 'HIPS' ? 'MOB' : 'HIPS';
  const trainWhen = (sh: DayPlan['shift']) => slot ?? whenByShift(sh);
  const d = days[date]?.type ?? 'slobodan';
  const shift = days[date]?.shift ?? null;
  const yest = days[addDays(date, -1)]?.type;
  const tom = days[addDays(date, 1)]?.type;
  const score = readiness(checkin);
  const reasons: string[] = [];
  const warnings: string[] = [];
  const blocks: Block[] = [];

  const strength = logs.filter((l) => l.kind === 'snaga' && l.date <= date).sort((a, b) => b.ts - a.ts);
  const lastRot = strength.find((l) => ROT.includes(splitAddon(l.key).base));
  const nextKey = lastRot ? ROT[(ROT.indexOf(splitAddon(lastRot.key).base) + 1) % ROT.length] : ROT[0];
  const doneToday = logs.some((l) => l.date === date && l.kind === 'snaga');
  const weekCount = strength.filter((l) => l.date >= mondayOf(date) && l.date < date).length;
  const lastDays = strength.find((l) => l.date < date) ? diffDays(date, strength.find((l) => l.date < date)!.date) : 99;

  let main: Block | null = null;
  let mainAlt: string[] = [];

  if (checkin?.redFlag) {
    warnings.push('Prijavio si trnce/slabost u ruci ili jaku bol u vratu. Danas BEZ treninga — samo disanje. Ako ne prolazi ili se pogoršava, javi se liječniku/fizioterapeutu.');
    return { main: { key: 'NECK', when: 'kad ti paše', note: 'Samo ako je bez boli' }, mainAlt: [], reasons: ['Sigurnost vrata na prvom mjestu.'], blocks: [{ key: 'R_EVENING', when: 'večer' }], warnings, score };
  }

  if (d === 'utakmica') {
    main = { key: 'MATCH_PRE', when: '30–45 min prije utakmice' };
    slot = undefined;
    blocks.push({ key: 'MATCH_POST', when: 'poslije utakmice' });
    reasons.push('Dan utakmice: bez snage, samo aktivacija i oporavak.');
  } else if (yest === 'utakmica') {
    main = { key: 'MATCH_POST', when: 'bilo kada' };
    mainAlt = [MOBK];
    reasons.push('Dan poslije utakmice: oporavak i lagana mobilnost.');
  } else if (d === 'odmor') {
    main = { key: MOBK, when: 'kad ti paše', optional: true };
    reasons.push('Planirani odmor — po želji lagana mobilnost.');
  } else if (doneToday) {
    main = null;
    reasons.push('Trening snage za danas je odrađen. 💪 Ostali su samo reseti.');
  } else if (score !== null && score < 40) {
    main = { key: MOBK, when: 'kad ti paše' };
    mainAlt = ['R_SHIFT', G];
    reasons.push(`Spremnost ${score}% — danas oporavak umjesto snage. Napredak dolazi iz oporavka.`);
  } else if (checkin && checkin.legs >= 4) {
    main = { key: G, when: trainWhen(shift), note: 'Noge odmaraju' };
    mainAlt = [MOBK, 'R_SHIFT'];
    reasons.push('Noge su zategnute — danas gornji dio, noge odmaraju.');
  } else if (tom === 'utakmica') {
    main = { key: G, when: trainWhen(shift), note: 'Bez opterećenja nogu' };
    mainAlt = [MOBK];
    reasons.push('Sutra je utakmica: samo gornji dio i trup, noge ostaju svježe.');
  } else if (d === 'teska' || d === 'ekipa') {
    const ok = score === null || score >= 65;
    main = ok ? { key: G, when: trainWhen(shift), note: 'Noge odmaraju' } : { key: 'R_SHIFT', when: 'poslije smjene' };
    mainAlt = ok ? [MOBK, nextKey] : [G, MOBK];
    reasons.push(d === 'teska' ? 'Teška smjena na nogama: noge ne opterećujemo dodatno.' : 'Trening ekipe danas: dodatna snaga samo za gornji dio.');
  } else if (weekCount >= s.weeklyTarget) {
    main = { key: MOBK, when: 'kad ti paše' };
    mainAlt = [nextKey];
    reasons.push(`Tjedni cilj snage (${s.weeklyTarget}×) je ispunjen — mobilnost/oporavak.`);
  } else if (lastDays < 2) {
    main = { key: MOBK, when: 'kad ti paše' };
    mainAlt = [nextKey, G];
    reasons.push('Snaga je bila jučer — danas mobilnost da tijelo nadoknadi.');
  } else {
    main = { key: nextKey, when: trainWhen(shift) };
    mainAlt = [G, MOBK];
    reasons.push(`${TPL[nextKey].short} je na redu (${ROT.map((k) => TPL[k].short.replace('Trening ', '')).join(' → ')}).`);
    if (d === 'smjena') reasons.push('Dan sa smjenom: ako fali vremena, odaberi "Kratka" (~25 min).');
    if (lastDays < 99) reasons.push(`Zadnja snaga prije ${lastDays} ${lastDays === 1 ? 'dan' : 'dana'}.`);
  }
  if (score !== null) reasons.push(`Spremnost: ${score}%.`);

  // dnevni reseti prema rasporedu
  const training = main && TPL[main.key]?.kind === 'snaga';
  blocks.unshift({ key: 'R_MORNING', when: shift === 'jutro' ? 'prije smjene (skraćeno)' : 'ujutro', optional: !!training && shift !== 'popodne', note: training ? 'Zagrijavanje treninga ionako sadrži CARs i disanje' : undefined });
  if (d === 'smjena' || d === 'teska') blocks.push({ key: 'R_SHIFT', when: 'odmah poslije smjene' });
  if (checkin && checkin.neck >= 2) {
    blocks.push({ key: 'NECK', when: 'bilo kada' });
    warnings.push('Vrat danas "javlja" — izbjegni sve što je neugodno, radi Njegu vrata.');
  }
  if (training) blocks.push({ key: 'STRETCH', when: 'odmah poslije treninga (toplo)', optional: true });
  blocks.push({ key: 'R_EVENING', when: 'prije spavanja' });
  const trainHint = training ? trainWhen(shift) : undefined;
  return { main, mainAlt: mainAlt.filter((k) => k !== main?.key), reasons, blocks: blocks.filter((b) => b.key !== main?.key), warnings, score, trainHint };
}

function whenByShift(shift: DayPlan['shift']) {
  if (shift === 'jutro') return 'poslije smjene (nakon obroka)';
  if (shift === 'popodne') return 'prije smjene, ujutro';
  return 'kad ti paše';
}
