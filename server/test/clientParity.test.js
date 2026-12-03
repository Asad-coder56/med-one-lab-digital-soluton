import assert from 'node:assert/strict';
import test from 'node:test';
import translations from '../../client/src/i18n/translations.js';

const OPTIONAL_EN_OVERRIDES = new Set(['labAddressLocalized', 'labTaglineLocalized']);

test('client EN and UR translations maintain complete key parity with valid strings', () => {
  const enKeys = Object.keys(translations.en);
  const urKeys = Object.keys(translations.ur);

  const missingInUr = enKeys.filter((k) => !(k in translations.ur));
  const missingInEn = urKeys.filter((k) => !(k in translations.en));

  assert.deepEqual(missingInUr, [], `Missing UR keys: ${missingInUr.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Missing EN keys: ${missingInEn.join(', ')}`);
  assert.ok(enKeys.length >= 180, 'Expected full translation dictionary');

  for (const key of enKeys) {
    assert.equal(typeof translations.en[key], 'string', `Non-string EN value for ${key}`);
    assert.equal(typeof translations.ur[key], 'string', `Non-string UR value for ${key}`);
    if (!OPTIONAL_EN_OVERRIDES.has(key)) {
      assert.ok(translations.en[key].length > 0, `Empty EN translation for ${key}`);
    }
    assert.ok(translations.ur[key].length > 0, `Empty UR translation for ${key}`);
  }
});
