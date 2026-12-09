/** Namirnice: vrijednosti na 100 g (p = protein g, f = vlakna g, k = kcal). Okvirne vrijednosti (USDA / hrvatske tablice). */
export type FoodCat = 'protein' | 'mlijecno' | 'mahunarke' | 'zitarice' | 'povrce' | 'voce' | 'orasasto' | 'ostalo';
export interface Food { id: string; n: string; c: FoodCat; p: number; f: number; k: number; g: number; u: string; e: string }

export const CAT_LABEL: Record<FoodCat, string> = {
  protein: '🥩 Meso, riba, jaja', mlijecno: '🥛 Mliječno', mahunarke: '🫘 Mahunarke', zitarice: '🌾 Žitarice i krumpir',
  povrce: '🥕 Povrće', voce: '🍎 Voće', orasasto: '🥜 Orašasto i sjemenke', ostalo: '🫙 Ostalo',
};

const F = (id: string, n: string, c: FoodCat, p: number, f: number, k: number, g: number, u: string, e: string): Food => ({ id, n, c, p, f, k, g, u, e });

export const FOODS: Food[] = [
  // protein
  F('jaje', 'Jaje', 'protein', 12.6, 0, 143, 55, '1 kom', '🥚'),
  F('bjelanjak', 'Bjelanjak', 'protein', 10.9, 0, 52, 33, '1 kom', '🥚'),
  F('piletina', 'Pileća prsa (pečena)', 'protein', 31, 0, 165, 150, 'dlan', '🍗'),
  F('pil_batak', 'Piletina batak/zabatak', 'protein', 26, 0, 210, 150, 'dlan', '🍗'),
  F('puretina', 'Puretina (pečena)', 'protein', 29, 0, 140, 150, 'dlan', '🦃'),
  F('junetina', 'Junetina mljevena (pečena)', 'protein', 26, 0, 250, 120, 'dlan', '🥩'),
  F('junetina_k', 'Junetina komad (kuhana/pečena)', 'protein', 30, 0, 200, 150, 'dlan', '🥩'),
  F('svinjetina', 'Svinjetina but/kare', 'protein', 27, 0, 200, 150, 'dlan', '🥩'),
  F('losos', 'Losos', 'protein', 22, 0, 208, 150, 'dlan', '🐟'),
  F('oslic', 'Oslić / bijela riba', 'protein', 18, 0, 90, 180, 'dlan', '🐟'),
  F('orada', 'Orada / brancin', 'protein', 20, 0, 120, 200, '1 riba', '🐟'),
  F('srdele', 'Srdele / inćuni (svježi)', 'protein', 25, 0, 200, 150, 'tanjur', '🐟'),
  F('skusa', 'Skuša', 'protein', 19, 0, 262, 150, 'dlan', '🐟'),
  F('tuna_k', 'Tuna iz konzerve', 'protein', 26, 0, 116, 80, '1 konzerva', '🥫'),
  F('lignje', 'Lignje', 'protein', 16, 0, 92, 150, 'tanjur', '🦑'),
  F('skampi', 'Škampi / kozice', 'protein', 24, 0, 99, 120, 'šaka', '🦐'),
  F('pursut', 'Pršut', 'protein', 26, 0, 250, 30, '3 šnite', '🥓'),
  F('sunka', 'Pileća/pureća šunka', 'protein', 18, 0, 110, 50, '3 šnite', '🥓'),
  F('tofu', 'Tofu', 'protein', 12, 2, 120, 150, 'dlan', '⬜'),
  // mliječno
  F('skyr', 'Skyr', 'mlijecno', 11, 0, 63, 250, '1 čaša', '🥛'),
  F('grcki', 'Grčki jogurt 2 %', 'mlijecno', 10, 0, 73, 200, '1 čaša', '🥛'),
  F('jogurt', 'Jogurt obični', 'mlijecno', 3.5, 0, 61, 250, '1 čaša', '🥛'),
  F('kefir', 'Kefir', 'mlijecno', 3.3, 0, 55, 250, '1 čaša', '🥛'),
  F('mlijeko', 'Mlijeko', 'mlijecno', 3.3, 0, 60, 250, '1 čaša', '🥛'),
  F('svjezi_sir', 'Svježi kravlji sir', 'mlijecno', 12, 0, 100, 200, 'pola posude', '🧀'),
  F('cottage', 'Zrnati sir (cottage)', 'mlijecno', 11, 0, 98, 200, '1 posuda', '🧀'),
  F('gauda', 'Gauda / tvrdi sir', 'mlijecno', 25, 0, 356, 30, '2 šnite', '🧀'),
  F('mozzarella', 'Mozzarella', 'mlijecno', 22, 0, 280, 60, 'pola kugle', '🧀'),
  F('feta', 'Feta / bijeli sir', 'mlijecno', 14, 0, 264, 50, 'šaka', '🧀'),
  F('whey', 'Protein u prahu (whey)', 'mlijecno', 78, 1, 380, 30, '1 mjerica', '🥄'),
  // mahunarke
  F('grah', 'Grah (kuhani)', 'mahunarke', 8.7, 6.4, 127, 200, 'šalica', '🫘'),
  F('slanutak', 'Slanutak (kuhani)', 'mahunarke', 8.9, 7.6, 164, 150, 'šalica', '🫘'),
  F('leca', 'Leća (kuhana)', 'mahunarke', 9, 7.9, 116, 200, 'šalica', '🫘'),
  F('grasak', 'Grašak', 'mahunarke', 5.4, 5.7, 81, 150, 'šalica', '🟢'),
  F('mahune', 'Mahune (zelene)', 'mahunarke', 1.8, 2.7, 31, 200, 'tanjur', '🫛'),
  F('edamame', 'Edamame', 'mahunarke', 11, 5.2, 121, 120, 'šalica', '🫛'),
  F('humus', 'Humus', 'mahunarke', 8, 6, 170, 60, '3 žlice', '🥣'),
  // žitarice
  F('zob', 'Zobene pahuljice', 'zitarice', 13, 10, 380, 60, 'šaka (suho)', '🌾'),
  F('kruh_int', 'Integralni kruh', 'zitarice', 9, 7, 250, 60, '2 šnite', '🍞'),
  F('kruh_raz', 'Raženi kruh', 'zitarice', 8.5, 6, 259, 60, '2 šnite', '🍞'),
  F('kruh_bij', 'Bijeli kruh', 'zitarice', 8, 2.7, 265, 60, '2 šnite', '🍞'),
  F('tortilja', 'Integralna tortilja', 'zitarice', 9, 6, 290, 60, '1 kom', '🌯'),
  F('tjest_int', 'Integralna tjestenina (kuhana)', 'zitarice', 5.5, 4.5, 150, 200, 'tanjur', '🍝'),
  F('tjestenina', 'Tjestenina (kuhana)', 'zitarice', 5.8, 1.8, 158, 200, 'tanjur', '🍝'),
  F('riza', 'Riža bijela (kuhana)', 'zitarice', 2.7, 0.4, 130, 180, 'šalica', '🍚'),
  F('riza_s', 'Smeđa riža (kuhana)', 'zitarice', 2.6, 1.8, 123, 180, 'šalica', '🍚'),
  F('kvinoja', 'Kvinoja (kuhana)', 'zitarice', 4.4, 2.8, 120, 180, 'šalica', '🍚'),
  F('heljda', 'Heljda (kuhana)', 'zitarice', 3.4, 2.7, 92, 180, 'šalica', '🍚'),
  F('krumpir', 'Krumpir (kuhani/pečeni)', 'zitarice', 2, 1.8, 87, 200, '2 srednja', '🥔'),
  F('batat', 'Batat', 'zitarice', 1.6, 3, 90, 200, '1 srednji', '🍠'),
  F('palenta', 'Palenta (kuhana)', 'zitarice', 1.7, 1, 70, 250, 'tanjur', '🌽'),
  // povrće
  F('cvjetaca', 'Cvjetača', 'povrce', 1.9, 2, 25, 200, 'tanjur', '🥦'),
  F('brokula', 'Brokula', 'povrce', 2.8, 2.6, 34, 200, 'tanjur', '🥦'),
  F('kelj_p', 'Kelj pupčar', 'povrce', 3.4, 3.8, 43, 150, 'šalica', '🥬'),
  F('blitva', 'Blitva', 'povrce', 1.8, 1.6, 19, 250, 'tanjur', '🥬'),
  F('spinat', 'Špinat', 'povrce', 2.9, 2.2, 23, 100, '2 šake', '🥬'),
  F('kupus', 'Kupus', 'povrce', 1.3, 2.5, 25, 150, 'šalica', '🥬'),
  F('kiseli_kupus', 'Kiseli kupus', 'povrce', 0.9, 2.9, 19, 150, 'šalica', '🥬'),
  F('mrkva', 'Mrkva', 'povrce', 0.9, 2.8, 41, 100, '1 veća', '🥕'),
  F('paprika', 'Paprika', 'povrce', 1, 2.1, 31, 120, '1 kom', '🫑'),
  F('rajcica', 'Rajčica / pasata', 'povrce', 0.9, 1.2, 18, 150, '1 veća', '🍅'),
  F('krastavac', 'Krastavac', 'povrce', 0.7, 0.5, 15, 150, 'pola', '🥒'),
  F('salata', 'Zelena salata / rukola', 'povrce', 1.4, 1.3, 15, 80, 'zdjelica', '🥗'),
  F('tikvica', 'Tikvica', 'povrce', 1.2, 1, 17, 200, '1 kom', '🥒'),
  F('patlidzan', 'Patlidžan', 'povrce', 1, 3, 25, 200, '1 manji', '🍆'),
  F('gljive', 'Gljive', 'povrce', 3.1, 1, 22, 100, 'šaka', '🍄'),
  F('luk', 'Luk', 'povrce', 1.1, 1.7, 40, 60, '½ glavice', '🧅'),
  F('cikla', 'Cikla', 'povrce', 1.6, 2.8, 43, 100, '1 kom', '🟣'),
  F('avokado', 'Avokado', 'povrce', 2, 6.7, 160, 70, 'pola', '🥑'),
  F('masline', 'Masline', 'povrce', 0.8, 3.2, 115, 30, '8 kom', '🫒'),
  // voće
  F('jabuka', 'Jabuka', 'voce', 0.3, 2.4, 52, 180, '1 kom', '🍎'),
  F('kruska', 'Kruška', 'voce', 0.4, 3.1, 57, 180, '1 kom', '🍐'),
  F('banana', 'Banana', 'voce', 1.1, 2.6, 89, 120, '1 kom', '🍌'),
  F('narancia', 'Naranča / mandarine', 'voce', 0.9, 2.4, 47, 150, '1 kom', '🍊'),
  F('kivi', 'Kivi', 'voce', 1.1, 3, 61, 140, '2 kom', '🥝'),
  F('borovnice', 'Borovnice', 'voce', 0.7, 2.4, 57, 100, 'šaka', '🫐'),
  F('maline', 'Maline (i smrznute)', 'voce', 1.2, 6.5, 52, 100, 'šaka', '🍓'),
  F('jagode', 'Jagode', 'voce', 0.7, 2, 32, 150, 'zdjelica', '🍓'),
  F('smokve_s', 'Suhe smokve', 'voce', 3.3, 9.8, 249, 40, '2 kom', '🟤'),
  F('sljive_s', 'Suhe šljive', 'voce', 2.2, 7.1, 240, 40, '4 kom', '🟤'),
  // orašasto
  F('bademi', 'Bademi', 'orasasto', 21, 12.5, 579, 30, 'šaka', '🌰'),
  F('orasi', 'Orasi', 'orasasto', 15, 6.7, 654, 30, 'šaka', '🌰'),
  F('ljesnjaci', 'Lješnjaci', 'orasasto', 15, 9.7, 628, 30, 'šaka', '🌰'),
  F('chia', 'Chia sjemenke', 'orasasto', 17, 34, 486, 15, '1 žlica', '⚫'),
  F('lan', 'Laneno sjeme (mljeveno)', 'orasasto', 18, 27, 534, 10, '1 žlica', '🟫'),
  F('bundeva_s', 'Sjemenke bundeve', 'orasasto', 30, 6, 559, 30, 'šaka', '🎃'),
  F('kikiriki_m', 'Maslac od kikirikija', 'orasasto', 25, 6, 588, 20, '1 žlica', '🥜'),
  // ostalo
  F('maslinovo', 'Maslinovo ulje', 'ostalo', 0, 0, 884, 10, '1 žlica', '🫒'),
  F('cokolada', 'Tamna čokolada 85 %', 'ostalo', 10, 11, 600, 20, '2 kockice', '🍫'),
  F('med', 'Med', 'ostalo', 0.3, 0, 304, 15, '1 žličica', '🍯'),
  F('kava_ml', 'Kava s mlijekom', 'ostalo', 1.5, 0, 30, 150, '1 šalica', '☕'),
];

