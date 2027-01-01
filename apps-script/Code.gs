// Auto-deploy test 2027-01-01: comment only, no behaviour change.
// SPREADSHEET_ID is used only when the script is not bound to a Sheet.
var SPREADSHEET_ID = '17uXWHeD8H_lV2rmc0-tDFtOj_m4rneXT_ZNTy89bUcY';
var CACHE_SECONDS = 300;
var CACHE_PART = 90000;        // CacheService takes at most 100KB per key
var SESSION_HOURS = 24 * 30;   // employees stay signed in on their own phone or laptop
var ADMIN_SESSION_HOURS = 12;
var MAX_FAILS = 5;
var LOCK_MINUTES = 15;

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function touch_() {
  try {
    PropertiesService.getScriptProperties().setProperty('VERSION', String(Date.now()));
  } catch (err) {}
}
function getVersion_() {
  try { return PropertiesService.getScriptProperties().getProperty('VERSION') || '0'; } catch (err) { return '0'; }
}

function getWorkbook() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet() {
  var ss = getWorkbook();
  var sheet = ss.getSheetByName('Daily_Tasks');
  if (!sheet) {
    sheet = ss.insertSheet('Daily_Tasks');
    sheet.appendRow(['id', 'date', 'employeeId', 'category', 'description', 'status', 'hours']);
  }
  // Column H was added later; only fill the header when it is empty
  if (!sheet.getRange(1, 8).getValue()) sheet.getRange(1, 8).setValue('learning');
  return sheet;
}

function writeTableTab(ss, tabName, headers, rows) {
  var sh = ss.getSheetByName(tabName) || ss.insertSheet(tabName);
  sh.clearContents();
  sh.appendRow(headers);
  if (rows.length) {
    sh.getRange(2, 1, rows.length, headers.length).setValues(rows.map(safeRow_));
  }
}

// Sheets turns "04:00 PM" into a time value; read it back as text
function fmtTime_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'hh:mm a');
  return String(v || '');
}
function timeToMin_(t) {
  var m = String(t).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 960;
  var h = Number(m[1]) % 12;
  if (m[3] ? m[3].toUpperCase() === 'PM' : Number(m[1]) >= 12) h += 12;
  return h * 60 + Number(m[2]);
}
// Sheets turns "70%" into 0.7; accept 0.7, 70 and "70%" without shrinking the value
function parseProgress_(v) {
  var n = (typeof v === 'number') ? v : Number(String(v || '0').replace('%', '').trim());
  if (isNaN(n)) return 0;
  if (typeof v === 'number' || String(v).indexOf('%') > -1) { if (n <= 1) n = n * 100; }
  return Math.max(0, Math.min(100, Math.round(n)));
}

function rebuildExecDataFromTabs(ss) {
  var execSheet = ss.getSheetByName('Executive_Data');
  var baseExec = { deptTasks: [], kpis: [], personalMd2Tasks: [] };
  if (execSheet) {
    try {
      var parsed = JSON.parse(execSheet.getRange(1, 1).getValue());
      if (parsed) baseExec = parsed;
    } catch (err) {}
  }

  var deptTasks = [];
  [['MD 1 – Business & Growth', 'MD 1'], ['MD 2 – Operations & Execution', 'MD 2']].forEach(function(pair) {
    var sh = ss.getSheetByName(pair[0]);
    if (!sh) return;
    var vals = sh.getDataRange().getValues();
    for (var i = 1; i < vals.length; i++) {
      if (!vals[i][0] && !vals[i][2]) continue;
      var due = fmtTime_(vals[i][4]);
      deptTasks.push({
        id: String(vals[i][0] || i),
        md: pair[1],
        dept: String(vals[i][1] || ''),
        resp: String(vals[i][1] || ''),
        task: String(vals[i][2] || ''),
        owner: String(vals[i][3] || ''),
        due: due,
        dueMin: timeToMin_(due),
        priority: String(vals[i][5] || 'Medium'),
        progress: parseProgress_(vals[i][6]),
        status: String(vals[i][7] || 'In Progress'),
        approval: String(vals[i][8] || '') === '—' ? '' : String(vals[i][8] || ''),
        approvalAmount: '',
        approvalState: String(vals[i][9] || 'None'),
        approvalNote: ''
      });
    }
  });
  if (deptTasks.length) baseExec.deptTasks = deptTasks;

  var pSh = ss.getSheetByName('Personal (MD-2)');
  if (pSh) {
    var pVals = pSh.getDataRange().getValues();
    var pList = [];
    for (var j = 1; j < pVals.length; j++) {
      if (!pVals[j][0] && !pVals[j][2]) continue;
      pList.push({
        id: Number(pVals[j][0]) || (100 + j),
        time: fmtTime_(pVals[j][1]),
        title: String(pVals[j][2] || ''),
        priority: String(pVals[j][3] || 'Medium'),
        status: String(pVals[j][4] || 'Pending')
      });
    }
    if (pList.length) baseExec.personalMd2Tasks = pList;
  }

  if (!execSheet) execSheet = ss.insertSheet('Executive_Data');
  execSheet.getRange(1, 1).setValue(JSON.stringify(baseExec));
  return baseExec;
}

