#!/usr/bin/env node
/**
 * Sync the deterministic engine, vendored calendar library, datasets and the
 * 169-case engine self-test from the production repository into this MCP repo.
 *
 * Usage:
 *   node scripts/sync-engine.mjs [--source=D:/AI-web-overseas/zhanghe/bazi-blueprint]
 *
 * Rules:
 *   - Byte-for-byte copy for engine, vendor, data and the zero-dependency lib.
 *   - The only rewrite is the import path prefix in the copied self-test,
 *     because its relative layout in the production repo differs. No assertion
 *     or test case is touched.
 *   - Assert the vendored lunar.js sha256 against the registered value in the
 *     production repo's src/lib/vendor-integrity.ts (single source of truth).
 *   - Write data/sync-manifest.json with a hash of every synced file and the
 *     production HEAD commit, so anyone can verify provenance.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const arg = process.argv.find((a) => a.startsWith('--source='));
const SITE = arg ? arg.slice('--source='.length) : 'D:/AI-web-overseas/zhanghe/bazi-blueprint';
const OSS = join(dirname(SITE), 'bazi-solar-time');

try { readFileSync(join(SITE, 'src/engine/chart.ts')); }
catch { throw new Error(`Not a bazi-blueprint checkout: ${SITE}`); }

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/* ------------------------------------------------------------------ *
 * 1. Verify the vendored calendar library against the registered value
 * ------------------------------------------------------------------ */
const integritySrc = readFileSync(join(SITE, 'src/lib/vendor-integrity.ts'), 'utf8');
const registered = integritySrc.match(/VENDOR_SHA256_REGISTERED\s*=\s*'([0-9a-f]{64})'/)?.[1];
if (!registered) throw new Error('Cannot read VENDOR_SHA256_REGISTERED from production repo');

if (existsSync(join(ROOT, 'engine/vendor'))) {
  throw new Error('Stale engine/vendor directory found — remove it: vendor/ lives beside engine/');
}
const vendorPath = join(SITE, 'src/vendor/lunar-javascript/lunar.js');
const vendorHash = sha256(readFileSync(vendorPath));
if (vendorHash !== registered) {
  throw new Error(`Vendored lunar.js hash mismatch\n  expected ${registered}\n  actual   ${vendorHash}`);
}

/* ------------------------------------------------------------------ *
 * 2. Copy list (source repo → destination repo)
 * ------------------------------------------------------------------ */
const ENGINE_FILES = [
  'annual-pillars.ts',
  'chart.ts',
  'constants.ts',
  'index.ts',
  'interactions.ts',
  'luck-pillars.ts',
  'ruleset.ts',
  'selftest-cases.ts',
  'solar-time.ts',
  'synastry.ts',
  'types.ts',
  'version.ts',
  'zodiac-pairing.ts',
];

const copies = [
  ...ENGINE_FILES.map((f) => [join(SITE, 'src/engine', f), join(ROOT, 'engine', f)]),
  ...['lunar.js', 'lunar.d.ts', 'LICENSE'].map((f) => [
    join(SITE, 'src/vendor/lunar-javascript', f),
    join(ROOT, 'vendor/lunar-javascript', f),
  ]),
  ...['dst-impact.json', 'lichun-vs-lunar-new-year-1901-2099.json'].map((f) => [
    join(SITE, 'src/content/data', f),
    join(ROOT, 'data', f),
  ]),
  [join(SITE, 'src/engine/__tests__/selftest.mts'), join(ROOT, 'test/engine-selftest.mts')],
  [join(SITE, 'src/features/concept-tools/day-master-spokes.ts'), join(ROOT, 'test/fixtures/day-master-spokes.ts')],
  [join(SITE, 'src/features/concept-tools/content.ts'), join(ROOT, 'test/fixtures/content.ts')],
  [join(OSS, 'src/true-solar-time.js'), join(ROOT, 'lib/true-solar-time.js')],
  [join(OSS, 'src/true-solar-time.d.ts'), join(ROOT, 'lib/true-solar-time.d.ts')],
  [join(OSS, 'test-vectors.json'), join(ROOT, 'test/vectors.json')],
];

