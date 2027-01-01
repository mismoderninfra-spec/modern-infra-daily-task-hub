// Runs apps-script/Code.gs against an in-memory copy of the Google services.
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), crypto = require('crypto');

function world() {
  const sheets = {};
  const mk = (rows) => {
    const sh = {
      rows,
      getDataRange: () => ({ getValues: () => (sh.rows.length ? sh.rows : [['']]).map(r => r.slice()) }),
      appendRow: r => sh.rows.push(r.map(strip)),
      deleteRow: n => sh.rows.splice(n - 1, 1),
      clearContents: () => { sh.rows.length = 0; },
      getLastRow: () => sh.rows.length,
      getRange: (r, c, h = 1, w = 1) => ({
        getValue: () => (sh.rows[r - 1] || [])[c - 1] || '',
        setValue: v => { (sh.rows[r - 1] ||= [])[c - 1] = strip(v); },
        setValues: vals => vals.forEach((row, i) => row.forEach((v, j) => { (sh.rows[r - 1 + i] ||= [])[c - 1 + j] = strip(v); }))
      })
    };
    return sh;
  };
  const strip = v => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v);
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mk([])) };
  sheets.Daily_Tasks = mk([['id','date','employeeId','category','description','status','hours'],
    [1,'2027-01-01','EMP001','A','mine','Pending',1], [2,'2027-01-01','EMP002','A','<img src=x onerror=alert(1)>','Pending',1]]);
  sheets.Employees = mk([['id','name','role','dept','manager','pin','color'],['EMP001','One','r','d','m','OLD',''],['EMP002','Two','r','d','m','OLD','']]);
  sheets.Users = mk([['id','name','password'],['ADMIN','Admin','plain-admin']]);
  const props = {}, cache = {}, clock = { offset: 0 };
  const b64 = b => Buffer.from(b).toString('base64url');
  class D extends Date { static now() { return Date.now() + clock.offset; } }
  const ctx = {
    console: { error() {} }, Date: D,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { assert.ok(Buffer.byteLength(v) <= 100000, 'cache value too big'); cache[k] = v; },
      putAll: o => Object.entries(o).forEach(([k, v]) => { assert.ok(Buffer.byteLength(v) <= 100000, 'cache value too big'); cache[k] = v; }),
      getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'j' }, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' }, getUuid: () => crypto.randomUUID(), formatDate: () => '2027-01-01',
      base64EncodeWebSafe: v => b64(v), base64DecodeWebSafe: v => Buffer.from(v, 'base64url'),
      computeHmacSha256Signature: (t, k) => crypto.createHmac('sha256', k).update(t).digest(),
      newBlob: b => ({ getDataAsString: () => Buffer.from(b).toString() })
    },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../apps-script/Code.gs', 'utf8'), ctx);
  const post = body => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  props.ADMIN_NEW_PASSWORD = 'correct-horse-battery'; ctx.setupAdmin();
  const admin = post({ action: 'login', id: 'ADMIN', secret: 'correct-horse-battery' }).token;
  assert.ok(post({ action: 'setSecrets', token: admin, pins: { EMP001: '111111', EMP002: '222222' } }).ok);
  const emp = post({ action: 'login', id: 'EMP001', secret: '111111' }).token;
  return { ctx, post, admin, emp, sheets, props, clock };
}
const task = (o) => ({ id: 50, date: '2027-01-01', employeeId: 'EMP001', category: 'A', description: 'x', status: 'Pending', hours: 1, ...o });

