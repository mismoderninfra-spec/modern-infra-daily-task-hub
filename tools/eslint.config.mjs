// Only rules that catch real mistakes. The js/ files share one global scope, so no-undef stays off.
const rules = Object.fromEntries([
  'constructor-super', 'for-direction', 'getter-return', 'no-class-assign', 'no-cond-assign', 'no-const-assign',
  'no-dupe-args', 'no-dupe-class-members', 'no-dupe-else-if', 'no-dupe-keys', 'no-duplicate-case', 'no-func-assign',
  'no-obj-calls', 'no-self-assign', 'no-setter-return', 'no-sparse-arrays', 'no-unreachable', 'use-isnan', 'valid-typeof'
].map(r => [r, 'error']));

export default [
  { files: ['js/*.js', 'sw.js', 'apps-script/*.gs'], languageOptions: { ecmaVersion: 2022, sourceType: 'script' }, rules },
  { files: ['tools/*.js', 'test/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs' }, rules }
];
