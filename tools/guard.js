// Safety checks that run before GitHub Actions overwrites the live Apps Script.
const crypto = require('crypto');

// The web app runs as whoever deploys it, so only this Google account may deploy (SHA-256 of its email).
const DEPLOYER_SHA256 = 'ba0e591187f410e6e39adfaacee798393ee66b542d11d9796d93657b3137a951';
const ALLOWED_FILES = ['Code.gs', 'appsscript.json'];

const text = s => s.replace(/\r/g, '').replace(/\s+$/, '');
// Key order and empty objects ("dependencies": {}) do not change a manifest
const canon = v => Array.isArray(v) ? v.map(canon)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort()
        .filter(k => !(v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]) && !Object.keys(v[k]).length))
        .map(k => [k, canon(v[k])]))
    : v;
const manifest = s => JSON.stringify(canon(JSON.parse(s)));

function accountOk(email, hash = DEPLOYER_SHA256) {
  return !!email && crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex') === hash;
}

// True only for a whole .clasprc.json. Never throws, so the secret cannot end up in an error message.
function loginFileOk(content) {
  try {
    const v = JSON.parse(content);
    return !!v && typeof v === 'object' && !Array.isArray(v);
  } catch {
    return false;
  }
}

// remote: { name: content } pulled from Apps Script; history: { name: [every version committed to git] }
function problems(remote, history) {
  const out = [];
  Object.keys(remote).filter(n => !ALLOWED_FILES.includes(n))
    .forEach(n => out.push(`Apps Script has a file that is not in the repo (a push would delete it): ${n}`));
  ALLOWED_FILES.forEach(n => {
    if (!(n in remote)) return out.push(`Apps Script is missing ${n}`);
    const same = n.endsWith('.json') ? manifest : text;
    if (!(history[n] || []).some(old => same(old) === same(remote[n]))) {
      out.push(`${n} in Apps Script matches no version in git (edited in the editor?). Copy that change into the repo first.`);
    }
  });
  return out;
}

module.exports = { accountOk, loginFileOk, problems };
