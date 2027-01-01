const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const en = require('../package.nls.json');
const zh = require('../package.nls.zh-cn.json');
const bundle = require('../l10n/bundle.l10n.zh-cn.json');

test('manifest translations cover all references and preserve refresh command', () => {
  const keys = [...JSON.stringify(require('../package.json')).matchAll(/%(\w+)%/g)].map(m => m[1]);
  for (const messages of [en, zh]) {
    assert.deepEqual(Object.keys(messages).sort(), [...keys].sort());
    assert.match(messages.welcome, /\(command:worktreeChanges\.refresh\)/);
  }
});

test('Chinese runtime messages preserve all placeholders', () => {
  const code = fs.readFileSync(require.resolve('../extension'), 'utf8');
  const messages = [...code.matchAll(/v\.l10n\.t\('([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(new Set(Object.keys(bundle)), new Set(messages));
  const slots = s => (s.match(/\{\d+\}/g) || []).sort();
  for (const [key, value] of Object.entries(bundle)) {
    assert.ok(value.trim());
    assert.deepEqual(slots(value), slots(key));
  }
});