function syncReadableTabs(ss, execData) {
  if (!execData) {
    var exSh = ss.getSheetByName('Executive_Data');
    if (exSh) {
      try { execData = JSON.parse(exSh.getRange(1, 1).getValue()); } catch (err) {}
    }
  }
  if (!execData) return;

  var deptTasks = execData.deptTasks || [];
  var pTasks = execData.personalMd2Tasks || [];
  var H = ['ID', 'Dept', 'Task', 'Owner', 'Due', 'Priority', 'Progress %', 'Status', 'Approval', 'Approval State'];
  function row(t) {
    return [t.id, t.dept, t.task, t.owner, t.due, t.priority, (t.progress || 0) + '%', t.status, t.approval || '—', t.approvalState || 'None'];
  }

  writeTableTab(ss, 'MD 1 – Business & Growth', H, deptTasks.filter(function(t) { return t.md === 'MD 1'; }).map(row));
  writeTableTab(ss, 'MD 2 – Operations & Execution', H, deptTasks.filter(function(t) { return t.md === 'MD 2'; }).map(row));
  writeTableTab(ss, 'Personal (MD-2)', ['ID', 'Time', 'Title', 'Priority', 'Status'],
    pTasks.map(function(p) { return [p.id, p.time, p.title, p.priority, p.status]; }));

  var empMap = {};
  var eSh = ss.getSheetByName('Employees');
  if (eSh) {
    var eData = eSh.getDataRange().getValues();
    for (var i = 1; i < eData.length; i++) {
      if (eData[i][0]) empMap[String(eData[i][0])] = { name: String(eData[i][1]), dept: String(eData[i][3]) };
    }
  }

  var overviewRows = [];
  deptTasks.forEach(function(t) {
    overviewRows.push([
      'Executive (' + t.md + ')',
      t.md === 'MD 1' ? 'Business & Growth' : 'Operations & Execution',
      t.dept, t.owner, t.task, t.due, t.priority, (t.progress || 0) + '%', t.status
    ]);
  });
  pTasks.forEach(function(p) {
    overviewRows.push(['Personal (MD-2)', 'MD-2 Schedule', p.category || 'Personal', 'MD 2', p.title, p.time, p.priority, '—', p.status]);
  });

  var dData = getSheet().getDataRange().getValues();
  for (var r = 1; r < dData.length; r++) {
    if (!dData[r][0]) continue;
    var emp = empMap[String(dData[r][2])] || { name: String(dData[r][2]), dept: 'General' };
    var dt = dData[r][1] instanceof Date ? Utilities.formatDate(dData[r][1], Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(dData[r][1]);
    overviewRows.push(['Daily Tasks (Team)', emp.dept, String(dData[r][3]), emp.name, String(dData[r][4]), dt, 'Medium', (Number(dData[r][6]) || 1).toFixed(1) + ' hrs', String(dData[r][5])]);
  }
  writeTableTab(ss, 'Complete Task Overview', ['Source', 'Scope/MD', 'Department/Category', 'Owner/Employee', 'Task', 'Due/Date', 'Priority', 'Progress/Hours', 'Status'], overviewRows);
}

// Manual edits in the sheet: sync the readable tabs + tell the site there is a new version
function onEdit(e) {
  if (!e || !e.range) return;
  touch_();
  var ss = getWorkbook();
  var name = e.range.getSheet().getName();
  if (name === 'MD 1 – Business & Growth' || name === 'MD 2 – Operations & Execution' || name === 'Personal (MD-2)') {
    syncReadableTabs(ss, rebuildExecDataFromTabs(ss));
  } else if (name === 'Daily_Tasks' || name === 'Employees') {
    syncReadableTabs(ss, null);
  }
}

function buildAll_() {
  var ss = getWorkbook();
  var execData = rebuildExecDataFromTabs(ss);
  var data = getSheet().getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    if (!data[i][0]) continue;
    var rawDate = data[i][1];
    rows.push({
      id: Number(data[i][0]),
      date: rawDate instanceof Date ? Utilities.formatDate(rawDate, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(rawDate),
      employeeId: String(data[i][2]),
      category: String(data[i][3]),
      description: String(data[i][4]),
      status: String(data[i][5]),
      hours: Number(data[i][6]) || 1,
      learning: String(data[i][7] || '')
    });
  }
  var empRows = [];
  var empSheet = ss.getSheetByName('Employees');
  if (empSheet) {
    var eData = empSheet.getDataRange().getValues();
    for (var k = 1; k < eData.length; k++) {
      if (eData[k][0]) {
        empRows.push({
          id: String(eData[k][0]), name: String(eData[k][1]), role: String(eData[k][2]),
          dept: String(eData[k][3]), manager: String(eData[k][4]), color: String(eData[k][6] || 'bg-blue-600')
        });
      }
    }
  }
  var taskCategories = [];
  var catSheet = ss.getSheetByName('Task Category');
  if (catSheet) {
    var cData = catSheet.getDataRange().getValues();
    for (var c = 1; c < cData.length; c++) {
      if (!cData[c][0]) continue;
      taskCategories.push({
        id: String(cData[c][0]), md: String(cData[c][1]), dept: String(cData[c][2]),
        categories: String(cData[c][3]).split(',').map(function(x) { return x.trim(); }).filter(Boolean)
      });
    }
  }
  return { ok: true, v: getVersion_(), tasks: rows, employees: empRows, taskCategories: taskCategories, execData: execData };
}

// ---------- security helpers ----------
function safeCell_(v) {
  return (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) ? "'" + v : v;
}
function safeRow_(row) { return row.map(safeCell_); }

// Stored text is shown with innerHTML by the site, so neutralise markup on the way out.
function clean_(v) {
  if (typeof v === 'string') return v.replace(/</g, '\uFF1C').replace(/>/g, '\uFF1E').replace(/"/g, '\u201D').replace(/'/g, '\u2019').replace(/`/g, '\u2018');
  if (Array.isArray(v)) return v.map(clean_);
  if (v && typeof v === 'object') {
    var o = {};
    Object.keys(v).forEach(function(k) { o[k] = clean_(v[k]); });
    return o;
  }
  return v;
}

function secretKey_(name) {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty(name);
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); props.setProperty(name, k); }
  return k;
}
function hmac_(text, keyName) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secretKey_(keyName), Utilities.Charset.UTF_8));
}
function same_(a, b) {
  var diff = a.length ^ b.length;
  for (var i = 0; i < a.length && i < b.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function makeHash_(secret) {
  var salt = Utilities.getUuid();
  return 'v1$' + salt + '$' + hmac_(salt + ':' + secret, 'PEPPER');
}
function checkHash_(secret, stored) {
  var p = String(stored || '').split('$');
  return p.length === 3 && p[0] === 'v1' && same_(hmac_(p[1] + ':' + secret, 'PEPPER'), p[2]);
}

function usersSheet_(ss) {
  var sh = ss.getSheetByName('Users');
  if (!sh) { sh = ss.insertSheet('Users'); sh.appendRow(['id', 'name', 'password']); }
  return sh;
}
function storedHash_(ss, id) {
  var v = usersSheet_(ss).getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]) === id) return String(v[i][2]);
  return '';
}
function setHash_(ss, id, name, secret) {
  var sh = usersSheet_(ss);
  var v = sh.getDataRange().getValues();
  var row = [id, safeCell_(name), makeHash_(secret)];
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][0]) === id) { sh.getRange(i + 1, 1, 1, 3).setValues([row]); return; }
  }
  sh.appendRow(row);
}
function employeeExists_(ss, id) {
  var sh = ss.getSheetByName('Employees');
  return !!sh && sh.getDataRange().getValues().slice(1).some(function(r) { return String(r[0]) === id; });
}

