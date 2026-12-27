import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const assets = ['index.html', 'style.css', 'app.mjs', 'input.mjs', 'diagnosis.mjs'];
const output = 'dist';

for (const asset of assets) {
  const source = await readFile(asset, 'utf8');
  if (!source.trim()) throw new Error('Empty asset: ' + asset);
  if (asset.endsWith('.mjs')) {
    execFileSync(process.execPath, ['--check', asset], { stdio: 'inherit' });
  }
  const references = asset === 'index.html'
    ? source.matchAll(/(?:href|src)="\.\/([^"]+)"/g)
    : source.matchAll(/from '\.\/([^']+)'/g);
  for (const [, path] of references) {
    if (!assets.includes(path)) throw new Error('Missing build asset: ' + path);
  }
}

await mkdir(output, { recursive: true });
for (const asset of assets) await copyFile(asset, join(output, asset));
console.log('Built ' + assets.length + ' static assets in ' + output);