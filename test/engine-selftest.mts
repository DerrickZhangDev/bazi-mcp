/**
 * Engine self-test — validates the SHIPPED engine (src/engine) end-to-end.
 * Run: node src/engine/__tests__/selftest.mts
 *
 * Coverage:
 *  A. 9 external almanac anchors (through computeChart, true-solar off)
 *  B. Hand-written tables vs lunar-javascript's own tables (十神/藏干/纳音/五行/生肖)
 *  C. Independent 五鼠遁 hour oracle over a seeded case set
 *  D. Day pillar +1/day sequence
 *  E. Year pillar switches exactly at lichun (sampled 1900-2100)
 *  F. Month pillar switches at every 节 (2018-2027) + 五虎遁 + 春节 non-boundary
 *  G. True solar time: EoT sanity, historical DST offsets, standard offset, longitude correction,
 *     DST removal, the UTC+longitude+EoT physical invariant, e2e chart
 *  H. Unknown-time degraded mode
 *  I. Input validation errors
 *  J. Luck pillars: direction rule + sequence stepping + 起运 vs library Yun/DaYun oracle
 *  K. Annual pillars + branch interactions (A2)
 *  L. Synastry — cross-chart relations (A3)
 *  M. Day-master spoke pages: the ten-example invariant (A4+)
 *  N. Zodiac pairing: full 12×12 classification counts, symmetry, cross-source agreement (A4+)
 *  O. Defensive input: a missing (undefined) longitude behaves exactly like an explicit null
 */
import lunarJs from '../vendor/lunar-javascript/lunar.js';
// 向公众公布的自测规模（/methodology 页印的就是它）——结尾会硬断言实跑数与它一致
import { SELFTEST_CASES } from '../engine/selftest-cases.ts';
import { computeChart } from '../engine/chart.ts';
import { GAN, ZHI, ZHI_HIDDEN_GAN, NA_YIN, GAN_WU_XING, ZHI_WU_XING, ZHI_SHENG_XIAO, GAN_YIN_YANG, shiShen, JIA_ZI_60 } from '../engine/constants.ts';
// 日主专页的示例盘数据（纯数据模块，只 import type，运行时无别名依赖）
import { DAY_MASTER_SPOKES } from './fixtures/day-master-spokes.ts';
import { equationOfTimeMinutes, standardOffsetMinutes, tzOffsetMinutes, resolveTrueSolarTime } from '../engine/solar-time.ts';
import { annualPillar, buildLuckTimeline } from '../engine/annual-pillars.ts';
import {
  analyzeInteractions,
  branchPairRelations,
  stemPairRelations,
  BRANCH_CLASHES,
  BRANCH_COMBINATIONS,
  BRANCH_DIRECTIONS,
  BRANCH_HARMS,
  BRANCH_PUNISHMENTS,
  BRANCH_SELF_PUNISHMENTS,
  BRANCH_TRINES,
  STEM_CLASHES,
  STEM_COMBINATIONS,
} from '../engine/interactions.ts';
import type { BirthInput } from '../engine/types.ts';
import { synastry, fromChart, elementLink, crossInteractions, ELEMENT_ORDER } from '../engine/synastry.ts';
import { ZODIACS, zodiacPairing, zodiacPairingStats, zodiacOfYear, zodiacByAnimal } from '../engine/zodiac-pairing.ts';
// 跨源一致性检查：生肖英文名必须与概念页的展示表同源（两处不一致 = 用户在两个页面看到两个答案）
import { BRANCHES as CONCEPT_BRANCHES } from './fixtures/content.ts';

const { Solar, LunarUtil } = lunarJs;

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(`${name}${detail ? ' — ' + detail : ''}`);
  }
}

const BASE_INPUT: BirthInput = {
  birthDate: '1990-06-15',
  birthTime: '12:00',
  timezone: 'Asia/Shanghai',
  longitude: null,
  latitude: null,
  gender: null,
  useTrueSolarTime: false,
};

function chartOf(over: Partial<BirthInput> & { birthDate: string; birthTime: string | null }) {
  return computeChart({ ...BASE_INPUT, ...over });
}

// ---------------- A. external anchors ----------------
const anchors: { label: string; over: Partial<BirthInput> & { birthDate: string; birthTime: string | null }; expect: Record<string, string> }[] = [
  { label: '2024-02-04 16:25 (pre-lichun)', over: { birthDate: '2024-02-04', birthTime: '16:25' }, expect: { year: '癸卯', month: '乙丑', day: '戊戌', hour: '庚申' } },
  { label: '2024-02-04 16:30 (post-lichun)', over: { birthDate: '2024-02-04', birthTime: '16:30' }, expect: { year: '甲辰', month: '丙寅', day: '戊戌', hour: '庚申' } },
  { label: '2024-02-04 00:00 (戊日子时)', over: { birthDate: '2024-02-04', birthTime: '00:00' }, expect: { hour: '壬子' } },
  { label: '2024-02-04 11:30 (戊日午时)', over: { birthDate: '2024-02-04', birthTime: '11:30' }, expect: { hour: '戊午' } },
  { label: '2024-02-04 15:30 (戊日申时)', over: { birthDate: '2024-02-04', birthTime: '15:30' }, expect: { hour: '庚申' } },
  { label: '2024-02-04 23:30 (晚子时按次日起时)', over: { birthDate: '2024-02-04', birthTime: '23:30' }, expect: { hour: '甲子' } },
  { label: '1949-10-01 14:00', over: { birthDate: '1949-10-01', birthTime: '14:00' }, expect: { year: '己丑', month: '癸酉', day: '甲子', hour: '辛未' } },
  { label: '1949-10-01 00:30', over: { birthDate: '1949-10-01', birthTime: '00:30' }, expect: { hour: '甲子' } },
  { label: '1949-10-01 22:30', over: { birthDate: '1949-10-01', birthTime: '22:30' }, expect: { hour: '乙亥' } },
];
for (const a of anchors) {
  const c = chartOf(a.over);
  for (const [k, v] of Object.entries(a.expect)) {
    const got = k === 'year' ? c.pillars.year.ganZhi : k === 'month' ? c.pillars.month.ganZhi : k === 'day' ? c.pillars.day.ganZhi : c.pillars.hour?.ganZhi;
    check(`anchor ${a.label} ${k}`, got === v, `expected ${v} got ${got}`);
  }
}

// ---------------- B. tables vs library ----------------
{
  let ssOk = 0;
  for (const d of GAN) for (const o of GAN) {
    if (shiShen(d, o) === LunarUtil.SHI_SHEN[d + o]) ssOk++;
  }
  check('十神表 100 对全部匹配 LunarUtil.SHI_SHEN', ssOk === 100, `${ssOk}/100`);

  let hgOk = 0;
  for (const z of ZHI) {
    const lib = LunarUtil.ZHI_HIDE_GAN[z];
    if (lib && lib.length === ZHI_HIDDEN_GAN[z].length && lib.every((g, i) => g === ZHI_HIDDEN_GAN[z][i])) hgOk++;
  }
  check('藏干表 12 支匹配 LunarUtil.ZHI_HIDE_GAN', hgOk === 12, `${hgOk}/12`);

  let nyOk = 0;
  const nyDiffs: string[] = [];
  // 砂中金/沙中金 为常见异体写法（ljs 用"沙"），比对时归一
  const norm = (s: string) => s.replace(/砂/g, '沙');
  for (const jz of JIA_ZI_60) {
    const lib = LunarUtil.NAYIN[jz];
    if (norm(NA_YIN[jz]) === norm(lib)) nyOk++;
    else nyDiffs.push(`${jz}: mine=${NA_YIN[jz]} lib=${lib}`);
  }
  check('纳音表 60 甲子匹配 LunarUtil.NAYIN（砂/沙异体归一）', nyOk === 60, nyDiffs.slice(0, 5).join('; '));

  let wxOk = 0;
  for (const g of GAN) if (GAN_WU_XING[g] === LunarUtil.WU_XING_GAN[g]) wxOk++;
  for (const z of ZHI) if (ZHI_WU_XING[z] === LunarUtil.WU_XING_ZHI[z]) wxOk++;
  check('五行表 22 项匹配 LunarUtil', wxOk === 22, `${wxOk}/22`);

  let sxOk = 0;
  for (let i = 0; i < 12; i++) if (ZHI_SHENG_XIAO[ZHI[i]] === LunarUtil.SHENGXIAO[i + 1]) sxOk++;
  check('生肖表 12 项匹配 LunarUtil.SHENGXIAO', sxOk === 12, `${sxOk}/12`);
}