export const FOOD: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

/** Prijedlozi obroka: [id namirnice, grami]. Protein u prahu samo u zobenoj kaši. */
export interface Idea { id: string; t: string; e: string; when: string; items: [string, number][]; how: string }
export const IDEAS: Idea[] = [
  { id: 'kasa', t: 'Zobena kaša s proteinom', e: '🥣', when: 'prvi obrok', items: [['zob', 60], ['whey', 30], ['mlijeko', 250], ['borovnice', 100], ['lan', 10]], how: 'Zob skuhaj u mlijeku 3 min, makni s vatre, umiješaj protein (da se ne zgruša), na vrh borovnice i lan.' },
  { id: 'kasa_mal', t: 'Kaša s malinama i chiom', e: '🥣', when: 'prvi obrok', items: [['zob', 50], ['whey', 30], ['mlijeko', 200], ['maline', 120], ['chia', 15]], how: 'Kao gore; smrznute maline ubaci odmah da se otope. Može i preko noći u frižideru (overnight).' },
  { id: 'kajgana', t: 'Kajgana sa špinatom i paprikom', e: '🍳', when: 'prvi obrok', items: [['jaje', 165], ['spinat', 60], ['paprika', 80], ['kruh_int', 60]], how: '3 jaja, špinat i paprika na tavi 5 min. Uz 2 šnite integralnog kruha.' },
  { id: 'skyr', t: 'Skyr zdjela s malinama i orasima', e: '🥛', when: 'međuobrok', items: [['skyr', 250], ['maline', 100], ['chia', 15], ['orasi', 15]], how: 'Sve u zdjelu. 2 minute posla, 30+ g proteina.' },
  { id: 'jog_jab', t: 'Grčki jogurt, jabuka i bademi', e: '🍎', when: 'međuobrok', items: [['grcki', 200], ['jabuka', 180], ['bademi', 20]], how: 'Jabuku nasjeckaj u jogurt, pospi bademe i cimet.' },
  { id: 'kefir', t: 'Kefir, banana i chia (prekid posta)', e: '🥤', when: 'prvi obrok', items: [['kefir', 300], ['banana', 120], ['chia', 10]], how: 'Lagano za želudac nakon posta. Može i izblendano.' },
  { id: 'sir_kruh', t: 'Svježi sir, raženi kruh i rajčica', e: '🧀', when: 'međuobrok', items: [['svjezi_sir', 200], ['kruh_raz', 60], ['rajcica', 150]], how: 'Klasika za smjenu — spakiraj u kutiju.' },
  { id: 'pil_batat', t: 'Piletina, batat i salata', e: '🍗', when: 'glavni obrok', items: [['piletina', 180], ['batat', 200], ['salata', 80], ['maslinovo', 10]], how: 'Batat u kockama u pećnicu 25 min na 200 °C, piletinu na tavu. Salata s maslinovim.' },
  { id: 'grah', t: 'Grah varivo s junetinom', e: '🍲', when: 'glavni obrok', items: [['grah', 250], ['junetina', 100], ['mrkva', 80], ['luk', 50]], how: 'Skuhaj veću količinu za 3 dana. Rekorder za vlakna.' },
  { id: 'leca', t: 'Leća varivo + raženi kruh', e: '🍲', when: 'glavni obrok', items: [['leca', 250], ['mrkva', 80], ['luk', 40], ['kruh_raz', 60], ['jaje', 55]], how: 'Leća ne treba namakanje — 25 min kuhanja. Ubaci kuhano jaje za protein.' },
  { id: 'srdele', t: 'Srdele, blitva i krumpir', e: '🐟', when: 'glavni obrok', items: [['srdele', 200], ['blitva', 250], ['krumpir', 200], ['maslinovo', 10]], how: 'Srdele na gradele ili u pećnicu, blitva s krumpirom i maslinovim. Omega-3 za oporavak.' },
  { id: 'oslic', t: 'Oslić na lešo s blitvom', e: '🐟', when: 'glavni obrok', items: [['oslic', 200], ['blitva', 250], ['krumpir', 200], ['maslinovo', 10]], how: 'Lagano i puno proteina — dobro navečer prije noćne.' },
  { id: 'losos', t: 'Losos, kvinoja i cvjetača', e: '🍣', when: 'glavni obrok', items: [['losos', 150], ['kvinoja', 180], ['cvjetaca', 200]], how: 'Losos i cvjetača zajedno u pećnicu 18 min na 200 °C.' },
  { id: 'bolonjez', t: 'Integralna tjestenina bolonjez', e: '🍝', when: 'glavni obrok', items: [['tjest_int', 200], ['junetina', 120], ['rajcica', 150], ['mrkva', 50]], how: 'Mljeveno meso, naribana mrkva i pasata — umak za 2 dana.' },
  { id: 'wrap', t: 'Wrap s piletinom i grahom', e: '🌯', when: 'glavni obrok', items: [['tortilja', 70], ['piletina', 120], ['grah', 100], ['salata', 40], ['paprika', 60]], how: 'Brzo za van / na posao. Grah iz konzerve isperi.' },
  { id: 'puretina', t: 'Puretina, heljda i kiseli kupus', e: '🦃', when: 'glavni obrok', items: [['puretina', 150], ['heljda', 180], ['kiseli_kupus', 150]], how: 'Kiseli kupus = vlakna + probiotik. Heljda se kuha 15 min.' },
  { id: 'slanutak', t: 'Salata sa slanutkom i fetom', e: '🥗', when: 'glavni obrok', items: [['slanutak', 200], ['rajcica', 150], ['krastavac', 100], ['feta', 50], ['maslinovo', 10]], how: 'Hladno, može u kutiju za smjenu.' },
  { id: 'omlet', t: 'Omlet s gljivama i sirom', e: '🍳', when: 'glavni obrok', items: [['jaje', 165], ['gljive', 100], ['gauda', 30], ['salata', 100], ['kruh_int', 60]], how: '10 minuta. Salata sa strane.' },
  { id: 'tofu', t: 'Tofu i edamame s rižom i povrćem', e: '🥢', when: 'glavni obrok', items: [['tofu', 150], ['edamame', 100], ['riza_s', 150], ['paprika', 80], ['kupus', 100]], how: 'Sve na wok/tavu, soja umak, sezam.' },
  { id: 'humus', t: 'Humus, mrkva i tortilja', e: '🥕', when: 'međuobrok', items: [['humus', 80], ['mrkva', 100], ['tortilja', 60], ['sunka', 50]], how: 'Snack za smjenu.' },
  { id: 'posljednji', t: 'Zadnji obrok prije posta: zrnati sir + orasi + kruška', e: '🌙', when: 'zadnji obrok', items: [['cottage', 200], ['orasi', 20], ['kruska', 180]], how: 'Sporo probavljivi protein i vlakna — lakše izdržiš post.' },
];

export const ideaTotals = (it: Idea) => it.items.reduce((a, [id, g]) => { const f = FOOD[id]; return f ? { p: a.p + f.p * g / 100, f: a.f + f.f * g / 100, k: a.k + f.k * g / 100 } : a; }, { p: 0, f: 0, k: 0 });
