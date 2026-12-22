import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { locales } from '../public/js/locale-match.mjs';

const read = async path => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
const catalogs = new Map();
for (const locale of locales.filter(code => code !== 'en')) {
  catalogs.set(locale, await read(`translations/${locale}.json`));
}
const keys = new Set([...catalogs.values()].flatMap(Object.keys));
const tokens = text => (text.match(/\{\w+\}/g) ?? []).sort();
function checkWording(locale, value) {
  if (locale === 'cs') assert.doesNotMatch(value, /3D\s+s[íi]ť|3D\s+sít|třidesít/iu);
  if (locale === 'de') assert.doesNotMatch(value, /3D-Netz|Zwischenmesh/i);
}
for (const [locale, catalog] of catalogs) {
  for (const key of keys) {
    const value = catalog[key];
    assert.ok(typeof value === 'string' && value.trim(), `Missing ${locale} translation for ${key}`);
    assert.deepEqual(tokens(value), tokens(key), `Check placeholders in ${locale} for ${key}`);
    checkWording(locale, value);
  }
}
console.log(`Checked ${keys.size} messages across ${catalogs.size} languages.`);
