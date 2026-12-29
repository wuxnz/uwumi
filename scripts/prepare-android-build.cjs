const path = require('path');

if (process.platform === 'win32') {
  const { prepareNinja, ensureGradleHook, ensureX86Split } = require('./windowsNinja.cjs');
  // eslint-disable-next-line no-undef
  const root = path.resolve(__dirname, '..');
  prepareNinja(root);
  ensureGradleHook(root);
  ensureX86Split(root);
}