function sessionHours_(id) { return id === 'ADMIN' ? ADMIN_SESSION_HOURS : SESSION_HOURS; }
// A token stops working when it expires, when the PIN changes, or when the employee is removed.
function makeToken_(id, stored) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({ id: id, exp: Date.now() + sessionHours_(id) * 3600000, cv: hmac_(stored, 'TOKEN_KEY').slice(0, 12) }));
  return body + '.' + hmac_(body, 'TOKEN_KEY');
}
function session_(ss, token) {
  var p = String(token || '').split('.');
  if (p.length !== 2 || !same_(hmac_(p[0], 'TOKEN_KEY'), p[1])) return null;
  var s = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  if (!(s.exp > Date.now())) return null;
  var stored = storedHash_(ss, s.id);
  if (!stored || !same_(hmac_(stored, 'TOKEN_KEY').slice(0, 12), s.cv)) return null;
  if (s.id !== 'ADMIN' && !employeeExists_(ss, s.id)) return null;
  return { id: s.id, admin: s.id === 'ADMIN' };
}

// Call only while holding the script lock.
function login_(ss, id, secret) {
  id = String(id || '').toUpperCase().slice(0, 20);
  var props = PropertiesService.getScriptProperties();
  var stored = storedHash_(ss, id);
  var known = !!stored && (id === 'ADMIN' || employeeExists_(ss, id));
  if (!known) return { ok: false, error: 'bad_login' };
  var key = 'FAIL_' + id;
  var f = JSON.parse(props.getProperty(key) || '{"n":0,"until":0}');
  if (f.until > Date.now()) return { ok: false, error: 'locked', minutes: Math.ceil((f.until - Date.now()) / 60000) };
  if (!checkHash_(String(secret || ''), stored)) {
    f.n += 1;
    if (f.n >= MAX_FAILS) f = { n: 0, until: Date.now() + LOCK_MINUTES * 60000 };
    props.setProperty(key, JSON.stringify(f));
    return { ok: false, error: 'bad_login' };
  }
  props.deleteProperty(key);
  return { ok: true, token: makeToken_(id, stored), id: id, exp: Date.now() + sessionHours_(id) * 3600000 };
}

