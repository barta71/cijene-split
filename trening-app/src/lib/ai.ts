import { FOOD, FOODS } from '../data/foods';
import type { MealItem } from '../db';
import { itemFrom, r1 } from '../engine/nutrition';

/** Smanji sliku: za AI (do 1024 px, base64) i minijaturu za dnevnik. */
export async function prepPhoto(file: Blob): Promise<{ b64: string; thumb: string }> {
  const bmp = await createImageBitmap(file);
  const draw = (max: number, q: number) => {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  };
  const big = draw(1024, 0.8);
  return { b64: big.slice(big.indexOf(',') + 1), thumb: draw(420, 0.7) };
}

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          food_id: { type: 'string' },
          grams: { type: 'number' },
          protein_g: { type: 'number' },
          fiber_g: { type: 'number' },
          kcal: { type: 'number' },
        },
        required: ['name', 'food_id', 'grams', 'protein_g', 'fiber_g', 'kcal'],
        additionalProperties: false,
      },
    },
    comment: { type: 'string' },
  },
  required: ['items', 'comment'],
  additionalProperties: false,
};

export class AiError extends Error {}

/** Prepoznaj obrok sa slike pomoću Claude API-ja (korisnikov vlastiti ključ, poziv ide izravno s uređaja). */
export async function recognizeMeal(apiKey: string, b64: string): Promise<{ items: MealItem[]; comment: string }> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const list = FOODS.map((f) => `${f.id}=${f.n}`).join('; ');
  const prompt = `Na slici je obrok. Prepoznaj svaku namirnicu i procijeni količinu u gramima (koliko je stvarno na tanjuru, gotovo/kuhano stanje). Za svaku daj protein, vlakna i kcal za tu količinu.
Ako namirnica odgovara nekoj s ovog popisa, upiši njen food_id, inače food_id ostavi prazan "": ${list}
Imena piši na hrvatskom, kratko. U "comment" jednom rečenicom na hrvatskom reci koliko je obrok dobar za cilj (protein i vlakna, skidanje masti uz gradnju mišića) i što bi mu dodao. Ako na slici nema hrane, vrati prazan popis i to napiši u comment.`;
  let msg: any;
  try {
    msg = await (client.beta.messages.create as any)({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
        { type: 'text', text: prompt },
      ] }],
    });
  } catch (e: any) {
    if (e instanceof Anthropic.AuthenticationError) throw new AiError('API ključ nije ispravan. Provjeri ga u Prehrana → ⚙️ Ciljevi.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new AiError('Ključ nema dozvolu (provjeri kredit na console.anthropic.com).');
    if (e instanceof Anthropic.RateLimitError) throw new AiError('Previše zahtjeva — pokušaj za minutu.');
    if (e instanceof Anthropic.APIConnectionError) throw new AiError('Nema interneta — obrok spremi ručno, slika ostaje.');
    if (e instanceof Anthropic.APIError) throw new AiError(`Greška servisa (${e.status ?? '?'}). Pokušaj ponovno ili unesi ručno.`);
    throw new AiError(String(e?.message ?? e));
  }
  if (msg.stop_reason === 'refusal') throw new AiError('Slika nije obrađena. Unesi obrok ručno.');
  const txt = (msg.content as any[]).filter((b) => b.type === 'text').map((b) => b.text).join('');
  let data: { items: any[]; comment: string };
  try { data = JSON.parse(txt); } catch { throw new AiError('Odgovor nije čitljiv — pokušaj ponovno.'); }
  const items: MealItem[] = (data.items ?? []).filter((x) => x && x.grams > 0).map((x) => {
    const f = FOOD[x.food_id];
    if (f) return { ...itemFrom(f, Math.round(x.grams)), n: f.n };
    return { n: String(x.name), g: Math.round(x.grams), p: r1(+x.protein_g || 0), f: r1(+x.fiber_g || 0), k: Math.round(+x.kcal || 0) };
  });
  return { items, comment: String(data.comment ?? '') };
}
