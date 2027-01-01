// Run by .github/workflows/deploy.yml. Updates the SAME deployment so the /exec URL never changes.
// CHECK_ONLY=true stops after the safety checks and changes nothing.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { accountOk, problems } = require('./guard');

const ROOT = path.join(__dirname, '..');
const DEPLOYMENT_ID = 'AKfycbwdH8TThtYgEJBOa5TkJ1v26ikOHic-6BIu4VQJKD_bkxcnUfBCy_GsIajuWr5N4aEsqA';
const run = (cmd, args, cwd = ROOT) => execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const clasp = (args, cwd) => run('clasp', args, cwd);

function fail(message) {
  console.error('STOPPED: ' + message);
  process.exit(1);
}

async function main() {
  const user = JSON.parse(clasp(['show-authorized-user', '--json']));
  if (!accountOk(user.email)) fail('CLASPRC_JSON belongs to a different Google account than the one the web app runs as.');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gas-'));
  fs.copyFileSync(path.join(ROOT, '.clasp.json'), path.join(tmp, '.clasp.json'));
  fs.mkdirSync(path.join(tmp, 'apps-script'));
  clasp(['pull'], tmp);

  const dir = path.join(tmp, 'apps-script');
  const remote = Object.fromEntries(fs.readdirSync(dir).map(n => [n, fs.readFileSync(path.join(dir, n), 'utf8')]));
  const history = {};
  for (const name of ['Code.gs', 'appsscript.json']) {
    const file = 'apps-script/' + name;
    history[name] = run('git', ['log', '--format=%H', '--', file]).split('\n').filter(Boolean)
      .map(sha => { try { return run('git', ['show', `${sha}:${file}`]); } catch { return null; } })
      .filter(v => v !== null);
  }
  const found = problems(remote, history);
  if (found.length) fail(found.join('\n'));
  console.log('Checks passed: right account, and Apps Script matches git.');

  if (process.env.CHECK_ONLY === 'true') return console.log('Check only: nothing was changed.');

  clasp(['push', '--force']);
  console.log(clasp(['update-deployment', DEPLOYMENT_ID, '--description', 'git ' + (process.env.GITHUB_SHA || '').slice(0, 7)]).trim());

  const res = await fetch(`https://script.google.com/macros/s/${DEPLOYMENT_ID}/exec`);
  const body = await res.json().catch(() => null);
  if (!body || body.error !== 'login_required') fail('Deployed, but the web app did not answer as expected. See ROLLBACK.md.');
  console.log('Web app answers correctly.');
}

main().catch(e => fail(String(e.stderr || e.message || e).slice(0, 500)));