// The full data is larger than one cache entry, so it is saved in parts.
// The key carries the version: every save makes a new version, so old parts are simply never read again.
function cachedAll_() {
  var v = getVersion_();   // read before building, so a save made meanwhile is not hidden
  var cache = CacheService.getScriptCache();
  var key = 'DATA_' + v;
  try {
    var n = Number(cache.get(key));
    if (n) {
      var names = [];
      for (var i = 0; i < n; i++) names.push(key + '_' + i);
      var parts = cache.getAll(names);
      if (names.every(function(k) { return parts[k]; })) return JSON.parse(names.map(function(k) { return parts[k]; }).join(''));
    }
  } catch (x) {}
  var all = buildAll_();
  all.v = v;
  try {
    // plain ASCII: one byte per character, and no letter is cut in half between two parts
    var out = JSON.stringify(all).replace(/[\u0080-\uffff]/g, function(c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); });
    var save = {}, count = Math.ceil(out.length / CACHE_PART);
    for (var j = 0; j < count; j++) save[key + '_' + j] = out.substr(j * CACHE_PART, CACHE_PART);
    cache.putAll(save, CACHE_SECONDS);
    cache.put(key, String(count), CACHE_SECONDS);
  } catch (x) {}
  return all;
}

function dataFor_(who) {
  var all = cachedAll_();
  if (!who.admin) {
    all.tasks = all.tasks.filter(function(t) { return t.employeeId === who.id; });
    all.employees = all.employees.filter(function(e) { return e.id === who.id; });
    all.execData = { deptTasks: [], kpis: [], personalMd2Tasks: [] };
  }
  return clean_(all);
}

// GET gives out nothing. Tokens and PINs only travel in POST bodies.
function doGet() {
  return jsonOut({ ok: false, error: 'login_required' });
}

