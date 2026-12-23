/**
 * End-to-end MCP stdio protocol test.
 *
 * Launches `node src/index.ts` as a real stdio MCP server, performs the
 * initialize handshake, lists tools, calls all nine tools, and checks that
 * every response carries engineVersion / ruleSetId / sourceUrl / methodologyUrl.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const EXPECTED_TOOLS = [
  'cast_bazi_chart',
  'resolve_true_solar_time',
  'compare_conventions',
  'check_dst_impact',
  'check_li_chun_boundary',
  'analyze_interactions',
  'compute_luck_pillars',
  'synastry_compare',
  'get_calculation_rule',
];

function startServer() {
  const child = spawn(process.execPath, ['src/index.ts'], {
    cwd: ROOT,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let nextId = 1;
  const pending = new Map();
  const stderr = [];
  child.stderr.on('data', (d) => stderr.push(d.toString()));

  const rl = createInterface({ input: child.stdout });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  });

  const send = (method, params) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`MCP request timed out: ${method}`));
      }, 20000);
      pending.set(id, {
        resolve: (msg) => { clearTimeout(timer); resolve(msg); },
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });

  const close = () =>
    new Promise((resolve) => {
      child.once('exit', resolve);
      child.stdin.end();
    });

  return { send, close, stderr };
}

const BASE = {
  birthDate: '1990-02-04',
  birthTime: '10:00',
  timezone: 'Asia/Taipei',
  longitude: 121.5654,
  latitude: 25.033,
  gender: 'male',
};

let client;
let tools;

test.before(async () => {
  client = startServer();
  const init = await client.send('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'bazi-mcp-test', version: '1.0.0' },
  });
  assert.equal(init.result.serverInfo.name, 'bazi-mcp');
  assert.equal(init.result.serverInfo.version, '1.1.0');
  const list = await client.send('tools/list', {});
  tools = list.result.tools;
});

test.after(async () => {
  if (client) await client.close();
});

function call(name, args = {}) {
  return client.send('tools/call', { name, arguments: args });
}

function payload(resp) {
  assert.equal(resp.result.isError, undefined, `unexpected error: ${resp.result.content[0].text}`);
  return JSON.parse(resp.result.content[0].text);
}

function assertEnvelope(p, expectedPath) {
  assert.equal(p.engineVersion, '1.1.0');
  assert.equal(p.library, 'lunar-javascript@1.7.7');
  assert.equal(p.ruleSetId, 'bp.lichun.midnight.nightzi.v1');
  assert.ok(p.sourceUrl.startsWith('https://bazipattern.com/'));
  assert.equal(p.methodologyUrl, 'https://bazipattern.com/methodology');
  if (expectedPath) assert.equal(new URL(p.sourceUrl).pathname, expectedPath);
}

test('tools/list exposes exactly nine deterministic tools', () => {
  assert.deepEqual(tools.map((t) => t.name), EXPECTED_TOOLS);
  for (const t of tools) {
    assert.equal(t.inputSchema.type, 'object');
    assert.ok(t.description.length > 40);
  }
});

test('cast_bazi_chart: worked example 1990-02-04 10:00 Taipei', async () => {
  const p = payload(await call('cast_bazi_chart', BASE));
  assertEnvelope(p, '/methodology');
  const c = p.result.chart;
  assert.deepEqual(
    ['year', 'month', 'day', 'hour'].map((k) => c.pillars[k].ganZhi),
    ['己巳', '丁丑', '庚子', '辛巳'],
  );
  assert.equal(c.dayMaster.gan, '庚');
  // EoT -13.614 + longitude (+1.5654 deg × 4 = +6.262) = -7.352 min → 09:52
  assert.equal(c.time.trueSolarWall, '1990-02-04 09:52');
  assert.ok(Math.abs(c.time.correctionMinutes - (-7.3525)) < 0.01);
  assert.equal(c.engine.conventions.yearBoundary, 'lichun-exact-moment');
  assert.equal(c.qiYun.direction, 'backward');
});

test('resolve_true_solar_time: historical DST and longitude decomposition', async () => {
  const p = payload(await call('resolve_true_solar_time', {
    date: '1988-06-15', time: '12:00', timezone: 'Asia/Shanghai', longitude: 121.47,
  }));
  assertEnvelope(p, '/true-solar-time');
  assert.equal(p.result.trueSolarWall, '1988-06-15 11:05:38');
  assert.equal(p.result.daylightSavingMinutes, -60);
  assert.equal(p.result.tzOffsetMinutes, 540);
  assert.equal(p.result.standardOffsetMinutes, 480);
  assert.ok(Math.abs(p.result.correctionMinutes - (-54.361)) < 0.01);
});

test('compare_conventions: pillar changes are reported per variant', async () => {
  const p = payload(await call('compare_conventions', {
    birthDate: '1990-06-15', birthTime: '23:50', timezone: 'Asia/Shanghai', longitude: 121.47,
  }));
  assertEnvelope(p, '/blog/why-bazi-calculators-differ');
  assert.equal(p.result.variants.length, 3);
  assert.deepEqual(p.result.variants[0].changedPillars, []);
  assert.ok(p.result.variants.some((v) => v.changedPillars.length > 0));
  assert.equal(p.result.lateZiRule.dayBoundary, 'midnight');
});

test('check_dst_impact: Japan 1949 window and impact rate', async () => {
  const p = payload(await call('check_dst_impact', { country: 'japan', year: 1949 }));
  assertEnvelope(p, '/true-solar-time/japan');
  assert.equal(p.result.windows.length, 1);
  assert.equal(p.result.windows[0].startLocal, '1949-04-03 01:00');
  assert.equal(p.result.impactRates[0].id, 'japan-dst');
  assert.equal(p.result.impactRates[0].hourChangedPercent, 50.5);
});

test('check_li_chun_boundary: both directions (1990 new-year-first, 1985 lichun-first)', async () => {
  const p = payload(await call('check_li_chun_boundary', { year: 1990 }));
  assertEnvelope(p, '/boundaries');
  assert.equal(p.result.entry.first, 'lunarNewYear');
  assert.equal(p.result.entry.pillarUnderLichun, '己巳');
  assert.equal(p.result.entry.pillarUnderNewYear, '庚午');

  const q = payload(await call('check_li_chun_boundary', { year: 1985 }));
  assert.equal(q.result.entry.first, 'lichun');
  assert.equal(q.result.entry.pillarUnderLichun, '乙丑');
  assert.equal(q.result.entry.pillarUnderNewYear, '甲子');
});

test('analyze_interactions: pair hits with no composite score', async () => {
  const p = payload(await call('analyze_interactions', BASE));
  assertEnvelope(p, '/methodology');
  assert.equal(p.result.count, p.result.hits.length);
  assert.ok(p.result.count > 0);
  assert.equal('score' in p.result, false);
});

test('compute_luck_pillars: Qi Yun and eight ten-year blocks', async () => {
  const p = payload(await call('compute_luck_pillars', BASE));
  assertEnvelope(p, '/luck-pillars');
  assert.equal(p.result.qiYun.direction, 'backward');
  assert.equal(p.result.luckPillars.length, 8);
  assert.ok(p.result.solarTerm.passedJie);
});

test('synastry_compare: two charts, cross hits, no score', async () => {
  const p = payload(await call('synastry_compare', {
    personA: BASE,
    personB: {
      birthDate: '1990-06-15', birthTime: '12:00',
      timezone: 'Asia/Shanghai', longitude: 121.47, gender: 'female',
    },
  }));
  assertEnvelope(p, '/compatibility');
  assert.ok(p.result.synastry.cross.length > 0);
  assert.equal('score' in p.result.synastry, false);
});

test('get_calculation_rule: catalogue and single rule', async () => {
  const all = payload(await call('get_calculation_rule', {}));
  assertEnvelope(all, '/methodology');
  assert.ok(all.result.rules.length >= 14);
  assert.equal(all.result.vendorSha256, '9750324bfe1aa63c146f8c72b1143df924466c11c8a5277d7d9225c541a18aaa');
  const one = payload(await call('get_calculation_rule', { ruleId: 'bp.year.lichun-exact-moment' }));
  assertEnvelope(one, '/boundaries');
  assert.equal(one.result.rule.value, 'lichun-exact-moment');
});

test('invalid inputs return isError with a clear message', async () => {
  const r1 = await call('cast_bazi_chart', { birthDate: '1990-02-04', timezone: 'Mars/Olympus' });
  assert.equal(r1.result.isError, true);
  assert.match(JSON.parse(r1.result.content[0].text).error, /IANA/);
  const r2 = await call('check_li_chun_boundary', { year: 1800 });
  assert.equal(r2.result.isError, true);
  const r3 = await call('get_calculation_rule', { ruleId: 'bp.nonexistent' });
  assert.equal(r3.result.isError, true);
});

test('stdio stays clean: no diagnostic noise on stderr', () => {
  assert.equal(client.stderr.join('').trim(), '');
});