// ---------------- C. independent hour oracle ----------------
{
  function mulberry32(seed: number) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20261013);
  let diffs = 0;
  let n = 0;
  const hours = [23, 0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
  for (let i = 0; i < 120; i++) {
    const y = 1930 + Math.floor(rand() * 170);
    const m = 1 + Math.floor(rand() * 12);
    const d = 1 + Math.floor(rand() * 28);
    const h = hours[Math.floor(rand() * hours.length)];
    const mi = Math.floor(rand() * 60);
    const c = chartOf({ birthDate: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, birthTime: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}` });
    const dayGz = c.pillars.day.ganZhi;
    // next day pillar for the late-zi oracle
    const nd = new Date(Date.UTC(y, m - 1, d + 1, 12, 0));
    const nextDay = chartOf({ birthDate: `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, '0')}-${String(nd.getUTCDate()).padStart(2, '0')}`, birthTime: '12:00' }).pillars.day.ganZhi;
    const branch = Math.floor((h * 60 + mi + 60) / 120) % 12;
    const useGz = h === 23 ? nextDay : dayGz;
    const dayGan = GAN.indexOf(useGz[0] as never);
    const startStem = [0, 2, 4, 6, 8][dayGan % 5];
    const oracle = GAN[(startStem + branch) % 10] + ZHI[branch];
    n++;
    if (oracle !== c.pillars.hour?.ganZhi) {
      diffs++;
      if (diffs <= 5) failures.push(`hour oracle ${y}-${m}-${d} ${h}:${mi} day=${dayGz} ljs=${c.pillars.hour?.ganZhi} oracle=${oracle}`);
    }
  }
  check(`时柱五鼠遁 oracle ${n} 例`, diffs === 0, `${diffs} diffs`);
}

// ---------------- D. day sequence ----------------
{
  const start = chartOf({ birthDate: '2020-01-01', birthTime: '12:00' }).pillars.day.ganZhi;
  const startIdx = JIA_ZI_60.indexOf(start);
  let fails = 0;
  for (let i = 1; i <= 500; i++) {
    const t = new Date(Date.UTC(2020, 0, 1 + i, 12, 0));
    const ds = `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
    const gz = chartOf({ birthDate: ds, birthTime: '12:00' }).pillars.day.ganZhi;
    if (JIA_ZI_60.indexOf(gz) !== (startIdx + i) % 60) fails++;
  }
  check('日柱 500 天逐日 +1 且合 60 甲子', fails === 0, `${fails} fails`);
}

// ---------------- E. year switch at lichun ----------------
{
  let fails = 0;
  const details: string[] = [];
  for (let y = 1900; y <= 2100; y += 5) {
    const dt = Solar.fromYmd(y, 1, 1).getLunar().getJieQiTable()['立春'];
    if (!dt) continue;
    const moment = new Date(Date.UTC(dt.getYear(), dt.getMonth() - 1, dt.getDay(), dt.getHour(), dt.getMinute()));
    const before = new Date(moment.getTime() - 60000);
    const after = new Date(moment.getTime() + 60000);
    const fmt = (x: Date) => `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')} ${String(x.getUTCHours()).padStart(2, '0')}:${String(x.getUTCMinutes()).padStart(2, '0')}`;
    const b = chartOf({ birthDate: fmt(before).slice(0, 10), birthTime: fmt(before).slice(11) }).pillars.year.ganZhi;
    const a = chartOf({ birthDate: fmt(after).slice(0, 10), birthTime: fmt(after).slice(11) }).pillars.year.ganZhi;
    const bi = JIA_ZI_60.indexOf(b), ai = JIA_ZI_60.indexOf(a);
    if (ai !== (bi + 1) % 60) {
      fails++;
      if (details.length < 5) details.push(`${y} lichun=${dt.toYmdHms()} before=${b} after=${a}`);
    }
  }
  check('年柱在立春时刻切换（1900-2100 抽样 41 年）', fails === 0, details.join('; '));
}

