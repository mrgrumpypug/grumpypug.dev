import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { text } from 'node:stream/consumers';

// Pass a reviewed list of public English strings on stdin, one per line.
// Example: node scripts/translate-messages.mjs translations < new-public-copy.txt
const [directory] = process.argv.slice(2);
const apiKey = process.env.DEEPL_API_KEY;
if (!directory || !apiKey) throw new Error('Provide a catalog directory and set DEEPL_API_KEY for this optional translation step.');
const endpoint = apiKey.endsWith(':fx') ? 'https://api-free.deepl.com/v2/translate' : 'https://api.deepl.com/v2/translate';
const subjects = [...new Set((await text(process.stdin)).split(/\r?\n/).map(line => line.trim()).filter(Boolean))];
const targets = { cs: 'CS', 'zh-Hans': 'ZH-HANS', 'zh-Hant': 'ZH-HANT' };
const updates = [];

for (const [locale, target] of Object.entries(targets)) {
  const file = path.join(directory, `${locale}.json`);
  const catalog = JSON.parse(await readFile(file, 'utf8'));
  // Preserve reviewed translations and leave interpolation tokens for an editor.
  const missing = subjects.filter(subject => !Object.hasOwn(catalog, subject) && !/[{}]/.test(subject));
  for (let offset = 0; offset < missing.length; offset += 25) {
    const batch = missing.slice(offset, offset + 25);
    const body = JSON.stringify({ text: batch, source_lang: 'EN', target_lang: target });
    if (Buffer.byteLength(body) >= 128 * 1024) throw new Error('Translation batch is too large. Split long passages before sending.');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`DeepL returned HTTP ${response.status} for ${locale}.`);
    const { translations } = await response.json();
    if (!Array.isArray(translations) || translations.length !== batch.length || !translations.every(item => typeof item.text === 'string' && item.text.trim())) {
      throw new Error(`DeepL returned incomplete translations for ${locale}.`);
    }
    for (const [index, item] of translations.entries()) {
      Object.defineProperty(catalog, batch[index], { value: item.text, enumerable: true });
    }
  }
  if (missing.length) updates.push([file, JSON.stringify(catalog, null, 2) + '\n']);
}
for (const [file, contents] of updates) await writeFile(file, contents);
