const test = require('node:test');
const assert = require('node:assert');
const { LANGS, KEYS, RAW, detect } = require('../src/i18n.js');
const { STAGES } = require('../src/world.js');

test('20 言語すべての文言がそろっている', () => {
  assert.equal(Object.keys(LANGS).length, 20);
  for (const [k, row] of Object.entries(RAW)) {
    assert.equal(row.length, KEYS.length, k);
    assert.ok(row.every(s => s && s.trim()), k);
    for (const key of ['stage', 'shareClear', 'shareFail']) assert.ok(LANGS[k][key].includes('{n}'), `${k}.${key}`);
    assert.equal(LANGS[k].names.length, STAGES.length, k);
    assert.ok(LANGS[k].names.every(Boolean), k);
    assert.ok(LANGS[k].shareClear.includes('{p}'), k);
  }
});
test('端末の言語から選ぶ', () => {
  assert.equal(detect(['pt-BR']), 'pt');
  assert.equal(detect(['zh-TW']), 'zh-Hant');
  assert.equal(detect(['nl', 'fr-CA']), 'fr');
  assert.equal(detect(['nl']), 'en');
});
