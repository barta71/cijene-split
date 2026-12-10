import type { CheckIn, DayPlan, DayType, SessionLog, Settings } from '../db';
import { OPT_DESC, quickFor, rotationFor, splitAddon, TPL, upperFor } from '../data/sessions';
import { addDays, diffDays } from '../lib/util';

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
/** Ručni izbor treninga snage na Danas: svaka opcija ima kratko „zašto / kada“. */
export interface Option { key: string; why: string; rec?: boolean; avoid?: boolean }
export interface Plan {
  options: Option[];
  main: Block | null; mainAlt: string[]; reasons: string[]; blocks: Block[]; warnings: string[]; score: number | null; trainHint?: string;
}

export function plan(date: string, days: Record<string, DayPlan>, checkin: CheckIn | null | undefined, logs: SessionLog[], s: Settings, slotIn?: string): Plan {
  let slot = slotIn;
  // Opcije po fazi: Hibrid (A, B, Gornji AB, Brzi AB), Krugovi (A, B, C, gornji, Brzi krug), S opremom (A, B, C, Gornji + trup, Brza snaga).
  const ROT = rotationFor(s.phase);
  const G = upperFor(s.phase);
  const Q = quickFor(s.phase);
  const rotTxt = ROT.map((k) => TPL[k].short.replace(/^(Trening|Krug|Snaga) /, '')).join(' → ');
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
  const lastDays = strength.find((l) => l.date < date) ? diffDays(date, strength.find((l) => l.date < date)!.date) : 99;

  const work = d === 'smjena' || d === 'teska';
  const legsTight = !!checkin && checkin.legs >= 4;
  let main: Block | null = null;
  let mainAlt: string[] = [];

  if (checkin?.redFlag) {
    warnings.push('Prijavio si trnce/slabost u ruci ili jaku bol u vratu. Danas BEZ treninga — samo disanje. Ako ne prolazi ili se pogoršava, javi se liječniku/fizioterapeutu.');
    return { main: { key: 'NECK', when: 'kad ti paše', note: 'Samo ako je bez boli' }, mainAlt: [], reasons: ['Sigurnost vrata na prvom mjestu.'], blocks: [{ key: 'R_EVENING', when: 'večer' }], warnings, score, options: [] };
  }

  // Prijedlog strogo po redu (npr. A → B → Gornji AB → A…): kad odradiš jedan, sutra je sljedeći.
  // Dan s poslom, utakmica, umor… ne mijenjaju prijedlog — samo se ispišu kao napomena; sve ostalo biraš sam.
  const doneRot = logs.find((l) => l.date === date && ROT.includes(splitAddon(l.key).base) && l.kind === 'snaga');
  if (doneRot) {
    main = null;
    reasons.push(`${TPL[splitAddon(doneRot.key).base].short} je danas odrađen ✓ — sutra na redu: ${TPL[nextKey].short}.`);
  } else {
    main = { key: nextKey, when: trainWhen(shift) };
    mainAlt = [G, Q];
    reasons.push(`${TPL[nextKey].short} je na redu (${rotTxt}).`);
    if (lastRot) reasons.push(`Zadnji je bio ${TPL[splitAddon(lastRot.key).base].short} (${lastDays === 0 ? 'danas' : `prije ${diffDays(date, lastRot.date)} ${diffDays(date, lastRot.date) === 1 ? 'dan' : 'dana'}`}).`);
    if (work) reasons.push(`Dan s poslom — ako fali vremena, odaberi ${TPL[Q].short}.`);
    else if (d === 'utakmica' || tom === 'utakmica' || legsTight) reasons.push(`Noge čuvaj (${d === 'utakmica' ? 'utakmica danas' : tom === 'utakmica' ? 'utakmica sutra' : 'zategnute'}) — po želji ${TPL[G].short}.`);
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

  // ---- 4 opcije: Trening A / Trening B / Gornji AB / Brzi AB • 25 min, svaka sa smislenim „zašto“ ----
  const options: Option[] = [];
  {
    const legsNo = legsTight || tom === 'utakmica' || d === 'utakmica' || yest === 'utakmica';
    const legsWhy = d === 'utakmica' ? 'danas je utakmica' : tom === 'utakmica' ? 'sutra je utakmica — noge čuvaj' : yest === 'utakmica' ? 'jučer utakmica — noge se oporavljaju' : 'noge su zategnute';
    const lastAgo = lastRot ? diffDays(date, lastRot.date) : null;
    const ago = (n: number | null) => (n === null ? '' : n === 0 ? ' (danas)' : ` (prije ${n} ${n === 1 ? 'dan' : 'dana'})`);
    const rotWhy = (k: string) => {
      if (k === nextKey) return lastRot ? `Na redu — zadnji je bio ${TPL[splitAddon(lastRot.key).base].short}${ago(lastAgo)}.` : `Na redu — početak rotacije ${rotTxt}.`;
      if (lastRot && splitAddon(lastRot.key).base === k) return `Bio je zadnji${ago(lastAgo)} — idući put.`;
      return `Po redu: ${rotTxt}.`;
    };
    for (const k of ROT.filter((k) => k !== G)) options.push({ key: k, why: `${OPT_DESC[k] ?? ''} ${rotWhy(k)}${legsNo ? ` Pazi: ${legsWhy}.` : ''}` });
    options.push({ key: G, why: 'Gornji dio tijela i core, noge odmaraju. ' + (legsNo ? `Dobar izbor danas: ${legsWhy}.` : ROT.includes(G) ? rotWhy(G) : 'Kad su noge umorne od smjene ili nogometa.') });
    options.push({ key: Q, why: work ? `Radni dan: skraćena verzija, gotovo za 25 min${shift === 'jutro' ? ' — poslije smjene i obroka' : shift === 'popodne' ? ' — ujutro prije smjene' : ''}.` : 'Skraćena verzija za dane kad si na poslu ili imaš samo 25 min.' });
    if (training && main) options.forEach((o) => { o.rec = o.key === main!.key; });
    if (!options.some((o) => o.rec)) options.forEach((o) => { o.rec = o.key === nextKey; }); // odrađeno danas → označi sutrašnji
    options.sort((a, b) => Number(!!b.rec) - Number(!!a.rec) || Number(!!a.avoid) - Number(!!b.avoid));
  }
  return { options, main, mainAlt: mainAlt.filter((k) => k !== main?.key), reasons, blocks: blocks.filter((b) => b.key !== main?.key), warnings, score, trainHint };
}

function whenByShift(shift: DayPlan['shift']) {
  if (shift === 'jutro') return 'poslije smjene (nakon obroka)';
  if (shift === 'popodne') return 'prije smjene, ujutro';
  return 'kad ti paše';
}