const manifest = [];
for (const [from, to] of copies) {
  const buf = readFileSync(from);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  const written = readFileSync(to);
  const hash = sha256(written);
  if (hash !== sha256(buf)) throw new Error(`Copy verification failed: ${relative(ROOT, to)}`);
  manifest.push({
    file: relative(ROOT, to).replace(/\\/g, '/'),
    source: relative(SITE, from).replace(/\\/g, '/'),
    sha256: hash,
    bytes: written.length,
  });
}

/* ------------------------------------------------------------------ *
 * 3. CommonJS boundary marker for the UMD lunar.js
 *
 * The root package is ESM ("type": "module"), but lunar.js 1.7.7 is a UMD
 * bundle whose CommonJS branch assigns module.exports. Without this marker
 * Node loads it as ESM and `import lunarJs from ...` fails with
 * "does not provide an export named 'default'". The vendored file itself
 * stays byte-for-byte identical to the registered sha256.
 * ------------------------------------------------------------------ */
const marker = join(ROOT, 'vendor/lunar-javascript/package.json');
writeFileSync(marker, '{"type": "commonjs"}\n');
manifest.push({
  file: relative(ROOT, marker).replace(/\\/g, '/'),
  source: 'generated: CommonJS boundary marker for UMD lunar.js',
  sha256: sha256(readFileSync(marker)),
  bytes: readFileSync(marker).length,
});

/* ------------------------------------------------------------------ *
 * 4. Rewrite ONLY the relative import prefixes in the copied selftest
 * ------------------------------------------------------------------ */
const SELFTEST = join(ROOT, 'test/engine-selftest.mts');
const IMPORTS = {
  "../../vendor/lunar-javascript/lunar.js": "../vendor/lunar-javascript/lunar.js",
  "../selftest-cases.ts": "../engine/selftest-cases.ts",
  "../chart.ts": "../engine/chart.ts",
  "../constants.ts": "../engine/constants.ts",
  "../solar-time.ts": "../engine/solar-time.ts",
  "../annual-pillars.ts": "../engine/annual-pillars.ts",
  "../interactions.ts": "../engine/interactions.ts",
  "../types.ts": "../engine/types.ts",
  "../synastry.ts": "../engine/synastry.ts",
  "../zodiac-pairing.ts": "../engine/zodiac-pairing.ts",
  "../../features/concept-tools/day-master-spokes.ts": "./fixtures/day-master-spokes.ts",
  "../../features/concept-tools/content.ts": "./fixtures/content.ts",
};
let testSrc = readFileSync(SELFTEST, 'utf8');
for (const [from, to] of Object.entries(IMPORTS)) {
  const needle = `from '${from}'`;
  const n = testSrc.split(needle).length - 1;
  if (n !== 1) throw new Error(`selftest import anchor '${from}' expected 1, got ${n}`);
  testSrc = testSrc.replace(needle, `from '${to}'`);
}
const allowed = new Set([...Object.values(IMPORTS), 'node:test', 'node:assert/strict']);
const found = [...testSrc.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
const unmapped = found.filter((f) => !allowed.has(f));
if (unmapped.length) throw new Error(`selftest has unmapped imports: ${unmapped.join(', ')}`);
writeFileSync(SELFTEST, testSrc, 'utf8');

const selftestHash = sha256(readFileSync(SELFTEST));
const entry = manifest.find((m) => m.file === 'test/engine-selftest.mts');
entry.sha256 = selftestHash;
entry.bytes = Buffer.byteLength(testSrc);
entry.importPathsRewritten = Object.keys(IMPORTS).length;

let head = 'unknown';
try { head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: SITE, encoding: 'utf8' }).trim(); } catch {}

writeFileSync(
  join(ROOT, 'data/sync-manifest.json'),
  JSON.stringify(
    {
      sourceRepository: 'DerrickZhangDev/bazi-blueprint',
      sourceCommit: head,
      sourceOssRepository: 'DerrickZhangDev/bazi-solar-time',
      vendorSha256Registered: registered,
      files: manifest,
    },
    null,
    2,
  ) + '\n',
);

console.log(`synced ${manifest.length} files from ${head.slice(0, 7)}`);
console.log(`vendored lunar.js sha256 verified: ${registered}`);
console.log(`selftest import paths rewritten: ${Object.keys(IMPORTS).length} (assertions untouched)`);
