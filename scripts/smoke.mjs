#!/usr/bin/env node
/**
 * Fast pre-publish smoke:
 *  1. Verify every synced file against data/sync-manifest.json (incl. lunar.js sha256).
 *  2. Start the built stdio server (dist/src/index.js — the exact shipped artifact)
 *     and assert the worked example chart.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const manifest = JSON.parse(readFileSync(ROOT + 'data/sync-manifest.json', 'utf8'));
for (const entry of manifest.files) {
  const actual = sha256(readFileSync(ROOT + entry.file));
  assert.equal(actual, entry.sha256, `provenance mismatch: ${entry.file}`);
}
console.log(`provenance: ${manifest.files.length} files match ${manifest.sourceCommit.slice(0, 7)}`);

const child = spawn(process.execPath, ['dist/src/index.js'], { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'] });
let nextId = 1;
const pending = new Map();
const stderr = [];
child.stderr.on('data', (d) => stderr.push(d.toString()));
createInterface({ input: child.stdout }).on('line', (line) => {
  const msg = JSON.parse(line);
  if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});

try {
  await send('initialize', {
    protocolVersion: '2024-11-05', capabilities: {},
    clientInfo: { name: 'smoke', version: '1' },
  });
  const list = await send('tools/list', {});
  assert.equal(list.result.tools.length, 9);
  const chart = await send('tools/call', {
    name: 'cast_bazi_chart',
    arguments: {
      birthDate: '1990-02-04', birthTime: '10:00',
      timezone: 'Asia/Taipei', longitude: 121.5654, gender: 'male',
    },
  });
  const p = JSON.parse(chart.result.content[0].text);
  assert.deepEqual(
    ['year', 'month', 'day', 'hour'].map((k) => p.result.chart.pillars[k].ganZhi),
    ['己巳', '丁丑', '庚子', '辛巳'],
  );
  assert.equal(p.engineVersion, '1.1.0');
  assert.equal(p.methodologyUrl, 'https://bazipattern.com/methodology');
  assert.equal(stderr.join('').trim(), '');
  console.log('stdio: 9 tools, worked example 己巳 丁丑 庚子 辛巳, clean stderr');
} finally {
  child.stdin.end();
}
