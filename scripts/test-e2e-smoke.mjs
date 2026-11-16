import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distIndex = path.join(root, 'dist', 'index.html');

if (!existsSync(distIndex)) {
  console.warn(
    'e2e-smoke: dist/index.html absent — exécutez « npm run build » pour valider le bundle production.',
  );
} else {
  console.log('e2e-smoke: dist/index.html présent');
}

const tests = spawnSync('npm run test:all', {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});

assert.equal(tests.status, 0, 'test:all doit réussir');
console.log('e2e-smoke: OK');