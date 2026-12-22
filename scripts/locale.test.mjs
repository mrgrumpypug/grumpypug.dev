import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLanguage, explicitLanguage } from '../public/js/locale-match.mjs';
const cases = [
  [['en-GB','cs-CZ'],'en'], [['cs-CZ','en'],'cs'], [['de-DE','cs'],'de'],
  [['zh-CN'],'zh-Hans'], [['zh-SG'],'zh-Hans'], [['zh'],'zh-Hans'],
  [['zh-TW'],'zh-Hant'], [['zh-HK'],'zh-Hant'], [['zh-MO'],'zh-Hant'],
  [['zh-Hans-TW'],'zh-Hans'], [['zh-Hant-CN'],'zh-Hant'], [['cmn-TW'],'zh-Hant'],
  [['fr-FR'],'fr'], [[], 'en'], [['bad_!','cs'],'cs']
];
for(const [tags, expected] of cases) test(JSON.stringify(tags),()=>assert.equal(matchLanguage(tags), expected));
test('Explicit URL is validated case-insensitively',()=>{
  assert.equal(explicitLanguage('ZH-hant'),'zh-Hant');
  assert.equal(explicitLanguage('en'),'en');
  assert.equal(explicitLanguage('cs-CZ'),undefined);
  assert.equal(explicitLanguage(null),undefined);
});

import { savedLanguage, saveLanguage, preferredLanguage } from '../public/js/language-preference.mjs';

test('language storage is optional and limited to supported codes', t => {
  const page = {cookie: 'other=abc; gp_language=de'};
  for (const [key, value] of Object.entries({
    document: page,
    location: {hostname: 'genie3d.grumpypug.dev'},
    navigator: {languages: ['es', 'fr-CA', 'en']}
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {configurable: true, value});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  assert.equal(preferredLanguage(), 'de');
  assert.equal(page.cookie, 'other=abc; gp_language=de');
  page.cookie = 'gp_language=unsupported';
  assert.equal(preferredLanguage(), 'fr');
  for (const hostname of ['genie3d.grumpypug.dev', 'grumpypug.dev']) {
    location.hostname = hostname;
    saveLanguage('en');
    assert.equal(page.cookie, 'gp_language=en; Path=/; Max-Age=15552000; SameSite=Lax; Secure; Domain=grumpypug.dev');
    assert.equal(preferredLanguage(), 'en');
    saveLanguage(undefined);
    assert.match(page.cookie, /Max-Age=0;.*Domain=grumpypug\.dev$/);
    assert.equal(savedLanguage(), undefined);
  }
  location.hostname = 'preview.pages.dev';
  saveLanguage('cs');
  assert.doesNotMatch(page.cookie, /Domain=/);
  Object.defineProperty(page, 'cookie', {
    get() { throw new Error('Storage disabled'); },
    set() { throw new Error('Storage disabled'); }
  });
  assert.doesNotThrow(() => saveLanguage('de'));
  assert.equal(preferredLanguage(), 'fr');
});
