const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const html = read('index.html'), sw = read('sw.js');
const v = sw.match(/mip-app-v(\d+)/)[1];

test('every local css/js file in index.html exists, carries the release number and is saved for offline', () => {
  const refs = [...html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 10);
  assert.match(sw, new RegExp("V = '\\?v=" + v + "'"));
  for (const ref of refs) {
    const [file, query] = ref.split('?');
    assert.ok(fs.existsSync(path.join(R, file)), file);
    assert.strictEqual(query, 'v=' + v, ref);
    assert.ok(sw.includes("'" + file.replace(/^js\/|\.js$/g, '') + "'") || sw.includes("'" + file + "'"), 'not precached: ' + file);
  }
});

test('the Tailwind CDN is not used any more', () => assert.ok(!html.includes('cdn.tailwindcss.com')));

test('all scripts parse together in one shared scope', () => {
  const order = [...html.matchAll(/src="(js\/[^"?]+)/g)].map((m) => m[1]);
  new (require('vm').Script)(order.map(read).join('\n'));
});
