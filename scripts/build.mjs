import { cp, mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const output = resolve(root, 'www');
const required = ['index.html', 'accessibility.js', 'backend-config.js', 'manifest.webmanifest', 'service-worker.js', 'icons'];
for (const item of required) {
  try { await access(resolve(root, item), constants.R_OK); }
  catch { throw new Error(`Required web asset is missing: ${item}`); }
}
await mkdir(output, { recursive: true });
for (const item of required) {
  await cp(resolve(root, item), resolve(output, item), { recursive: true, force: true });
}
console.log('ALLPATH web assets copied to www/.');
