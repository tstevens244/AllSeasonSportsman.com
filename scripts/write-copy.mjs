// Writes site-side product copy with Claude for products that don't have any yet.
// Output: data/copy/<SKU>.json  { sku, description, bullets[], metaDescription, fits[], keywords[] }
// Review and edit these files freely: the build uses them as-is, and this script never
// overwrites an existing file (delete one to regenerate it).
//
// Usage:  ANTHROPIC_API_KEY=... npm run copy -- --limit 25
//         (or sign in once with `ant auth login` instead of setting a key)
// Cost guide: roughly 1 cent per product with Claude Opus 5.5. Start with --limit.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema';

const ROOT = new URL('..', import.meta.url);
const COPY_DIR = new URL('data/copy/', ROOT);
const args = process.argv.slice(2);
const limit = Number(args[args.indexOf('--limit') + 1]) || Infinity;

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['description', 'bullets', 'metaDescription', 'fits', 'keywords'],
  properties: {
    description: { type: 'string', description: '2-4 plain sentences for the product page.' },
    bullets: { type: 'array', items: { type: 'string' }, description: '3-5 short factual bullets.' },
    metaDescription: { type: 'string', description: 'Under 155 characters, for Google results.' },
    fits: { type: 'array', items: { type: 'string' }, description: 'Gun makes/models this part fits, only if stated or certain. Empty if unsure.' },
    keywords: { type: 'array', items: { type: 'string' }, description: 'Other words a buyer might search: part nicknames, alternate spellings.' },
  },
};

const SYSTEM = `You write product copy for All Season Sportsman, a small shop selling replacement gun parts, reloading supplies and hunting gear.
Customers usually have a broken part and want the right replacement fast and cheap. Write plainly, like a knowledgeable counter clerk. No hype, no superlatives, no exclamation marks.
Only state facts supported by the product data or that are certain for that exact part. Never invent specs, compatibility, materials or measurements. If fitment is not clear, leave "fits" empty.
If the item is used, say it is a used part. Do not give legal advice.`;

async function main() {
  const live = new URL('data/products.json', ROOT);
  const src = existsSync(live) ? live : new URL('data/sample-products.json', ROOT);
  const products = JSON.parse(await readFile(src, 'utf8'));
  await mkdir(COPY_DIR, { recursive: true });
  const todo = products.filter((p) => !existsSync(new URL(`${encodeURIComponent(p.sku)}.json`, COPY_DIR))).slice(0, limit);
  console.log(`${todo.length} products need copy`);

  const client = new Anthropic();
  let done = 0;
  for (const p of todo) {
    const facts = {
      name: p.name, sku: p.sku, brand: p.brand, category: p.category_name, condition: p.condition,
      condition_note: p.condition_note, description: p.description, features: p.features, attributes: p.custom_attributes,
    };
    try {
      const res = await client.messages.parse({
        model: 'claude-opus-5-5',
        max_tokens: 4000,
        system: SYSTEM,
        output_config: { effort: 'medium', format: jsonSchemaOutputFormat(schema) },
        messages: [{ role: 'user', content: `Write copy for this product. Data from our inventory system:\n${JSON.stringify(facts, null, 2)}` }],
      });
      if (res.stop_reason === 'refusal' || !res.parsed_output) {
        console.warn(`Skipped ${p.sku} (${res.stop_reason}). Write its copy by hand.`);
        continue;
      }
      const out = { sku: p.sku, ...res.parsed_output, generatedBy: 'claude-opus-5-5', generatedAt: new Date().toISOString(), reviewed: false };
      await writeFile(new URL(`${encodeURIComponent(p.sku)}.json`, COPY_DIR), JSON.stringify(out, null, 2) + '\n');
      done++;
      console.log(`[${done}/${todo.length}] ${p.sku}`);
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError) {
        console.error('Not signed in to the Claude API. Run `ant auth login` or set ANTHROPIC_API_KEY.');
        process.exit(1);
      }
      if (err instanceof Anthropic.RateLimitError) {
        console.error('Rate limited. Stopping; run again later to continue where it left off.');
        break;
      }
      console.error(`Failed ${p.sku}: ${err.message}`);
    }
  }
}

main();
