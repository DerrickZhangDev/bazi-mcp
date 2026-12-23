#!/usr/bin/env node
/**
 * Compile the npm-publishable runtime into dist/.
 *
 * Why a build step: Node refuses native TypeScript type stripping for files under
 * node_modules (ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING), so shipping src/*.ts
 * as the package bin makes `npx -y @bazipattern/bazi-mcp` fail on every install.
 * Compiling to plain ES2022 JS removes that dependency on Node internals.
 *
 * dist/ is self-contained: compiled JS keeps the same relative layout as source,
 * so src/rules.ts -> ../data/sync-manifest.json resolves to dist/data/... and
 * engine/chart.ts -> ../vendor/lunar-javascript/lunar.js to dist/vendor/...
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');

rmSync(DIST, { recursive: true, force: true });

const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const result = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.build.json'], {
  cwd: ROOT,
  stdio: 'inherit',
});
if (result.status !== 0) process.exit(result.status ?? 1);

const copy = (rel) => {
  const to = join(DIST, rel);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(join(ROOT, rel), to);
};

// Runtime assets referenced via relative paths or static imports
for (const rel of [
  'lib/true-solar-time.js',
  'lib/true-solar-time.d.ts',
  'vendor/lunar-javascript/lunar.js',
  'vendor/lunar-javascript/package.json',
]) {
  copy(rel);
}
for (const name of readdirSync(join(ROOT, 'data'))) {
  if (name.endsWith('.json')) copy(`data/${name}`);
}

// The root package.json declares "type": "module"; dist/vendor/lunar-javascript/package.json
// declares "type": "commonjs", so the UMD calendar library stays loadable as before.
const entry = join(DIST, 'src', 'index.js');
const head = readFileSync(entry, 'utf8').slice(0, 60);
if (!head.startsWith('#!/usr/bin/env node')) {
  throw new Error('dist/src/index.js lost its shebang — cannot be used as an MCP bin');
}

// Fail loudly if any emitted .js still carries a .ts import specifier
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'vendor') continue;
    if (name.endsWith('.js')) {
      const text = readFileSync(p, 'utf8');
      if (/from\s+['"][^'"]+\.ts['"]|import\s*\(\s*['"][^'"]+\.ts['"]/.test(text)) {
        throw new Error(`Unrewritten .ts import in ${p}`);
      }
    } else if (statSync(p).isDirectory()) {
      walk(p);
    }
  }
};
walk(DIST);

// dist/ has its own package.json so the tarball is self-describing even if the
// root package.json is excluded from a downstream bundler's resolution.
writeFileSync(join(DIST, 'package.json'), JSON.stringify({ type: 'module' }, null, 2) + '\n');
console.log('build: dist/src/index.js + engine, lib, vendor, data ready');
