// Runs every test file and fails if any of them failed (no short-circuit).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
let failed = 0;
for (const args of [['run.js'], ['--test', 'input.js', 'safety.js', 'rami-heavy.js', 'rami-round2.js']]) {
  const r = spawnSync(process.execPath, args.map((a) => (a.endsWith('.js') ? path.join(dir, a) : a)), { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
