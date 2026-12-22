import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse, serialize } from 'parse5';

const output = 'dist';
const locales = ['en', 'cs', 'fr', 'de', 'zh-Hans', 'zh-Hant'];
const ignored = new Set(['script', 'style', 'svg', 'code', 'pre', 'astro-island']);
const translatedAttributes = new Set(['aria-label', 'alt', 'placeholder', 'title']);
const normalize = value => value.trim().replace(/\s+/g, ' ');

async function pages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const items = await Promise.all(entries.map(item => {
    const file = path.join(directory, item.name);
    if (item.isDirectory()) {
      if (directory === output && locales.some(locale => locale.toLowerCase() === item.name)) return [];
      return pages(file);
    }
    return item.name === 'index.html' ? [file] : [];
  }));
  return items.flat();
}

const files = await pages(output);
const routes = new Set(files.map(file => '/' + path.relative(output, file).replace(/index\.html$/, '')));
const segments = new Set();
const prefix = locale => '/' + locale.toLowerCase();
const localizeRoute = (value, locale) => {
  const [pathname] = value.split(/[?#]/, 1);
  return routes.has(pathname) ? prefix(locale) + value : value;
};

function transform(document, locale, messages) {
  const lookup = key => Object.hasOwn(messages, key) ? messages[key] : key;
  function translate(raw) {
    const key = normalize(raw);
    if (!key || !/[a-zA-Z]{2}/.test(key)) return raw;
    segments.add(key);
    let value = lookup(key);
    if (value === key) {
      value = key.split(/( · | \/ )/).map(lookup).join('');
      if (key.startsWith('PDF of ')) value = `${lookup('PDF')} · ${lookup(key.slice(7))}`;
    }
    return value === key ? raw : raw.replace(/\S(?:[\s\S]*\S)?/, () => value);
  }
  function visit(node) {
    if (node.nodeName === '#text') {
      const translated = translate(node.value);
      if (translated === node.value && locale !== 'en' && node.parentNode?.tagName === 'p'
        && node.parentNode.childNodes.length === 1 && !node.parentNode.attrs.some(attr => attr.name === 'lang')
        && normalize(translated).split(' ').length > 5) {
        node.parentNode.attrs.push({ name: 'lang', value: 'en' });
      }
      node.value = translated;
      return;
    }
    if (ignored.has(node.tagName)) return;
    const attr = name => node.attrs?.find(attribute => attribute.name === name);
    if (node.tagName === 'html') attr('lang').value = locale;
    if (locale !== 'en' && node.tagName === 'time' && /^\d{4}-\d{2}-\d{2}T/.test(attr('datetime')?.value || '')) {
      const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(attr('datetime').value));
      const text = node.childNodes.find(child => child.nodeName === '#text');
      if (text) text.value = text.value.replace(/(Created |Updated )?\d{2} [A-Za-z]{3} \d{4}/, (_, label) => label ? lookup(label.trim()) + ' ' + date : date);
    }
    if (locale !== 'en' && attr('data-notes')) {
      const notes = JSON.parse(attr('data-notes').value);
      for (const note of notes) {
        note.text += ' ' + note.keywords.map(lookup).join(' ').toLowerCase();
        delete note.keywords;
      }
      attr('data-notes').value = JSON.stringify(notes);
    }
    for (const name of ['data-theme-dark', 'data-theme-light', 'data-copied', 'data-copy-selected', 'data-copy-label', 'data-note-count', 'data-filter-month-label', 'data-remove-filter', 'data-tag-labels']) {
      const attribute = attr(name);
      if (!attribute) continue;
      if (name === 'data-tag-labels') attribute.value = JSON.stringify(JSON.parse(attribute.value).map(lookup));
      else attribute.value = translate(attribute.value);
    }
    for (const attribute of node.attrs ?? []) {
      if (translatedAttributes.has(attribute.name)) attribute.value = translate(attribute.value);
    }
    if (node.tagName === 'meta') {
      const content = attr('content');
      if (content && (attr('name')?.value === 'description' || /^og:(title|description)$/.test(attr('property')?.value ?? ''))) {
        content.value = translate(content.value);
      }
      if (content && attr('http-equiv')?.value === 'refresh') {
        content.value = content.value.replace(/(url=)(.*)/i, (_, key, url) => key + localizeRoute(url, locale));
      }
    }
    for (const attribute of [attr('href'), attr('action'), attr('data-wiki-index')]) {
      if (!attribute || attr('data-language') || !['a', 'form', 'aside'].includes(node.tagName)) continue;
      if (attribute.value.startsWith('https://genie3d.grumpypug.dev/')) {
        const url = new URL(attribute.value);
        url.searchParams.set('lang', locale);
        attribute.value = url.href;
      }
      else attribute.value = localizeRoute(attribute.value, locale);
    }
    if (attr('translate')?.value === 'no') {
      if (node.tagName === 'ul') for (const child of node.childNodes ?? []) {
        if (child.attrs?.some(attr => attr.name === 'data-language-controls')) visit(child);
        const link = child.childNodes?.find(item => item.tagName === 'a');
        const language = link?.attrs.find(item => item.name === 'data-language')?.value;
        if (!language) continue;
        link.attrs = link.attrs.filter(item => item.name !== 'aria-current');
        if (language === locale) {
          link.attrs.push({ name: 'aria-current', value: 'true' });
          const summary = node.parentNode.childNodes.find(item => item.tagName === 'summary');
          const trigger = summary?.childNodes.find(item => item.attrs?.some(attribute => attribute.name === 'data-language-trigger'));
          if (trigger) trigger.childNodes[0].value = link.childNodes[0].value;
        }
      }
      return;
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(document);
}

const jsonScan = process.argv.includes('--segments-json');
const scan = jsonScan || process.argv.includes('--segments');
const catalogs = scan ? {} : Object.fromEntries(await Promise.all(locales.slice(1).map(async locale => [
  locale, JSON.parse(await readFile(new URL(`../translations/${locale}.json`, import.meta.url), 'utf8')),
])));
for (const file of files) {
  const source = await readFile(file, 'utf8');
  if (scan) {
    transform(parse(source), 'en', {});
    continue;
  }
  for (const locale of locales) {
    const document = parse(source);
    transform(document, locale, catalogs[locale] ?? {});
    const destination = path.join(output, prefix(locale), path.relative(output, file));
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, serialize(document));
  }
}
if (scan) process.stdout.write(jsonScan ? JSON.stringify([...segments].sort(), null, 2) + '\n' : [...segments].join('\n') + '\n');