var ADMIN_ACTIONS = ['setSecrets', 'saveEmployees', 'saveExecData'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = getWorkbook();
    if (payload.action === 'login') {
      lock.waitLock(20000);
      return jsonOut(login_(ss, payload.id, payload.secret));
    }
    var who = session_(ss, payload.token);
    if (!who) return jsonOut({ ok: false, error: 'login_required' });
    if (payload.action === 'ping') return jsonOut({ ok: true, v: getVersion_(), t: Date.now() });
    if (payload.action === 'data') return jsonOut(dataFor_(who));
    if (ADMIN_ACTIONS.indexOf(payload.action) > -1 && !who.admin) return jsonOut({ ok: false, error: 'forbidden' });

    lock.waitLock(20000);
    var sheet = getSheet();
    var data = sheet.getDataRange().getValues();
    var findRow = function(id) {
      for (var i = 1; i < data.length; i++) if (Number(data[i][0]) === Number(id)) return i;
      return -1;
    };
    var taskRow = function(t, id) {
      return safeRow_([id, String(t.date || ''), String(t.employeeId || ''), String(t.category || ''), String(t.description || '').slice(0, 5000), String(t.status || 'Pending'), Number(t.hours) || 1, String(t.learning || '').slice(0, 2000)]);
    };

    if (payload.action === 'add' || payload.action === 'update') {
      var t = payload.task || {};
      if (!Number(t.id)) return jsonOut({ ok: false, error: 'bad_task' });
      if (!who.admin && String(t.employeeId) !== who.id) return jsonOut({ ok: false, error: 'forbidden' });
      var at = findRow(t.id);
      if (payload.action === 'add') {
        var id = Number(t.id);
        while (findRow(id) > -1) id++;
        sheet.appendRow(taskRow(t, id));
      } else {
        if (at < 0) return jsonOut({ ok: false, error: 'not_found' });
        if (!who.admin && String(data[at][2]) !== who.id) return jsonOut({ ok: false, error: 'forbidden' });
        // an older page that does not send learning must not erase it
        if (t.learning === undefined) t.learning = data[at][7];
        sheet.getRange(at + 1, 1, 1, 8).setValues([taskRow(t, Number(t.id))]);
      }
      syncReadableTabs(ss, null);
    } else if (payload.action === 'delete') {
      var d = findRow(payload.id);
      if (d < 0) return jsonOut({ ok: false, error: 'not_found' });
      if (!who.admin && String(data[d][2]) !== who.id) return jsonOut({ ok: false, error: 'forbidden' });
      sheet.deleteRow(d + 1);
      syncReadableTabs(ss, null);
    } else if (payload.action === 'setSecrets') {
      var pins = payload.pins || {};
      var ids = Object.keys(pins);
      // validate everything before writing anything
      if (ids.some(function(k) { return !/^\d{6}$/.test(String(pins[k])) || !employeeExists_(ss, k); })) return jsonOut({ ok: false, error: 'pin_must_be_6_digits' });
      if (payload.adminPassword && String(payload.adminPassword).length < 10) return jsonOut({ ok: false, error: 'admin_password_too_short' });
      ids.forEach(function(k) { setHash_(ss, k, k, String(pins[k])); PropertiesService.getScriptProperties().deleteProperty('FAIL_' + k); });
      if (payload.adminPassword) setHash_(ss, 'ADMIN', 'Admin', String(payload.adminPassword));
    } else if (payload.action === 'saveEmployees') {
      var list = payload.employees || [];
      if (!list.length) return jsonOut({ ok: false, error: 'empty_list' });
      var eSheet = ss.getSheetByName('Employees') || ss.insertSheet('Employees');
      eSheet.clearContents();
      eSheet.appendRow(['id', 'name', 'role', 'dept', 'manager', 'pin', 'color']);
      list.forEach(function(emp) {
        eSheet.appendRow(safeRow_([emp.id, emp.name, emp.role, emp.dept, emp.manager, '', emp.color || 'bg-blue-600']));
      });
      syncReadableTabs(ss, null);
    } else if (payload.action === 'saveExecData') {
      var exSheet = ss.getSheetByName('Executive_Data') || ss.insertSheet('Executive_Data');
      exSheet.getRange(1, 1).setValue(JSON.stringify(payload.execData));
      syncReadableTabs(ss, payload.execData);
    } else {
      return jsonOut({ ok: false, error: 'unknown_action' });
    }
    touch_();
    return jsonOut({ ok: true, v: getVersion_() });
  } catch (err) {
    console.error(err);
    return jsonOut({ ok: false, error: 'server_error' });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// ---------- one-time setup, run from the Apps Script editor ----------
// 1. Project Settings > Script Properties: add ADMIN_NEW_PASSWORD (10+ characters). 2. Run setupAdmin.
// The property is removed after the password is hashed.
function setupAdmin() {
  var props = PropertiesService.getScriptProperties();
  var pw = props.getProperty('ADMIN_NEW_PASSWORD');
  if (!pw || pw.length < 10) throw new Error('Set Script Property ADMIN_NEW_PASSWORD (10+ characters) first');
  setHash_(getWorkbook(), 'ADMIN', 'Admin', pw);
  props.deleteProperty('ADMIN_NEW_PASSWORD');
}

// Removes the old plain-text codes. Run only after a backup of the Sheet.
function removePlaintextCodes() {
  var ss = getWorkbook();
  var u = usersSheet_(ss);
  var uv = u.getDataRange().getValues();
  for (var i = 1; i < uv.length; i++) {
    if (String(uv[i][2]).indexOf('v1$') !== 0) u.getRange(i + 1, 3).setValue('');
  }
  var e = ss.getSheetByName('Employees');
  if (e && e.getLastRow() > 1) {
    var n = e.getLastRow() - 1;
    var blank = [];
    for (var k = 0; k < n; k++) blank.push(['']);
    e.getRange(2, 6, n, 1).setValues(blank);
  }
  touch_();
}
