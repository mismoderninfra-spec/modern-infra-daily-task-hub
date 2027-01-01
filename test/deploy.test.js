const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { accountOk, loginFileOk, problems } = require('../tools/guard');

const history = { 'Code.gs': ['var a = 2;\n', 'var a = 1;\n'], 'appsscript.json': ['{"timeZone":"Asia/Kolkata","webapp":{"access":"ANYONE_ANONYMOUS"}}'] };
const live = { 'Code.gs': 'var a = 1;\r\n', 'appsscript.json': '{\n "webapp": {"access": "ANYONE_ANONYMOUS"},\n "dependencies": {},\n "timeZone": "Asia/Kolkata"\n}' };

test('only the deploying account is accepted', () => {
  const hash = crypto.createHash('sha256').update('a@b.com').digest('hex');
  assert.ok(accountOk('A@B.com ', hash));
  assert.ok(!accountOk('other@b.com', hash));
  assert.ok(!accountOk(undefined, hash));
});

test('an older committed version in Apps Script is fine', () => {
  assert.deepStrictEqual(problems(live, history), []);
});

test('an editor-only change stops the deploy', () => {
  assert.strictEqual(problems({ ...live, 'Code.gs': 'var a = 99;' }, history).length, 1);
});

test('a changed web app access setting stops the deploy', () => {
  assert.strictEqual(problems({ ...live, 'appsscript.json': '{"timeZone":"Asia/Kolkata","webapp":{"access":"MYSELF"}}' }, history).length, 1);
});

test('an extra or missing file stops the deploy', () => {
  assert.strictEqual(problems({ ...live, 'Other.gs': 'x' }, history).length, 1);
  assert.strictEqual(problems({ 'appsscript.json': live['appsscript.json'] }, history).length, 1);
});

test('a partly pasted login file is rejected without being echoed', () => {
  assert.ok(loginFileOk('{"tokens":{}}'));
  ['abc123", "refresh_token": "x"}', '', '"abc"', 'null', '[1]'].forEach(bad => assert.strictEqual(loginFileOk(bad), false));
});
