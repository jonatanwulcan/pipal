import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../pwa/public');

const jsFiles = dir => readdirSync(join(PUBLIC, dir)).filter(f => f.endsWith('.js')).map(f => join(PUBLIC, dir, f));

function localImports(file) {
  const src = readFileSync(file, 'utf8');
  const specs = [...src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(?\s*['"]([^'"]+)['"]/g)]
    .map(m => m[1] ?? m[2]);
  return specs.filter(s => s.startsWith('.') || s.startsWith('/'))
    .map(s => s.startsWith('/') ? join(PUBLIC, s) : resolve(dirname(file), s));
}

const inDir = (path, dir) => relative(join(PUBLIC, dir), path).split('/')[0] !== '..' && !relative(join(PUBLIC, dir), path).startsWith('..');

test('core does not depend on actions', () => {
  for (const file of jsFiles('core'))
    for (const imp of localImports(file))
      assert.ok(!inDir(imp, 'actions'), `${relative(PUBLIC, file)} imports ${relative(PUBLIC, imp)}`);
});

test('actions depend only on core, not on each other', () => {
  for (const file of jsFiles('actions'))
    for (const imp of localImports(file))
      assert.ok(inDir(imp, 'core'), `${relative(PUBLIC, file)} imports ${relative(PUBLIC, imp)}`);
});