// ---------------- F. month switch at every jie ----------------
{
  const JIE_KEYS = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
  const ZHI_BY_JIE: Record<string, string> = { 立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑' };
  const HU_START: Record<string, string> = { 甲: '丙', 己: '丙', 乙: '戊', 庚: '戊', 丙: '庚', 辛: '庚', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲' };
  let fails = 0;
  const details: string[] = [];
  for (let y = 2018; y <= 2027; y++) {
    const table = Solar.fromYmd(y, 1, 1).getLunar().getJieQiTable();
    for (const key of JIE_KEYS) {
      const dt = table[key];
      if (!dt) continue;
      const moment = new Date(Date.UTC(dt.getYear(), dt.getMonth() - 1, dt.getDay(), dt.getHour(), dt.getMinute()));
      const before = new Date(moment.getTime() - 60000);
      const after = new Date(moment.getTime() + 60000);
      const fmt = (x: Date) => `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')}`;
      const fmtT = (x: Date) => `${String(x.getUTCHours()).padStart(2, '0')}:${String(x.getUTCMinutes()).padStart(2, '0')}`;
      const bm = chartOf({ birthDate: fmt(before), birthTime: fmtT(before) }).pillars.month.ganZhi;
      const am = chartOf({ birthDate: fmt(after), birthTime: fmtT(after) }).pillars.month.ganZhi;
      const ay = chartOf({ birthDate: fmt(after), birthTime: fmtT(after) }).pillars.year.ganZhi;
      if (bm === am) { fails++; if (details.length < 5) details.push(`${y} ${key}: month did not change`); continue; }
      if (am[1] !== ZHI_BY_JIE[key]) { fails++; if (details.length < 5) details.push(`${y} ${key}: branch ${am[1]} != ${ZHI_BY_JIE[key]}`); continue; }
      // 五虎遁
      const yearGan = ay[0];
      const startStem = HU_START[yearGan];
      const startIdx = GAN.indexOf(startStem as never);
      const bIdx = ZHI.indexOf(am[1] as never);
      const expectStem = GAN[(startIdx + ((bIdx - 2 + 12) % 12)) % 10];
      if (am[0] !== expectStem) { fails++; if (details.length < 5) details.push(`${y} ${key}: 五虎遁 expected ${expectStem}${am[1]} got ${am}`); }
    }
  }
  // month must NOT change at 春节
  {
    const a = chartOf({ birthDate: '2024-02-09', birthTime: '12:00' }).pillars.month.ganZhi;
    const b = chartOf({ birthDate: '2024-02-11', birthTime: '12:00' }).pillars.month.ganZhi;
    if (a !== b) { fails++; details.push('month changed across 春节'); }
  }
  check('月柱在每个节时刻切换 + 五虎遁（120 节，2018-2027）', fails === 0, details.join('; '));
}

// ---------------- G. true solar time ----------------
{
  // EoT sanity: sun slowest ~Feb 11 (-14.2min), fastest ~Nov 3 (+16.4min)
  const feb = equationOfTimeMinutes(new Date(Date.UTC(2024, 1, 11, 12)));
  const nov = equationOfTimeMinutes(new Date(Date.UTC(2024, 10, 3, 12)));
  check('均时差 2/11 ≈ -14.2min', Math.abs(feb - -14.2) < 0.3, `got ${feb.toFixed(2)}`);
  check('均时差 11/3 ≈ +16.4min', Math.abs(nov - 16.4) < 0.3, `got ${nov.toFixed(2)}`);

  // historical DST offsets (minutes east of UTC)
  check('China 1986-07 DST offset +540', tzOffsetMinutes('Asia/Shanghai', new Date(Date.UTC(1986, 6, 15, 12))) === 540);
  check('China 1986-01 standard offset +480', tzOffsetMinutes('Asia/Shanghai', new Date(Date.UTC(1986, 0, 15, 12))) === 480);
  check('China 2024 standard offset +480', tzOffsetMinutes('Asia/Shanghai', new Date(Date.UTC(2024, 6, 15, 12))) === 480);
  check('US New_York 1986-07 DST offset -240', tzOffsetMinutes('America/New_York', new Date(Date.UTC(1986, 6, 15, 12))) === -240);
  check('US New_York 1986-01 standard offset -300', tzOffsetMinutes('America/New_York', new Date(Date.UTC(1986, 0, 15, 12))) === -300);
  check('US New_York 1918 first DST year +... offset -240', tzOffsetMinutes('America/New_York', new Date(Date.UTC(1918, 6, 15, 12))) === -240);

  // longitude correction: Beijing (116.4E) vs standard meridian 120E → -14.4min
  const r = resolveTrueSolarTime({ year: 2024, month: 6, day: 15, hour: 12, minute: 0 }, 'Asia/Shanghai', 116.4);
  check('经度校正 (116.4-120)*4 = -14.4min', Math.abs(r.longitudeCorrectionMinutes - -14.4) < 0.01, `got ${r.longitudeCorrectionMinutes}`);
  check('UTC 12:00 CST = 04:00Z', r.utc.toISOString() === '2024-06-15T04:00:00.000Z', r.utc.toISOString());

  // 时区的标准偏移必须取 1 月/7 月偏移中**数值较小**者：夏令时只会把偏移数值推大。
  // （曾经比较绝对值 → 西经时区取到夏令时偏移，标准经线偏东 15°，经度项固定差 −60 分。）
  check('标准偏移：纽约 1990 = -300（不是夏令时的 -240）', standardOffsetMinutes('America/New_York', new Date(Date.UTC(1990, 0, 15, 15))) === -300);
  check('标准偏移：柏林 1990 = +60', standardOffsetMinutes('Europe/Berlin', new Date(Date.UTC(1990, 6, 4, 8))) === 60);
  check('标准偏移：悉尼 1990 = +600（南半球，1 月才是夏令时）', standardOffsetMinutes('Australia/Sydney', new Date(Date.UTC(1990, 0, 15, 1))) === 600);
  check('标准偏移：中国 1990 = +480（夏令时 +540 不算标准）', standardOffsetMinutes('Asia/Shanghai', new Date(Date.UTC(1990, 5, 15, 4))) === 480);
  check('标准偏移：首尔 1955 = +510（127°30′ 旧标准经线）', standardOffsetMinutes('Asia/Seoul', new Date(Date.UTC(1955, 5, 1, 0))) === 510);

  // 夏令时调整 = 标准偏移 − 该时刻偏移。非零时必须从时钟读数里扣掉，
  // 否则那一小时会原样落进喂给四柱的时间。
  {
    const dstCases: [string, string, Date, number][] = [
      ['纽约 1 月（无夏令时）', 'America/New_York', new Date(Date.UTC(1990, 0, 15, 15)), 0],
      ['柏林 7 月（夏令时中）', 'Europe/Berlin', new Date(Date.UTC(1990, 6, 4, 8)), -60],
      ['首尔 1988-06（夏令时中）', 'Asia/Seoul', new Date(Date.UTC(1988, 5, 15, 0)), -60],
      ['中国 1990-06（夏令时中）', 'Asia/Shanghai', new Date(Date.UTC(1990, 5, 15, 4)), -60],
      ['悉尼 1 月（南半球夏令时中）', 'Australia/Sydney', new Date(Date.UTC(1990, 0, 15, 1)), -60],
    ];
    for (const [label, tz, at, expected] of dstCases) {
      const r = resolveTrueSolarTime(
        { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate(), hour: 12, minute: 0 },
        tz,
        0,
      );
      // 用 at 所在年份/月份的偏移做判据（wall 的取值不影响 dst 的正负）
      const dst = r.standardOffsetMinutes - tzOffsetMinutes(tz, at);
      check(`夏令时调整：${label} = ${expected}min`, dst === expected, `got ${dst}`);
    }
  }

  // 物理参照不变量（本轮新增，也是抓上面那个缺陷的闸门）：
  // 真太阳时 ≡ UTC 瞬间 + 经度×4min + 均时差 —— 与时区规则无关，
  // 因为「标准偏移」在经度项与夏令时项里各出现一次、正负相消。
  // 旧的实现两处都没消干净（经度项用了错的基准偏移、重建时又用了夏令时偏移），
  // 而当时的用例只断言原始偏移与北京经度校正，全绿也漏掉了。
  {
    const physCases: [string, number, number, number, number, number, string, number][] = [
      // label,                    y,    m,  d,   h,  mi, tz,                longitude
      ['台北 1990-02-04 10:00（基准，东经无夏令时）', 1990, 2, 4, 10, 0, 'Asia/Taipei', 121.5654],
      ['纽约 1990-01-15 10:00（西经无夏令时）', 1990, 1, 15, 10, 0, 'America/New_York', -74.006],
      ['纽约 1990-07-04 10:00（西经+夏令时，两错原本互相抵消）', 1990, 7, 4, 10, 0, 'America/New_York', -74.006],
      ['柏林 1990-07-04 10:00（东经+夏令时）', 1990, 7, 4, 10, 0, 'Europe/Berlin', 13.405],
      ['首尔 1988-06-15 06:30（韩国夏令时）', 1988, 6, 15, 6, 30, 'Asia/Seoul', 126.978],
      ['北京 1990-06-15 12:00（中国夏令时）', 1990, 6, 15, 12, 0, 'Asia/Shanghai', 116.4],
      ['乌鲁木齐 1990-06-15 12:00（宽时区+夏令时）', 1990, 6, 15, 12, 0, 'Asia/Shanghai', 87.6],
      ['悉尼 1990-01-15 10:00（南半球夏令时）', 1990, 1, 15, 10, 0, 'Australia/Sydney', 151.2093],
      ['首尔 1955-06-01 12:00（历史夏令时 + 旧标准经线）', 1955, 6, 1, 12, 0, 'Asia/Seoul', 126.978],
      ['首尔 1961-09-15 12:00（标准偏移年中变更：拆分是启发式，时间仍须正确）', 1961, 9, 15, 12, 0, 'Asia/Seoul', 126.978],
    ];
    for (const [label, y, m, d, h, mi, tz, lon] of physCases) {
      const r = resolveTrueSolarTime({ year: y, month: m, day: d, hour: h, minute: mi }, tz, lon);
      const wallMs = Date.UTC(r.wall.year, r.wall.month - 1, r.wall.day, r.wall.hour, r.wall.minute, r.wall.second);
      const expectedMs = r.utc.getTime() + Math.round((lon * 4 + r.equationOfTimeMinutes) * 60000);
      // 墙上时间按秒截断，所以允许 1 秒以内的截断余数
      check(
        `真太阳时 ≡ UTC + 经度×4min + 均时差：${label}`,
        wallMs <= expectedMs && expectedMs - wallMs < 1000,
        `${new Date(wallMs).toISOString()} vs ${new Date(expectedMs).toISOString()}`,
      );
    }
    // 夏令时调整恒非正：时钟只可能快于标准时间，不可能慢于它
    check(
      '夏令时调整恒 ≤ 0（时钟不会慢于标准时间）',
      physCases.every(([, y, m, d, h, mi, tz]) => {
        const at = new Date(Date.UTC(y, m - 1, d, h, mi));
        return standardOffsetMinutes(tz, at) - tzOffsetMinutes(tz, at) <= 0;
      }),
    );
  }

  // e2e: same wall time, different cities → different true solar wall
  const beijing = chartOf({ birthDate: '1990-06-15', birthTime: '12:00', timezone: 'Asia/Shanghai', longitude: 116.4, useTrueSolarTime: true });
  const urumqi = chartOf({ birthDate: '1990-06-15', birthTime: '12:00', timezone: 'Asia/Shanghai', longitude: 87.6, useTrueSolarTime: true });
  // 1990-06-15 落在中国夏令时窗口（1986–1991）内，所以净值里还包含 −60min 的夏令时还原：
  // 北京 ≈ −0.3 − 14.4 − 60 = −74.7min；乌鲁木齐 ≈ −0.3 − 129.6 − 60 = −189.9min。
  check('真太阳时：北京 12:00 校正约 -74.7min（含夏令时还原 -60）', Math.abs(beijing.time!.correctionMinutes - -74.7) < 1.5, `got ${beijing.time!.correctionMinutes}`);
  check('真太阳时：乌鲁木齐 12:00 校正约 -190min（含夏令时还原 -60）', Math.abs(urumqi.time!.correctionMinutes - -189.9) < 2, `got ${urumqi.time!.correctionMinutes}`);
  check('真太阳时会改变墙上时间', beijing.time!.trueSolarWall !== '1990-06-15 12:00');

  // 三个校正值必须精确闭合：净值 = 均时差 + 经度校正 + 夏令时调整。
  // （曾经在 chart.ts 里各自四舍五入到 0.1min，页面上三行加起来差 0.1min；
  //  小数位是显示层的事，引擎必须返回原值。）
  for (const [label, c] of [['北京', beijing], ['乌鲁木齐', urumqi]] as const) {
    const t = c.time!;
    const sum = t.equationOfTimeMinutes + t.longitudeCorrectionMinutes + t.daylightSavingMinutes;
    check(`真太阳时：${label} 净值 = 均时差 + 经度校正 + 夏令时（精确闭合）`, t.correctionMinutes === sum, `${t.correctionMinutes} vs ${sum}`);
  }

  // 回归钉：缺陷时期这三个例子各错一个时辰（西经冬季、东经夏令时两个方向各偏约一小时）。
  // 钉在「真太阳时读数 + 落进哪个时辰块」上，因为时辰块才是四柱真正消费的东西。
  {
    const pins: [string, { birthDate: string; birthTime: string; timezone: string; longitude: number }, string, string][] = [
      ['纽约 1990-01-15 10:00（曾经 08:55 → 庚辰）', { birthDate: '1990-01-15', birthTime: '10:00', timezone: 'America/New_York', longitude: -74.006 }, '1990-01-15 09:55', '巳'],
      ['柏林 1990-07-04 10:00（曾经 09:49 → 辛巳）', { birthDate: '1990-07-04', birthTime: '10:00', timezone: 'Europe/Berlin', longitude: 13.405 }, '1990-07-04 08:49', '辰'],
      ['首尔 1988-06-15 06:30（曾经 05:57 → 辛卯）', { birthDate: '1988-06-15', birthTime: '06:30', timezone: 'Asia/Seoul', longitude: 126.978 }, '1988-06-15 04:57', '寅'],
    ];
    for (const [label, input, wall, zhi] of pins) {
      const c = chartOf({ ...input, useTrueSolarTime: true });
      check(`真太阳时回归钉（读数）：${label}`, c.time!.trueSolarWall === wall, `${c.time!.trueSolarWall} vs ${wall}`);
      check(`真太阳时回归钉（时辰块）：${label}`, c.pillars.hour?.zhi === zhi, `${c.pillars.hour?.ganZhi} vs ${zhi}`);
    }
  }

  // true solar near lichun: 2024-02-04 16:30 at 116.4E → ~16:02 → still 癸卯 (pre-lichun)
  const nearLichun = chartOf({ birthDate: '2024-02-04', birthTime: '16:30', timezone: 'Asia/Shanghai', longitude: 116.4, useTrueSolarTime: true });
  check('真太阳时跨立春边界：16:30@116.4E 校正为 16:0x → 癸卯', nearLichun.pillars.year.ganZhi === '癸卯', `${nearLichun.pillars.year.ganZhi} (${nearLichun.time!.trueSolarWall})`);
}

// ---------------- H. unknown-time mode ----------------
{
  const c = chartOf({ birthDate: '2024-02-04', birthTime: null });
  check('时辰未知：hour 为 null', c.pillars.hour === null);
  check('时辰未知：timeKnown=false', c.timeKnown === false);
  check('时辰未知：日柱仍准确', c.pillars.day.ganZhi === '戊戌');
  check('时辰未知：五行计数为 6（3 干 3 支）', Object.values(c.wuXing.total).reduce((a, b) => a + b, 0) === 6);
  check('时辰未知：lunar.time 为 null', c.lunar!.time === null);
}

// ---------------- I. validation ----------------
{
  const cases: { label: string; over: Partial<BirthInput>; code: string }[] = [
    { label: 'bad date format', over: { birthDate: '1990/06/15' }, code: 'ENGINE_INPUT' },
    { label: 'impossible date', over: { birthDate: '2023-02-30' }, code: 'ENGINE_INPUT' },
    { label: 'bad time', over: { birthTime: '25:00' }, code: 'ENGINE_INPUT' },
    { label: 'out of range early', over: { birthDate: '1899-12-31' }, code: 'ENGINE_RANGE' },
    { label: 'out of range late', over: { birthDate: '2101-01-01' }, code: 'ENGINE_RANGE' },
    { label: 'bad timezone', over: { timezone: 'Mars/Olympus' }, code: 'ENGINE_TIMEZONE' },
  ];
  for (const c of cases) {
    let err: unknown = null;
    try {
      computeChart({ ...BASE_INPUT, ...c.over } as BirthInput);
    } catch (e) {
      err = e;
    }
    const code = (err as { code?: string } | null)?.code;
    check(`validation: ${c.label}`, code === c.code, `expected ${c.code} got ${code ?? 'no error'}`);
  }
}

// ---------------- J. luck pillars ----------------
{
  // 分层用例：阴阳年干 × 性别 × 立春/节气边界 × 晚子时 × 随机抽样。
  // 一律关闭真太阳时，保证与库 Oracle 的输入墙钟组件逐位相同。
  const edgeCases: { birthDate: string; birthTime: string | null }[] = [
    { birthDate: '2024-02-04', birthTime: '16:25' }, // 立春前 5 分钟（癸卯 阴年）
    { birthDate: '2024-02-04', birthTime: '16:35' }, // 立春后 5 分钟（甲辰 阳年）
    { birthDate: '1990-05-20', birthTime: '14:30' }, // 庚午 阳年
    { birthDate: '1991-05-20', birthTime: '08:15' }, // 辛未 阴年
    { birthDate: '1985-12-31', birthTime: '23:30' }, // 晚子时
    { birthDate: '2000-01-01', birthTime: '00:30' }, // 子时
    { birthDate: '2015-08-08', birthTime: '19:45' },
    { birthDate: '1976-03-20', birthTime: '06:05' }, // 春分附近
    { birthDate: '2049-11-11', birthTime: '11:11' },
    { birthDate: '2024-06-05', birthTime: '12:00' }, // 芒种附近
  ];
  const genders: ('male' | 'female' | null)[] = ['male', 'female', null];

  function mulberry32(seed: number) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20261014);
  const cases: { birthDate: string; birthTime: string | null }[] = [...edgeCases];
  for (let i = 0; i < 60; i++) {
    const y = 1930 + Math.floor(rand() * 170);
    const m = 1 + Math.floor(rand() * 12);
    const d = 1 + Math.floor(rand() * 28);
    const h = Math.floor(rand() * 24);
    const mi = Math.floor(rand() * 60);
    cases.push({
      birthDate: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      birthTime: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`,
    });
  }

  let dirFails = 0;
  let seqFails = 0;
  let qiYunFails = 0;
  let startDateFails = 0;
  let libSkipped = 0; // 库 23 点档瑕疵豁免数
  const dirDetails: string[] = [];
  const seqDetails: string[] = [];
  const qiYunDetails: string[] = [];
  const startDateDetails: string[] = [];

  for (const c of cases) {
    for (const g of genders) {
      const chart = chartOf({ birthDate: c.birthDate, birthTime: c.birthTime, gender: g });
      if (!chart.luckPillars || !chart.qiYun) {
        dirFails++;
        if (dirDetails.length < 10) dirDetails.push(`${c.birthDate} ${c.birthTime} g=${g}: luck pillars null`);
        continue;
      }

      // ---- 独立规则 1：方向 = 年柱阴阳 × 性别（null 按男）----
      const yangYear = GAN_YIN_YANG[chart.pillars.year.gan] === '阳';
      const expectForward = yangYear === (g !== 'female');
      const gotForward = chart.qiYun.direction === 'forward';
      if (gotForward !== expectForward) {
        dirFails++;
        if (dirDetails.length < 10) dirDetails.push(`${c.birthDate} ${c.birthTime} g=${g}: direction ${chart.qiYun.direction}, expected ${expectForward ? 'forward' : 'backward'}`);
      }

      // ---- 独立规则 2：序列 = 月柱序位 ±1 步进 8 步 ----
      const monthIdx = JIA_ZI_60.indexOf(chart.pillars.month.ganZhi);
      const step = expectForward ? 1 : -1;
      for (let i = 0; i < 8; i++) {
        const expect = JIA_ZI_60[(monthIdx + step * (i + 1) + 600) % 60];
        if (chart.luckPillars[i].ganZhi !== expect) {
          seqFails++;
          if (seqDetails.length < 10) seqDetails.push(`${c.birthDate} g=${g}: pillar ${i} = ${chart.luckPillars[i].ganZhi}, expected ${expect}`);
          break;
        }
      }

      // ---- 库 Oracle：Yun/DaYun 交叉验证 ----
      const [y, mo, d] = c.birthDate.split('-').map(Number);
      const [h, mi] = (c.birthTime ?? '12:00').split(':').map(Number);
      const oracleLunar = Solar.fromYmdHms(y, mo, d, h, mi, 0).getLunar();
      const oracleYun = oracleLunar.getEightChar().getYun(g === 'female' ? 0 : 1);

      if ((oracleYun.isForward() ? 'forward' : 'backward') !== chart.qiYun.direction) {
        dirFails++;
        if (dirDetails.length < 10) dirDetails.push(`${c.birthDate} ${c.birthTime} g=${g}: lib direction ${oracleYun.isForward() ? 'forward' : 'backward'} vs mine ${chart.qiYun.direction}`);
      }
      const libDaYun = oracleYun.getDaYun();
      for (let i = 0; i < 8; i++) {
        const libGz = libDaYun[i + 1].getGanZhi();
        if (libGz !== chart.luckPillars[i].ganZhi) {
          seqFails++;
          if (seqDetails.length < 10) seqDetails.push(`${c.birthDate} g=${g}: lib pillar ${i} = ${libGz} vs mine ${chart.luckPillars[i].ganZhi}`);
          break;
        }
      }

      // 起运岁数（古典折算）与起运日期对比库值。
      // 库瑕疵豁免：库把 23:00-23:59 误判为亥时（getTimeZhiIndex 字符串匹配缺陷），
      // 出生时刻或边界节气落在 23 点档时，库的起运折算会差一个时辰——
      // 此类用例不断言库一致（本实现按子时正确处理），仅计数留证。
      const boundarySolar =
        chart.qiYun.direction === 'forward' ? oracleLunar.getNextJie().getSolar() : oracleLunar.getPrevJie().getSolar();
      if (h === 23 || boundarySolar.getHour() === 23) {
        libSkipped++;
      } else {
        if (
          oracleYun.getStartYear() !== chart.qiYun.years ||
          oracleYun.getStartMonth() !== chart.qiYun.months ||
          oracleYun.getStartDay() !== chart.qiYun.days
        ) {
          qiYunFails++;
          if (qiYunDetails.length < 10) {
            qiYunDetails.push(
              `${c.birthDate} ${c.birthTime} g=${g}: 起运 mine=${chart.qiYun.years}y${chart.qiYun.months}m${chart.qiYun.days}d lib=${oracleYun.getStartYear()}y${oracleYun.getStartMonth()}m${oracleYun.getStartDay()}d`,
            );
          }
        }

        // 起运日期 = 出生 + 起运岁数（历法算术）对比库 startSolar
        const libStart = oracleYun.getStartSolar();
        if (libStart && libStart.toYmd() !== chart.qiYun.startDate) {
          startDateFails++;
          if (startDateDetails.length < 10) startDateDetails.push(`${c.birthDate} ${c.birthTime} g=${g}: startDate mine=${chart.qiYun.startDate} lib=${libStart.toYmd()}`);
        }
      }
    }
  }

  check(`大运方向规则 ${cases.length * genders.length} 例（含库 Oracle）`, dirFails === 0, `${dirFails} fails: ${dirDetails.slice(0, 5).join(' | ')}`);
  check(`大运序列（月柱 ±1 步进 8 步，含库 Oracle）`, seqFails === 0, `${seqFails} fails: ${seqDetails.slice(0, 5).join(' | ')}`);
  check('起运岁数与库 Oracle 完全一致（古典折算）', qiYunFails === 0, `${qiYunFails} fails, ${libSkipped} cases skipped (library 23h quirk): ${qiYunDetails.slice(0, 5).join(' | ')}`);
  check('起运日期与库 startSolar 一致', startDateFails === 0, `${startDateFails} fails: ${startDateDetails.slice(0, 5).join(' | ')}`);

  // 块数学自洽（不依赖库）：首运起始年 = 起运日期所在公历年（折算可能跨进第二个
  // 公历年），每步 10 年。不能用「出生年 + 起运整岁数」——起运 8 岁 9 个月的盘
  // 起运实在次年，旧公式会把整块标早一年（回归见下一块）。
  {
    const chart = chartOf({ birthDate: '1990-05-20', birthTime: '14:30', gender: 'male' });
    const q = chart.qiYun!;
    const firstStartYear = Number(q.startDate.slice(0, 4));
    let blockOk = chart.luckPillars!.length === 8;
    // 起运日期只可能落在「出生年 + 整岁数」或其后一个公历年
    if (firstStartYear !== 1990 + q.years && firstStartYear !== 1990 + q.years + 1) blockOk = false;
    for (let i = 0; i < 8 && blockOk; i++) {
      const p = chart.luckPillars![i];
      if (p.startYear !== firstStartYear + i * 10 || p.endYear !== p.startYear + 9) blockOk = false;
      if (p.startAge !== q.years + 1 + i * 10 || p.endAge !== p.startAge + 9) blockOk = false;
    }
    check('大运块数学自洽（8 步 / 10 年一块 / 首运起始年 = 起运日期所在公历年）', blockOk, JSON.stringify(chart.luckPillars![0]));
  }

  // 回归（2026-10-23）：起运折算跨进第二个公历年时，首运标签必须贴起运日期所在年。
  // 1986-09-12 + 8 岁 9 个月 → 起运 1995-06-12；旧公式标成 1994–2003，
  // 还会让 1995 年上半年的「当前大运」错划到上一步。
  {
    const chart = chartOf({ birthDate: '1986-09-12', birthTime: '16:20', gender: 'male' });
    const q = chart.qiYun!;
    const first = chart.luckPillars![0];
    check(
      '起运跨年：首运标签贴起运日期所在年（1986-09-12 → 戊戌 1995–2004，ages 9–18）',
      q.startDate === '1995-06-12' &&
        first.ganZhi === '戊戌' &&
        first.startYear === 1995 &&
        first.endYear === 2004 &&
        first.startAge === 9 &&
        first.endAge === 18,
      `startDate=${q.startDate} first=${first.ganZhi} ${first.startYear}-${first.endYear} ages ${first.startAge}-${first.endAge}`,
    );
  }

  // 性别未填按男（阳年顺排）：1990 庚午阳年，null 与 male 同向
  {
    const a = chartOf({ birthDate: '1990-05-20', birthTime: '14:30', gender: null });
    const b = chartOf({ birthDate: '1990-05-20', birthTime: '14:30', gender: 'male' });
    check('性别未填按男：null 与 male 方向一致', a.qiYun!.direction === b.qiYun!.direction);
    const c = chartOf({ birthDate: '1991-05-20', birthTime: '08:15', gender: null });
    const d2 = chartOf({ birthDate: '1991-05-20', birthTime: '08:15', gender: 'male' });
    check('性别未填按男：阴年 null 与 male 同为逆排', c.qiYun!.direction === d2.qiYun!.direction && c.qiYun!.direction === 'backward');
  }

  // 时辰未知时大运仍可排（noon 定日柱不影响起运计数）
  {
    const chart = chartOf({ birthDate: '1990-05-20', birthTime: null, gender: 'female' });
    check('时辰未知：大运仍计算（8 步）', chart.luckPillars?.length === 8 && chart.qiYun !== null);
  }
}

// ---------------- K. annual pillars + branch interactions (A2) ----------------
{
  // K1 已知锚点
  {
    const anchorsY: [number, string][] = [
      [1984, '甲子'], [2044, '甲子'], [2024, '甲辰'], [1990, '庚午'], [1900, '庚子'], [2100, '庚申'],
    ];
    let ok = true;
    let detail = '';
    for (const [y, gz] of anchorsY) {
      if (annualPillar(y) !== gz) { ok = false; detail = `${y}: got ${annualPillar(y)}, want ${gz}`; break; }
    }
    check('流年锚点 6 例（含 1984/2044 甲子、1978 边界外的 1900/2100）', ok, detail);
  }

  // K2 与 lunar-javascript 对拍：取 6/1（必过立春）比较年柱
  {
    let ok = true;
    let detail = '';
    for (let y = 1900; y <= 2100; y += 7) {
      const oracle = Solar.fromYmd(y, 6, 1).getLunar().getYearInGanZhiExact();
      if (annualPillar(y) !== oracle) { ok = false; detail = `${y}: ours ${annualPillar(y)} vs lib ${oracle}`; break; }
    }
    check('流年对拍 lunar-javascript（1900–2100 每 7 年抽样）', ok, detail);
  }

  // K3 六十甲子连续性
  {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) seen.add(annualPillar(1990 + i));
    check('连续 60 年流年恰好一轮、互不重复', seen.size === 60, `unique ${seen.size}`);
    check('第 61 年回到起点', annualPillar(1990 + 60) === annualPillar(1990));
  }

  // K4 百年时间轴结构与示例盘首运
  {
    const chart = chartOf({ birthDate: '1990-02-04', birthTime: '10:00', timezone: 'Asia/Taipei', useTrueSolarTime: false });
    const first = chart.luckPillars![0];
    const segs = buildLuckTimeline({ birthYear: 1990, luckPillars: chart.luckPillars });
    const totalYears = segs.reduce((s, g) => s + g.years.length, 0);
    check('时间轴覆盖 100 年', totalYears === 100, `got ${totalYears}`);

    const years = segs.flatMap((g) => g.years.map((y) => y.year));
    check('时间轴年份连续无缺口', years.every((y, i) => y === 1990 + i));

    const hasPre = first.startYear > 1990;
    const lastPreYear = segs[0].years[segs[0].years.length - 1].year;
    check(
      '起运前段独立成块，边界贴着第一步大运',
      hasPre ? segs[0].luck === null && lastPreYear === first.startYear - 1 : segs[0].luck?.ganZhi === first.ganZhi,
      `seg0.luck=${segs[0].luck ? segs[0].luck.ganZhi : 'null'} lastPreYear=${lastPreYear} firstStart=${first.startYear}`,
    );

    check(
      '每个流年都落在它所属的大运块区间内',
      segs.filter((g) => g.luck).every((g) => g.years.every((y) => y.year >= g.luck!.startYear && y.year <= g.luck!.endYear)),
    );

    // 己 为阴年，性别未填按男 → 逆排；月柱丁丑（序位 13）逆推一位即 丙子
    check('示例盘首运 丙子（阴年男逆排）', first.ganZhi === '丙子', first.ganZhi);
  }

  // K5 固定表完整性
  {
    check('六冲 6 对 / 六合 6 对 / 六害 6 对', BRANCH_CLASHES.length === 6 && BRANCH_COMBINATIONS.length === 6 && BRANCH_HARMS.length === 6);
    check('三合 4 局 / 三会 4 方，且每组成员互异', BRANCH_TRINES.length === 4 && BRANCH_DIRECTIONS.length === 4 && BRANCH_TRINES.every((t) => new Set(t.members).size === 3) && BRANCH_DIRECTIONS.every((d) => new Set(d.members).size === 3));
    check('天干五合 5 组 / 天干相冲 4 组', STEM_COMBINATIONS.length === 5 && STEM_CLASHES.length === 4);
    check('六合化合五行覆盖五种（含土两次）', new Set(BRANCH_COMBINATIONS.map((c) => c.element)).size === 5);
    const zhiIdx = (z: string) => ZHI.indexOf(z as (typeof ZHI)[number]);
    check('六冲两支在十二支上相隔 6 位', BRANCH_CLASHES.every(([a, b]) => Math.abs(zhiIdx(a) - zhiIdx(b)) === 6));
    check('自刑 4 支（辰午酉亥）', BRANCH_SELF_PUNISHMENTS.length === 4 && ['辰', '午', '酉', '亥'].every((z) => BRANCH_SELF_PUNISHMENTS.includes(z as (typeof ZHI)[number])));
    check('相刑 7 对（三组互刑 + 子卯），每组两支互异', BRANCH_PUNISHMENTS.length === 7 && BRANCH_PUNISHMENTS.every(([a, b]) => a !== b));
  }

  // K6 已知的叠加关系（把"诚实条款"变成可执行断言）
  {
    const kinds = (a: string, b: string) =>
      branchPairRelations(a as (typeof ZHI)[number], b as (typeof ZHI)[number])
        .map((r) => r.kind)
        .sort()
        .join(',');
    check('寅巳 同时是「害」与「刑」', kinds('寅', '巳') === 'branch-harm,branch-punishment', kinds('寅', '巳'));
    check('巳申 同时是「合」与「刑」', kinds('巳', '申') === 'branch-combination,branch-punishment', kinds('巳', '申'));
    check('子丑 六合 · 子午 六冲 · 卯酉 六冲', kinds('子', '丑') === 'branch-combination' && kinds('子', '午') === 'branch-clash' && kinds('卯', '酉') === 'branch-clash');
    check('辰午酉亥 自刑，寅寅 无关系', kinds('辰', '辰') === 'branch-self-punishment' && kinds('午', '午') === 'branch-self-punishment' && kinds('寅', '寅') === '');
    check('天干 甲己 五合 / 甲庚 相冲 / 戊癸 只合不冲', stemPairRelations('甲', '己').map((r) => r.kind).join(',') === 'stem-combination' && stemPairRelations('甲', '庚').map((r) => r.kind).join(',') === 'stem-clash' && stemPairRelations('戊', '癸').map((r) => r.kind).join(',') === 'stem-combination');
  }

  // K7 示例盘的关系命中（可复现）
  {
    const chart = chartOf({ birthDate: '1990-02-04', birthTime: '10:00', timezone: 'Asia/Taipei', useTrueSolarTime: false });
    const hits = analyzeInteractions(chart.pillars);
    const branchHits = hits.filter((h) => h.level === 'branch');
    check('示例盘（巳丑子巳）恰有 1 条地支关系', branchHits.length === 1, JSON.stringify(branchHits.map((h) => h.labelZh + h.chars.join(''))));
    check('该关系是月支丑与日支子的六合', branchHits[0]?.kind === 'branch-combination' && branchHits[0]?.chars.includes('丑') && branchHits[0]?.chars.includes('子'));
    check('示例盘无天干合冲', hits.filter((h) => h.level === 'stem').length === 0);
    check('三柱盘（时辰未知）不补位、不报四柱关系', analyzeInteractions(chartOf({ birthDate: '1990-02-04', birthTime: null, timezone: 'Asia/Taipei', useTrueSolarTime: false }).pillars).every((h) => !h.pillars.includes('hour')));
  }
}

// ---------------- L. synastry (A3 compatibility) ----------------
{
  // 用最小投影构造两张盘：synastry 只读 gan/zhi，所以这里不需要跑真引擎
  const P = (gan: string, zhi: string) =>
    ({ gan, zhi, ganZhi: gan + zhi }) as unknown as import('../types.ts').Pillar;

  const A = {
    dayMaster: '丙' as const,
    pillars: { year: P('甲', '子'), month: P('乙', '丑'), day: P('丙', '午'), hour: P('丁', '卯') } as import('../types.ts').FourPillars,
    counts: { 木: 2, 火: 3, 土: 1, 金: 0, 水: 2 } as Record<string, number>,
    zodiac: '鼠',
  };
  const B = {
    dayMaster: '辛' as const,
    pillars: { year: P('己', '丑'), month: P('庚', '子'), day: P('辛', '未'), hour: P('壬', '辰') } as import('../types.ts').FourPillars,
    counts: { 木: 0, 火: 1, 土: 2, 金: 3, 水: 0 } as Record<string, number>,
    zodiac: '牛',
  };
  const sa = synastry(A as never, B as never);

  // L1 五行关系：25 种组合全覆盖，且互为镜像（elementLink(a,b) 与 (b,a) 必属同一条关系的两侧）
  const MIRROR: Record<string, string> = {
    same: 'same',
    'a-generates-b': 'b-generates-a',
    'b-generates-a': 'a-generates-b',
    'a-controls-b': 'b-controls-a',
    'b-controls-a': 'a-controls-b',
  };
  let combos = 0;
  let mirrorOk = true;
  for (const x of ELEMENT_ORDER) {
    for (const y of ELEMENT_ORDER) {
      combos++;
      if (MIRROR[elementLink(x, y)] !== elementLink(y, x)) mirrorOk = false;
    }
  }
  check('五行关系覆盖全部 25 种组合', combos === 25, String(combos));
  check('五行关系左右对称', mirrorOk);
  check('木生火 / 木克土 / 金克木 / 水生木', elementLink('木', '火') === 'a-generates-b' && elementLink('木', '土') === 'a-controls-b' && elementLink('金', '木') === 'a-controls-b' && elementLink('水', '木') === 'a-generates-b');

  // L2 日主关系与十神视角（手工可验）
  check('丙（阳火）克辛（阴金）→ a-controls-b', sa.dayMaster.link === 'a-controls-b', sa.dayMaster.link);
  check('丙看辛是正财、辛看丙是正官', sa.dayMaster.aSeesB === '正财' && sa.dayMaster.bSeesA === '正官', `${sa.dayMaster.aSeesB}/${sa.dayMaster.bSeesA}`);

  // L3 跨盘命中数（16 组天干对 + 16 组地支对；把上表的结果钉死）
  check('跨盘合类命中 7 条', sa.tallies.harmony === 7, String(sa.tallies.harmony));
  check('跨盘冲刑害命中 10 条', sa.tallies.friction === 10, String(sa.tallies.friction));
  check('跨盘关系总数为 17 条', sa.cross.length === 17, String(sa.cross.length));
  check('合与冲不互相抵消（两者同时非零）', sa.tallies.harmony > 0 && sa.tallies.friction > 0);
  // 丑未 = 六冲 + 相刑，两条同时保留（与「寅巳同属害与刑」同一原则）
  const chouWei = sa.cross.filter((h) => h.chars.join('') === '丑未').map((h) => h.kind).sort();
  check('丑未 同时是六冲与相刑，两条都保留', chouWei.join(',') === 'branch-clash,branch-punishment', chouWei.join(','));

  // L4 夫妻宫：只取日支×日支的地支关系
  check('夫妻宫恰为 1 条（午未六合，化土）', sa.spousePalace.length === 1 && sa.spousePalace[0].kind === 'branch-combination' && sa.spousePalace[0].element === '土', JSON.stringify(sa.spousePalace.map((h) => h.labelZh + h.chars.join(''))));
  check('夫妻宫不含天干关系', sa.spousePalace.every((h) => h.level === 'branch'));

  // L5 生肖关系取自年支
  check('生肖 鼠（子）× 牛（丑）→ 六合', sa.zodiac.hits.length === 1 && sa.zodiac.hits[0].kind === 'branch-combination');
  check('生肖英文名正确', sa.zodiac.a.animal === 'Rat' && sa.zodiac.b.animal === 'Ox', `${sa.zodiac.a.animal}/${sa.zodiac.b.animal}`);

  // L6 五行互补
  check('A 补 B 的是木与水', sa.filledByA.join(',') === '木,水', sa.filledByA.join(','));
  check('B 补 A 的是金', sa.filledByB.join(',') === '金', sa.filledByB.join(','));
  check('没有双方都缺的五行', sa.absentBoth.length === 0);
  check('互补三类互斥且不重不漏', sa.exchange.every((r) => [r.fromA, r.fromB, r.absentBoth].filter(Boolean).length <= 1) && sa.exchange.length === 5);
  check('合并五行合计 = 两张盘相加', ELEMENT_ORDER.every((el) => sa.combined[el] === A.counts[el] + B.counts[el]));

  // L7 对称性与确定性：冲合刑害都是对称关系，换顺序不该改变命中集合
  const kinds = (list: { kind: string }[]) => list.map((h) => h.kind).sort().join(',');
  check('A×B 与 B×A 的命中集合一致', kinds(crossInteractions(A as never, B as never)) === kinds(crossInteractions(B as never, A as never)));
  check('同输入两次运行结果一致（确定性）', JSON.stringify(synastry(A as never, B as never)) === JSON.stringify(sa));

  // L8 真实盘对接：示例盘 × 标准输入盘，结构不变式成立
  const real = synastry(
    fromChart(chartOf({ birthDate: '1990-02-04', birthTime: '10:00', timezone: 'Asia/Taipei', useTrueSolarTime: false })),
    fromChart(chartOf({ birthDate: '1990-06-15', birthTime: '12:00', timezone: 'Asia/Shanghai', useTrueSolarTime: false })),
  );
  check('真实盘：跨盘关系均携带双方柱位', real.cross.every((h) => h.aPillar && h.bPillar && h.chars.length === 2));
  check('真实盘：计数与命中一致', real.tallies.harmony + real.tallies.friction === real.cross.length, `${real.tallies.harmony}+${real.tallies.friction} vs ${real.cross.length}`);
  check('真实盘：三柱盘（时辰未知）不补位', synastry(fromChart(chartOf({ birthDate: '1990-02-04', birthTime: null, timezone: 'Asia/Taipei', useTrueSolarTime: false })), fromChart(chartOf({ birthDate: '1990-06-15', birthTime: null, timezone: 'Asia/Shanghai', useTrueSolarTime: false }))).cross.every((h) => h.aPillar !== 'hour' && h.bPillar !== 'hour'));
}

// ---------------- M. day-master spoke pages (A4+ programmatic pages) ----------------
/**
 * `/day-master/<slug>` 十页的设计前提是一条历法事实：日柱每天走一步，
 * 所以连续 10 天恰好走完十个天干各一次。站点把这条事实做成了示例盘（1990-01-30 → 1990-02-08），
 * 于是十页共用一个可复现的样本，且天然横跨 1990 年立春的精确时刻。
 * 这组测试把该前提钉死：日期一旦被改错、引擎一旦算错，构建前的第一道闸就红。
 */
{
  const DAY_MS = 86_400_000;
  const dates = [...DAY_MASTER_SPOKES].map((s) => s.exampleDate).sort();

  check('日主专页恰为 10 页', DAY_MASTER_SPOKES.length === 10, String(DAY_MASTER_SPOKES.length));
  check(
    '十个天干各一页、无重复无遗漏',
    new Set(DAY_MASTER_SPOKES.map((s) => s.gan)).size === 10 &&
      GAN.every((g) => DAY_MASTER_SPOKES.some((s) => s.gan === g)),
  );
  check(
    'slug 互不相同且形如 yang-wood',
    new Set(DAY_MASTER_SPOKES.map((s) => s.slug)).size === 10 &&
      DAY_MASTER_SPOKES.every((s) => /^(yang|yin)-(wood|fire|earth|metal|water)$/.test(s.slug)),
    DAY_MASTER_SPOKES.map((s) => s.slug).join(' '),
  );
  check(
    'slug 的阴阳/五行与天干一致',
    DAY_MASTER_SPOKES.every((s) => {
      const POLARITY = GAN_YIN_YANG[s.gan] === '阳' ? 'yang' : 'yin';
      const ELEMENT = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }[GAN_WU_XING[s.gan]];
      return s.slug === `${POLARITY}-${ELEMENT}`;
    }),
  );

  let consecutive = true;
  for (let i = 1; i < dates.length; i++) {
    if (Date.parse(dates[i]) - Date.parse(dates[i - 1]) !== DAY_MS) consecutive = false;
  }
  check('示例盘是连续 10 天', consecutive, dates.join(' '));

  // 每天实跑一次引擎：日主必须正是该页声称的那个天干；顺便收集年柱与起运方向
  const wrong: string[] = [];
  const yearTally = new Map<string, number>();
  const dirTally = new Map<string, number>();
  const dayTally = new Map<string, number>();
  for (const s of DAY_MASTER_SPOKES) {
    const c = chartOf({
      birthDate: s.exampleDate,
      birthTime: '10:00',
      timezone: 'Asia/Taipei',
      longitude: 121.5654,
      latitude: 25.033,
      useTrueSolarTime: true,
    });
    if (c.dayMaster.gan !== s.gan) wrong.push(`${s.exampleDate} → ${c.dayMaster.gan} (页称 ${s.gan})`);
    dayTally.set(c.pillars.day.ganZhi, (dayTally.get(c.pillars.day.ganZhi) ?? 0) + 1);
    yearTally.set(c.pillars.year.ganZhi, (yearTally.get(c.pillars.year.ganZhi) ?? 0) + 1);
    if (c.qiYun) dirTally.set(c.qiYun.direction, (dirTally.get(c.qiYun.direction) ?? 0) + 1);
  }
  check('每页示例盘的日主与页面声称一致', wrong.length === 0, wrong.join('; '));
  check('十个示例盘的日柱互不相同', dayTally.size === 10, [...dayTally.keys()].join(' '));

  // 立春（1990-02-04 10:14）把这段切成两半：10:00 出生 → 六天在前、四天在后
  check(
    '示例盘横跨立春：己巳 6 天 / 庚午 4 天',
    yearTally.get('己巳') === 6 && yearTally.get('庚午') === 4,
    [...yearTally].map(([k, v]) => `${k}:${v}`).join(' '),
  );
  check(
    '起运方向随年干阴阳翻转：逆 6 / 顺 4',
    dirTally.get('backward') === 6 && dirTally.get('forward') === 4,
    [...dirTally].map(([k, v]) => `${k}:${v}`).join(' '),
  );

  // 站点基准例（庚 / 1990-02-04）必须仍然是这十页里的一页 —— 否则 /methodology 与它脱钩
  const geng = DAY_MASTER_SPOKES.find((s) => s.gan === '庚');
  check('庚 页仍是站点基准例 1990-02-04', geng?.exampleDate === '1990-02-04' && geng?.slug === 'yang-metal');

  // 内容完整性：每页至少 3 条 FAQ，且关键文案都写实了（防空壳页）
  check('每页至少 3 条 FAQ', DAY_MASTER_SPOKES.every((s) => s.faq.length >= 3));
  check(
    '每页 lead / shortVersion / read / rootNote / misread 均非空',
    DAY_MASTER_SPOKES.every(
      (s) =>
        s.lead.length > 80 &&
        s.shortVersion.length > 20 &&
        s.read.length >= 2 &&
        s.rootNote.length > 40 &&
        s.misread.length >= 1,
    ),
  );
}

// ---------------- N. zodiac pairing (chinese zodiac compatibility) ----------------
/**
 * 生肖配对页的立论是「78 个组合里 53 个没有任何古典关系」——这句话由
 * zodiacPairingStats() 实算得出，不是文案作者数出来的。这组测试把全表分类计数钉死：
 * interactions.ts 的关系表被改动、或某条分支判定写反，构建前的第一道闸立刻红。
 */
{
  check(
    '十二生肖齐全、顺序与地支一致',
    ZODIACS.length === 12 && ZODIACS.every((z, i) => z.zhi === ZHI[i]),
    ZODIACS.map((z) => z.animal).join(' '),
  );
  check(
    '生肖英文名与概念页展示表同源',
    ZODIACS.every((z) => CONCEPT_BRANCHES.find((b) => b.zhi === z.zhi)?.animal === z.animal),
    ZODIACS.filter((z) => CONCEPT_BRANCHES.find((b) => b.zhi === z.zhi)?.animal !== z.animal)
      .map((z) => z.zhi)
      .join(' '),
  );
  check(
    '生肖五行与 ZHI_WU_XING 一致、阴阳六比六',
    ZODIACS.every((z) => z.element === ZHI_WU_XING[z.zhi]) &&
      ZODIACS.filter((z) => z.polarityEn === 'Yang').length === 6,
    ZODIACS.filter((z) => z.polarityEn === 'Yang').map((z) => z.animal).join(' '),
  );
  check(
    '三合组：每组恰好两位同伴、且不含自身',
    ZODIACS.every((z) => z.trine.mates.length === 2 && !z.trine.mates.includes(z.zhi)),
  );
  check(
    '三合同伴关系对称',
    ZODIACS.every((z) =>
      z.trine.mates.every((m) => ZODIACS.find((x) => x.zhi === m)!.trine.mates.includes(z.zhi)),
    ),
  );

  const stats = zodiacPairingStats();
  check('全部无序组合 78 个（含 12 个同生肖）', stats.totalPairs === 78, String(stats.totalPairs));
  check(
    '分类计数：六合 6 / 六冲 6 / 六害 6 / 相刑 7 / 自刑 4',
    stats.byKind['Six-combination'] === 6 &&
      stats.byKind['Six-clash'] === 6 &&
      stats.byKind['Six-harm'] === 6 &&
      stats.byKind['Punishment'] === 7 &&
      stats.byKind['Self-punishment'] === 4,
    Object.entries(stats.byKind)
      .map(([k, v]) => `${k}:${v}`)
      .join(' '),
  );
  check('53 个组合无任何古典关系', stats.noRelation === 53, String(stats.noRelation));
  check('4 个组合同时命中两种关系', stats.multiKind === 4, String(stats.multiKind));
  // 参考区的矩阵说明里点名了这四对，钉死它们 —— 表被改动时文案才不会失真
  const multiActual: string[] = [];
  for (let i = 0; i < 12; i++) {
    for (let j = i; j < 12; j++) {
      if (zodiacPairing(ZHI[i], ZHI[j]).relations.length > 1) multiActual.push(ZHI[i] + ZHI[j]);
    }
  }
  check(
    '四种叠加组合正是 牛羊 / 虎蛇 / 虎猴 / 蛇猴',
    multiActual.sort().join(' ') === ['丑未', '寅巳', '寅申', '巳申'].sort().join(' '),
    multiActual.join(' '),
  );
  check('12 个组合是纯三合同伴', stats.pureTrineMates === 12, String(stats.pureTrineMates));

  // 对称性：关系表是无序的，a×b 与 b×a 必须给出同一组关系
  const asym: string[] = [];
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 12; j++) {
      const ab = zodiacPairing(ZHI[i], ZHI[j]).relations.map((r) => r.kind).sort();
      const ba = zodiacPairing(ZHI[j], ZHI[i]).relations.map((r) => r.kind).sort();
      if (ab.join() !== ba.join()) asym.push(`${ZHI[i]}${ZHI[j]}`);
    }
  }
  check('配对结果与传入顺序无关', asym.length === 0, asym.join(' '));

  // 每一对都必须有非空 summary；命中关系时每条 detail 也非空
  const thin: string[] = [];
  for (let i = 0; i < 12; i++) {
    for (let j = i; j < 12; j++) {
      const p = zodiacPairing(ZHI[i], ZHI[j]);
      if (p.summary.length < 30) thin.push(`summary ${ZHI[i]}${ZHI[j]}`);
      if (p.relations.some((r) => r.detail.length < 60 || !r.title || !r.titleZh)) thin.push(`detail ${ZHI[i]}${ZHI[j]}`);
    }
  }
  check('78 对全部有实质文案（无空壳）', thin.length === 0, thin.slice(0, 5).join('; '));

  // 钉死几条会被随手改反的判定（文案里点名引用了它们）
  check(
    '鼠×牛 = 六合；鼠×马 = 六冲；龙×龙 = 自刑；虎×蛇 = 六害+相刑；猴×鼠 = 无关系但有三合同伴',
    zodiacPairing('子', '丑').relations.map((r) => r.kind).join() === 'branch-combination' &&
      zodiacPairing('子', '午').relations.map((r) => r.kind).join() === 'branch-clash' &&
      zodiacPairing('辰', '辰').relations.map((r) => r.kind).join() === 'branch-self-punishment' &&
      zodiacPairing('寅', '巳').relations.map((r) => r.kind).sort().join() === 'branch-harm,branch-punishment' &&
      zodiacPairing('申', '子').relations.length === 0 &&
      zodiacPairing('申', '子').trineMate?.third.zhi === '辰',
  );

  // 生肖随立春（年支口径）：1984 甲子鼠 / 1990 庚午马 / 2024 甲辰龙
  check(
    '生肖取立春口径年支：1984 鼠 / 1990 马 / 2024 龙',
    zodiacOfYear(1984).animal === 'Rat' && zodiacOfYear(1990).animal === 'Horse' && zodiacOfYear(2024).animal === 'Dragon',
  );
  check(
    '按英文/中文名均可查到',
    zodiacByAnimal('Rat')?.zhi === '子' && zodiacByAnimal('鼠')?.zhi === '子' && zodiacByAnimal('dragon')?.zhi === '辰',
  );
}

// ---------------- O. input robustness ----------------
/**
 * 引擎对调用方漏传可选字段的容忍度。
 * TS 类型是编译期契约，但 JS 调用方（report 管线的 .mts 脚本、临时调试脚本、
 * 未来可能的 CLI）会绕过它。漏传 longitude 时必须在引擎层降级为「不做经度校正」，
 * 而不是算出 NaN 后在 Intl 深处抛 RangeError —— 那种栈指不到出问题的字段。
 * 线上路径（/api/chart 与三个客户端计算器）都已显式传 null，本组是防御性的。
 */
{
  const base = {
    birthDate: '1990-02-04',
    birthTime: '10:00',
    timezone: 'Asia/Taipei',
    gender: 'male' as const,
    useTrueSolarTime: true,
  };
  // 故意不传 longitude / latitude（模拟 JS 调用方）
  const missing = { ...base } as unknown as BirthInput;
  let threw: string | null = null;
  let chart: ReturnType<typeof computeChart> | null = null;
  try {
    chart = computeChart(missing);
  } catch (e) {
    threw = e instanceof Error ? e.message : String(e);
  }
  check(
    '漏传 longitude 不抛错，并降级为不做经度校正',
    !threw && chart?.time?.longitudeCorrectionMinutes === 0,
    threw ?? `lonCorr=${chart?.time?.longitudeCorrectionMinutes}`,
  );

  const withNull = computeChart({ ...base, longitude: null, latitude: null });
  check(
    '漏传与显式传 null 结果一致（四柱与总校正相同）',
    chart?.pillars.day.ganZhi === withNull.pillars.day.ganZhi &&
      chart?.time?.correctionMinutes === withNull.time?.correctionMinutes &&
      chart?.pillars.hour?.ganZhi === withNull.pillars.hour?.ganZhi,
    `${chart?.pillars.day.ganZhi}/${chart?.time?.correctionMinutes} vs ${withNull.pillars.day.ganZhi}/${withNull.time?.correctionMinutes}`,
  );
}

// ---------------- summary ----------------
console.log(`\n===== engine selftest: ${pass} passed, ${fail} failed =====`);
if (failures.length) {
  console.log('FAILURES:');
  for (const f of failures) console.log('  ✗ ' + f);
  process.exit(1);
}

// 硬断言（不是一条 check，避免自我计数）：实跑项数必须等于向公众公布的数。
// /methodology 页印的正是 SELFTEST_CASES —— 数字一旦漂移，页面就在说假话。
if (pass !== SELFTEST_CASES) {
  console.log(
    `\n✗ MISMATCH: ran ${pass} cases but src/engine/selftest-cases.ts declares ${SELFTEST_CASES}.`,
  );
  console.log(`  The /methodology page prints the declared number. Set it to ${pass}.`);
  process.exit(1);
}

console.log('ALL GREEN');
process.exit(0);
