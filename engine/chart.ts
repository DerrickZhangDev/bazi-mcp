/**
 * BaZi chart computation — the locked engine.
 *
 * Adapter conventions (locked by cross-validation, see docs/engine-lock.md):
 *   year  = getYearInGanZhiExact()   立春精确时刻换年
 *   month = getMonthInGanZhiExact()  节的精确时刻换月
 *   day   = getDayInGanZhi()         00:00 换日（主流）
 *   hour  = getTimeInGanZhi()        晚子时(23:00-23:59)按次日日干起时（主流黄历）
 *
 * Supported input range: 1900-01-01 .. 2100-12-31 (lunar-javascript's
 * table-backed range). Births outside are rejected with ENGINE_RANGE.
 */
import lunarJs from '../vendor/lunar-javascript/lunar.js';
import {
  GAN,
  GAN_WU_XING,
  GAN_YIN_YANG,
  JIE_QI_NAMES,
  NA_YIN,
  SHI_SHEN,
  ZHI,
  ZHI_HIDDEN_GAN,
  ZHI_WU_XING,
  shiShen,
  zhiOfHour,
  type Gan,
  type GanZhi,
  type WuXing,
  type Zhi,
} from './constants.ts';
import { ENGINE_CONVENTIONS } from './ruleset.ts';
import { formatWall, resolveTrueSolarTime, wallToUtc } from './solar-time.ts';
import { computeLuckPillars } from './luck-pillars.ts';
import type { BirthInput, Chart, FourPillars, Pillar, SolarTermInfo, TimeResolution, WuXingDistribution } from './types.ts';
import { ENGINE_LIBRARY, ENGINE_VERSION } from './version.ts';

const { Solar } = lunarJs;

// 版本号与历法库标识的单一来源是 ./version.ts（零依赖叶子模块，UI 也能安全引用）。
// 这里原样 re-export，`@/engine/chart` 的既有导出面不变，index.ts 与外部调用方无需改动。
export { ENGINE_LIBRARY, ENGINE_VERSION };

const MIN_DATE = { year: 1900, month: 1, day: 1 };
const MAX_DATE = { year: 2100, month: 12, day: 31 };

export class EngineError extends Error {
  code: 'ENGINE_INPUT' | 'ENGINE_RANGE' | 'ENGINE_TIMEZONE';
  constructor(
    code: 'ENGINE_INPUT' | 'ENGINE_RANGE' | 'ENGINE_TIMEZONE',
    message: string,
  ) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
  }
}

// ---------------- input parsing ----------------

export interface ParsedBirth {
  year: number;
  month: number;
  day: number;
  hour: number | null;
  minute: number | null;
}

