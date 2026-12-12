import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLanguage, explicitLanguage } from '../public/js/locale-match.mjs';
const cases = [
  [['en-GB','cs-CZ'],'en'], [['cs-CZ','en'],'cs'], [['de-DE','cs'],'cs'],
  [['zh-CN'],'zh-Hans'], [['zh-SG'],'zh-Hans'], [['zh'],'zh-Hans'],
  [['zh-TW'],'zh-Hant'], [['zh-HK'],'zh-Hant'], [['zh-MO'],'zh-Hant'],
  [['zh-Hans-TW'],'zh-Hans'], [['zh-Hant-CN'],'zh-Hant'], [['cmn-TW'],'zh-Hant'],
  [['fr-FR'],'en'], [[], 'en'], [['bad_!','cs'],'cs']
];
for(const [tags, expected] of cases) test(JSON.stringify(tags),()=>assert.equal(matchLanguage(tags), expected));
test('Explicit URL is validated case-insensitively',()=>{
  assert.equal(explicitLanguage('ZH-hant'),'zh-Hant');
  assert.equal(explicitLanguage('en'),'en');
  assert.equal(explicitLanguage('cs-CZ'),undefined);
  assert.equal(explicitLanguage(null),undefined);
});