test('GET and tokenless POST reveal nothing', () => {
  const w = world();
  assert.deepStrictEqual(Object.keys(w.ctx.doGet({ parameter: {} })).sort(), ['error', 'ok']);
  for (const action of ['data', 'ping', 'add', 'delete', 'saveEmployees', 'setSecrets']) assert.strictEqual(w.post({ action, task: task() }).error, 'login_required');
});
test('forged and expired tokens are rejected', () => {
  const w = world();
  assert.strictEqual(w.post({ action: 'data', token: w.emp.slice(0, -2) + 'xx' }).error, 'login_required');
  w.clock.offset = 13 * 3600e3;
  assert.strictEqual(w.post({ action: 'data', token: w.admin }).error, 'login_required');
  w.clock.offset = 31 * 24 * 3600e3;
  assert.strictEqual(w.post({ action: 'data', token: w.emp }).error, 'login_required');
});
test('no PIN, password or hash in any response', () => {
  const w = world();
  for (const token of [w.emp, w.admin]) {
    const out = JSON.stringify(w.post({ action: 'data', token }));
    assert.ok(!/v1\$|111111|222222|plain-admin|correct-horse|OLD|passwords|"pin"/.test(out));
  }
});
test('employee sees and changes only own tasks', () => {
  const w = world(), d = w.post({ action: 'data', token: w.emp });
  assert.deepStrictEqual([d.tasks.map(t => t.employeeId), d.employees.map(e => e.id)], [['EMP001'], ['EMP001']]);
  assert.strictEqual(w.post({ action: 'add', token: w.emp, task: task({ employeeId: 'EMP002' }) }).error, 'forbidden');
  assert.strictEqual(w.post({ action: 'update', token: w.emp, task: task({ id: 2 }) }).error, 'forbidden');
  assert.strictEqual(w.post({ action: 'delete', token: w.emp, id: 2 }).error, 'forbidden');
  assert.ok(w.post({ action: 'add', token: w.emp, task: task() }).ok);
  assert.ok(w.post({ action: 'update', token: w.emp, task: task({ status: 'Completed' }) }).ok);
  assert.ok(w.post({ action: 'delete', token: w.emp, id: 50 }).ok);
});
test('admin actions need the admin token', () => {
  const w = world();
  for (const action of ['setSecrets', 'saveEmployees', 'saveExecData']) assert.strictEqual(w.post({ action, token: w.emp }).error, 'forbidden');
  assert.strictEqual(w.post({ action: 'data', token: w.admin }).tasks.length, 2);
});
test('five wrong PINs lock the account for 15 minutes', () => {
  const w = world(), tryPin = secret => w.post({ action: 'login', id: 'EMP002', secret });
  for (let i = 0; i < 5; i++) assert.strictEqual(tryPin('000000').error, 'bad_login');
  assert.strictEqual(tryPin('222222').error, 'locked');
  w.clock.offset = 16 * 60e3;
  assert.ok(tryPin('222222').ok);
});
test('PIN change or removal ends the session', () => {
  const w = world();
  w.post({ action: 'setSecrets', token: w.admin, pins: { EMP001: '333333' } });
  assert.strictEqual(w.post({ action: 'data', token: w.emp }).error, 'login_required');
  const t = w.post({ action: 'login', id: 'EMP001', secret: '333333' }).token;
  w.post({ action: 'saveEmployees', token: w.admin, employees: [{ id: 'EMP002', name: 'Two' }] });
  assert.strictEqual(w.post({ action: 'data', token: t }).error, 'login_required');
});
test('weak PINs and empty employee list are refused', () => {
  const w = world();
  assert.strictEqual(w.post({ action: 'setSecrets', token: w.admin, pins: { EMP001: 'abc' } }).ok, false);
  assert.strictEqual(w.post({ action: 'saveEmployees', token: w.admin, employees: [] }).ok, false);
});
test('markup and formulas are neutralised', () => {
  const w = world();
  assert.ok(!w.post({ action: 'data', token: w.admin }).tasks[1].description.includes('<'));
  let stored;
  const add = w.sheets.Daily_Tasks.appendRow;
  w.sheets.Daily_Tasks.appendRow = r => { stored = r; add(r); };
  w.post({ action: 'add', token: w.emp, task: task({ description: '=IMPORTXML("http://x")' }) });
  assert.strictEqual(stored[4][0], "'");
});
test('removePlaintextCodes keeps hashes and clears old codes', () => {
  const w = world();
  w.ctx.removePlaintextCodes();
  assert.ok(w.sheets.Employees.rows.slice(1).every(r => r[5] === ''));
  assert.ok(w.sheets.Users.rows.slice(1).every(r => String(r[2]).startsWith('v1$')));
});

test('new learning is saved in column H and kept when an older page updates', () => {
  const w = world();
  w.post({ action: 'add', token: w.emp, task: task({ id: 77, learning: 'VLOOKUP' }) });
  const row = () => w.sheets.Daily_Tasks.getDataRange().getValues().find(r => r[0] === 77);
  assert.strictEqual(row()[7], 'VLOOKUP');
  w.post({ action: 'update', token: w.emp, task: task({ id: 77, status: 'Completed' }) });
  assert.strictEqual(row()[7], 'VLOOKUP');
});

test('employees stay signed in 30 days, admin 12 hours', () => {
  const w = world();
  const exp = t => JSON.parse(Buffer.from(t.split('.')[0], 'base64url').toString()).exp;
  const hours = t => Math.round((exp(t) - Date.now()) / 3600000);
  assert.strictEqual(hours(w.emp), 24 * 30);
  assert.strictEqual(hours(w.admin), 12);
});
test('data bigger than one cache entry is cached in parts, and a save shows at once', () => {
  const w = world();
  for (let i = 100; i < 700; i++) w.sheets.Daily_Tasks.rows.push([i, '2027-01-01', i % 2 ? 'EMP001' : 'EMP002', 'A', 'काम 😀 '.repeat(25), 'Pending', 1]);
  const get = (token) => w.post({ action: 'data', token });
  const first = get(w.admin);
  w.sheets.Daily_Tasks.rows[1][4] = 'changed by hand, no trigger';
  const cached = get(w.admin);
  assert.deepStrictEqual(cached.tasks, first.tasks);   // really served from the cache, Hindi and emoji intact
  assert.ok(get(w.emp).tasks.every(t => t.employeeId === 'EMP001'));
  assert.ok(w.post({ action: 'add', token: w.admin, task: task({ id: 9999 }) }).ok);
  const after = get(w.admin);
  assert.strictEqual(after.tasks.length, first.tasks.length + 1);
  assert.strictEqual(after.tasks[0].description === first.tasks[0].description, false);
});