export function parseBirthDate(birthDate: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!m) throw new EngineError('ENGINE_INPUT', `birthDate must be YYYY-MM-DD, got: ${birthDate}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new EngineError('ENGINE_INPUT', `invalid birthDate: ${birthDate}`);
  }
  // reject impossible dates (e.g. 2023-02-30) via Date normalization check
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCMonth() + 1 !== month || probe.getUTCDate() !== day) {
    throw new EngineError('ENGINE_INPUT', `invalid birthDate: ${birthDate}`);
  }
  if (
    year < MIN_DATE.year ||
    (year === MIN_DATE.year && (month < MIN_DATE.month || (month === MIN_DATE.month && day < MIN_DATE.day))) ||
    year > MAX_DATE.year ||
    (year === MAX_DATE.year && (month > MAX_DATE.month || (month === MAX_DATE.month && day > MAX_DATE.day)))
  ) {
    throw new EngineError(
      'ENGINE_RANGE',
      `birthDate ${birthDate} outside supported range 1900-01-01..2100-12-31`,
    );
  }
  return { year, month, day };
}

export function parseBirthTime(birthTime: string | null): { hour: number; minute: number } | null {
  if (birthTime === null || birthTime === undefined || birthTime === '') return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(birthTime.trim());
  if (!m) throw new EngineError('ENGINE_INPUT', `birthTime must be HH:mm, got: ${birthTime}`);
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) throw new EngineError('ENGINE_INPUT', `invalid birthTime: ${birthTime}`);
  return { hour, minute };
}

function assertTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
  } catch {
    throw new EngineError('ENGINE_TIMEZONE', `unknown IANA timezone: ${timeZone}`);
  }
}

// ---------------- pillar construction ----------------

function buildPillar(ganZhi: GanZhi, dayGan: Gan): Pillar {
  if (ganZhi.length !== 2 || !GAN.includes(ganZhi[0] as Gan) || !ZHI.includes(ganZhi[1] as Zhi)) {
    throw new EngineError('ENGINE_INPUT', `malformed ganZhi from calendar library: ${ganZhi}`);
  }
  const gan = ganZhi[0] as Gan;
  const zhi = ganZhi[1] as Zhi;
  const hiddenGan = ZHI_HIDDEN_GAN[zhi];
  return {
    gan,
    zhi,
    ganZhi,
    ganWuXing: GAN_WU_XING[gan],
    zhiWuXing: ZHI_WU_XING[zhi],
    ganShiShen: shiShen(dayGan, gan),
    hiddenGan,
    hiddenGanShiShen: hiddenGan.map((g) => shiShen(dayGan, g)),
    naYin: NA_YIN[ganZhi],
  };
}

function emptyWuXingCount(): Record<WuXing, number> {
  return { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
}

function wuXingDistribution(pillars: FourPillars, dayWuXing: WuXing): WuXingDistribution {
  const ganCount = emptyWuXingCount();
  const zhiCount = emptyWuXingCount();
  const all = [pillars.year, pillars.month, pillars.day, pillars.hour].filter((p): p is Pillar => p !== null);
  for (const p of all) {
    ganCount[p.ganWuXing] += 1;
    zhiCount[p.zhiWuXing] += 1;
  }
  const total = emptyWuXingCount();
  for (const wx of Object.keys(total) as WuXing[]) total[wx] = ganCount[wx] + zhiCount[wx];
  // 同我（比肩劫财）+ 生我（正偏印）为助；其余为克泄耗
  let support = 0;
  let drain = 0;
  for (const wx of Object.keys(total) as WuXing[]) {
    const n = total[wx];
    if (n === 0) continue;
    if (wx === dayWuXing) support += n;
    else if (SHENG_MAP[wx] === dayWuXing) support += n; // 生我
    else drain += n;
  }
  return { ganCount, zhiCount, total, support, drain };
}

const SHENG_MAP: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };

// ---------------- solar term info ----------------

/**
 * 定位生辰时刻前后的节气。
 * Solar(y,1,1) 的节气表覆盖 大雪(y-1) → 惊蛰(y+1)，足以定位当年任意日期。
 * @param at 生辰时刻（按墙上时间组件构造的伪 UTC 毫秒，仅用于排序比较）
 */
function solarTermInfo(year: number, month: number, day: number, hour: number, minute: number): SolarTermInfo {
  let table: Record<string, { getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number; toYmdHms(): string }>;
  try {
    table = Solar.fromYmd(year, 1, 1).getLunar().getJieQiTable();
  } catch {
    return { passedJie: null, passedJieAt: null, nextJie: null, nextJieAt: null };
  }
  const entries: { name: string; t: number; s: string }[] = [];
  for (const [name, dt] of Object.entries(table)) {
    entries.push({
      name,
      t: Date.UTC(dt.getYear(), dt.getMonth() - 1, dt.getDay(), dt.getHour(), dt.getMinute()),
      s: dt.toYmdHms(),
    });
  }
  entries.sort((a, b) => a.t - b.t);
  const at = Date.UTC(year, month - 1, day, hour, minute);
  let prev: (typeof entries)[number] | null = null;
  let next: (typeof entries)[number] | null = null;
  for (const e of entries) {
    if (e.t <= at) prev = e;
    else if (!next) next = e;
  }
  return {
    passedJie: prev ? prev.name : null,
    passedJieAt: prev ? prev.s : null,
    nextJie: next ? next.name : null,
    nextJieAt: next ? next.s : null,
  };
}

// ---------------- main entry ----------------

export function computeChart(input: BirthInput): Chart {
  assertTimeZone(input.timezone);
  const date = parseBirthDate(input.birthDate);
  const time = parseBirthTime(input.birthTime);
  const timeKnown = time !== null;

  let chartY: number;
  let chartM: number;
  let chartD: number;
  let chartH: number;
  let chartMi: number;
  let timeResolution: TimeResolution | null = null;

  if (timeKnown && time) {
    if (input.useTrueSolarTime === false) {
      // 关闭真太阳时：直接使用输入的当地墙上时间
      chartY = date.year;
      chartM = date.month;
      chartD = date.day;
      chartH = time.hour;
      chartMi = time.minute;
      timeResolution = {
        enteredWall: formatWall({ year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute }),
        utcInstant: wallToUtc(
          { year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute },
          input.timezone,
        ).toISOString(),
        trueSolarWall: formatWall({ year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute }),
        correctionMinutes: 0,
        equationOfTimeMinutes: 0,
        longitudeCorrectionMinutes: 0,
        tzOffsetMinutes: 0,
        standardOffsetMinutes: 0,
        daylightSavingMinutes: 0,
      };
    } else {
      const resolved = resolveTrueSolarTime(
        { year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute },
        input.timezone,
        input.longitude,
      );
      chartY = resolved.wall.year;
      chartM = resolved.wall.month;
      chartD = resolved.wall.day;
      chartH = resolved.wall.hour;
      chartMi = resolved.wall.minute;
      const entered = { year: date.year, month: date.month, day: date.day, hour: time.hour, minute: time.minute };
      timeResolution = {
        enteredWall: formatWall(entered),
        utcInstant: resolved.utc.toISOString(),
        trueSolarWall: formatWall(resolved.wall),
        // 原值返回，不做展示用四舍五入：净值必须精确等于 均时差 + 经度校正 + 夏令时调整，
        // 否则页面上列的几行数加不起来（每条各自进位的最大偏差 0.1min = 6s）。
        // 小数位是显示层的事，见 features/bazi-chart/chart-display.tsx 与 features/solar-time/format.ts。
        correctionMinutes: resolved.correctionMinutes,
        equationOfTimeMinutes: resolved.equationOfTimeMinutes,
        longitudeCorrectionMinutes: resolved.longitudeCorrectionMinutes,
        tzOffsetMinutes: resolved.tzOffsetMinutes,
        standardOffsetMinutes: resolved.standardOffsetMinutes,
        daylightSavingMinutes: resolved.daylightSavingMinutes,
      };
    }
  } else {
    // 时辰未知：以当地正午定日柱（并标记节气边界歧义，见 solarTerm）
    chartY = date.year;
    chartM = date.month;
    chartD = date.day;
    chartH = 12;
    chartMi = 0;
  }

  const lunar = Solar.fromYmdHms(chartY, chartM, chartD, chartH, chartMi, 0).getLunar();

  // 锁定适配器：四柱
  const yearGz = lunar.getYearInGanZhiExact();
  const monthGz = lunar.getMonthInGanZhiExact();
  const dayGz = lunar.getDayInGanZhi();
  const hourGz = timeKnown ? lunar.getTimeInGanZhi() : null;

  const dayGan = lunar.getDayGan() as Gan;
  const pillars: FourPillars = {
    year: buildPillar(yearGz, dayGan),
    month: buildPillar(monthGz, dayGan),
    day: buildPillar(dayGz, dayGan),
    hour: hourGz ? buildPillar(hourGz, dayGan) : null,
  };

  const dayWuXing = GAN_WU_XING[dayGan];

  // 大运：起运岁数 + 8 步运柱。时间基准与四柱一致（真太阳时校正后的墙上时间）。
  // 性别未填按男（阳年顺排默认，PRD 决策 6）；节气表异常时降级为 null。
  const luck = computeLuckPillars({
    year: chartY,
    month: chartM,
    day: chartD,
    hour: chartH,
    minute: chartMi,
    yearGan: pillars.year.gan,
    monthGanZhi: pillars.month.ganZhi,
    gender: input.gender,
  });

  return {
    engine: {
      name: 'bazipattern',
      version: ENGINE_VERSION,
      library: ENGINE_LIBRARY,
      // 单一来源：./ruleset.ts。chart.engine.conventions 是这份约定的运行时副本，
      // 页面上的 Conventions 表与它由同一处断言（见 methodology 页），不允许各写一份。
      conventions: { ...ENGINE_CONVENTIONS },
    },
    input,
    timeKnown,
    time: timeResolution,
    pillars,
    dayMaster: { gan: dayGan, wuXing: dayWuXing, yinYang: GAN_YIN_YANG[dayGan] },
    zodiac: lunar.getYearShengXiao(),
    wuXing: wuXingDistribution(pillars, dayWuXing),
    lunar: {
      // 注意：此处为农历纪年（正月初一基准）的展示标签，与年柱（立春基准）可能不同
      year: lunar.getYearInGanZhi(),
      month: lunar.getMonthInChinese(),
      day: lunar.getDayInChinese(),
      time: timeKnown ? lunar.getTimeZhi() + '时' : null,
    },
    solarTerm: solarTermInfo(chartY, chartM, chartD, chartH, chartMi),
    luckPillars: luck ? luck.luckPillars : null,
    qiYun: luck ? luck.qiYun : null,
  };
}

/** 便捷导出：时辰名（供 UI 展示，如 '午时'） */
export function shiChenOf(hour: number): string {
  return zhiOfHour(hour) + '时';
}

export { JIE_QI_NAMES, SHI_SHEN };
