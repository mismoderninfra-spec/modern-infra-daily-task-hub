// On pull requests: if the site changed, the service worker cache number must go up,
// otherwise phones keep the old version.
const { execFileSync } = require('child_process');
const base = process.argv[2];
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const version = s => Number((s.match(/mip-app-v(\d+)/) || [])[1]);

const site = /^(index\.html|sw\.js|manifest\.webmanifest|vercel\.json|css\/|js\/|icon-)/;
const changed = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(f => site.test(f));
const before = version(git('show', `${base}:sw.js`));
const after = version(git('show', 'HEAD:sw.js'));
if (changed.length && !(after > before)) {
  console.error(`Site files changed (${changed.join(', ')}) but the cache is still v${after}. Raise it in sw.js and the ?v= numbers in index.html.`);
  process.exit(1);
}
console.log(changed.length ? `Cache raised: v${before} -> v${after}` : 'No site files changed.');
