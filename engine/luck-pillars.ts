/**
 * 大运（Luck Pillars）计算。
 *
 * 规则在本模块内实现，不调用 lunar-javascript 的 Yun/DaYun——
 * 库的大运实现仅作为 selftest 的交叉验证 Oracle（见 __tests__/selftest.mts J 组）。
 * 这样方向判定直接使用已锁定的年柱（立春精确时刻），
 * 不会因库内部 EightChar 的年柱约定差异而在立春边界产生偏差。
 *
 * 古典规则：
 * - 方向：阳年男 / 阴年女 顺排（从月柱顺推）；阴年男 / 阳年女 逆排。
 *   性别未填按男处理（PRD 决策 6：不填按阳年顺排默认 + UI 脚注说明）。
 * - 序列：月柱在六十甲子中的序位 ±1 步进，共 8 步（每步约 10 年）。
 * - 年份标签：每步大运的起止公历年取「该步起始时刻所在的公历年」
 *   （首步即起运日期所在年，之后每步 +10）。起运折算可能跨进第二个
 *   公历年（1986-09-12 + 8 岁 9 个月 → 1995-06），标签因此不早于实际起运。
 * - 起运岁数：出生时刻到「下一节（顺排）/ 上一节（逆排）」的天数 ÷ 3。
 *   只数节（立春/惊蛰/…/小寒），不数中气（雨水/春分/…/大寒）。
 *   古典折算：3 天 = 1 岁，1 天 = 4 个月，余月 × 30 天。
 * - 时间基准：与四柱一致——传入的应是真太阳时校正后的墙上时间
 *   （用户关闭真太阳时则为原始墙上时间）。节气表时刻为北京时，
 *   两者在“真太阳时”口径下一致（见 chart.ts 头部说明）。
 */
import lunarJs from '../vendor/lunar-javascript/lunar.js';
import { GAN_YIN_YANG, JIA_ZI_60, type Gan, type GanZhi } from './constants.ts';
import type { LuckPillar, QiYun } from './types.ts';

const { Solar } = lunarJs;

/** 十二节（大运起排只数节，不数中气） */
const JIE_NAMES = new Set([
  '立春', '惊蛰', '清明', '立夏', '芒种', '小暑',
  '立秋', '白露', '寒露', '立冬', '大雪', '小寒',
]);

export interface LuckPillarsResult {
  luckPillars: LuckPillar[];
  qiYun: QiYun;
}

export interface LuckPillarsParams {
  /** 排盘实际使用的墙上时间组件（真太阳时校正后） */
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 年干（取自锁定适配器的年柱） */
  yearGan: Gan;
  /** 月柱干支（取自锁定适配器的月柱） */
  monthGanZhi: GanZhi;
  /** 性别；null 按男（阳年顺排默认） */
  gender: 'male' | 'female' | null;
}

/** 时辰索引（子=0 … 亥=11）；23:00-23:59 归子时 */
export function zhiIndexAt(hour: number): number {
  return Math.floor(((hour + 1) % 24) / 2);
}

/**
 * 古典起运折算（时辰粒度）：
 *   整天差 × 4 个月 + 时辰差 × 10 天；满 12 个月为 1 岁，即 3 天 = 1 岁。
 * 与 lunar-javascript 的 sect=1 折算一致（库仅作 Oracle）；
 * 区别：库把 23:00-23:59 误判为亥时（其 getTimeZhiIndex 的字符串匹配缺陷），
 * 本实现按正确约定归子时——节气时刻落在 23 点档时两者会有一次时辰差。
 */
export function convertIntervalToAge(
  birth: { y: number; m: number; d: number; h: number },
  boundary: { y: number; m: number; d: number; h: number },
): { years: number; months: number; days: number } {
  let dayDiff = Math.round(
    (Date.UTC(boundary.y, boundary.m - 1, boundary.d) - Date.UTC(birth.y, birth.m - 1, birth.d)) / 86400000,
  );
  let hourDiff = zhiIndexAt(boundary.h) - zhiIndexAt(birth.h);
  if (hourDiff < 0) {
    // 边界时刻的时辰早于出生时辰：借位一天（整天差已按日期计，需回退）
    hourDiff += 12;
    dayDiff -= 1;
  }
  const monthDiff = Math.floor((hourDiff * 10) / 30);
  const month = dayDiff * 4 + monthDiff;
  const day = hourDiff * 10 - monthDiff * 30;
  const years = Math.floor(month / 12);
  return { years, months: month - years * 12, days: day };
}

/** 出生时刻的公历日期 + 岁/月/日（Date 自动归一化月末溢出） */
function addAgeToDate(year: number, month: number, day: number, years: number, months: number, days: number): string {
  const d = new Date(Date.UTC(year + years, month - 1 + months, day + days));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

interface JieEntry {
  name: string;
  y: number;
  m: number;
  d: number;
  h: number;
  mi: number;
  /** 伪 UTC 毫秒（仅用于排序/比较，语义为北京时钟面时间） */
  t: number;
}

/**
 * 定位出生时刻之前/之后的节。
 * 单年节气表（Solar(y,1,1)）覆盖约 大雪(y-1) → 惊蛰(y+1)，
 * 最近的节永远在 ±35 天内；仍合并 y-1 / y / y+1 三年表兜底，防边界缺口。
 */
function findBoundaryJie(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  forward: boolean,
): { name: string; y: number; m: number; d: number; h: number; mi: number } | null {
  const entries: JieEntry[] = [];
  const seen = new Set<string>();
  for (const tableYear of [year - 1, year, year + 1]) {
    let table: Record<string, { getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number }>;
    try {
      table = Solar.fromYmd(tableYear, 1, 1).getLunar().getJieQiTable();
    } catch {
      continue;
    }
    for (const [name, dt] of Object.entries(table)) {
      if (!JIE_NAMES.has(name)) continue;
      const key = `${dt.getYear()}-${dt.getMonth()}-${dt.getDay()}-${dt.getHour()}-${dt.getMinute()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        name,
        y: dt.getYear(),
        m: dt.getMonth(),
        d: dt.getDay(),
        h: dt.getHour(),
        mi: dt.getMinute(),
        t: Date.UTC(dt.getYear(), dt.getMonth() - 1, dt.getDay(), dt.getHour(), dt.getMinute()),
      });
    }
  }
  entries.sort((a, b) => a.t - b.t);
  const at = Date.UTC(year, month - 1, day, hour, minute);

  if (forward) {
    const next = entries.find((e) => e.t > at);
    if (!next) return null;
    return { name: next.name, y: next.y, m: next.m, d: next.d, h: next.h, mi: next.mi };
  }
  let prev: JieEntry | null = null;
  for (const e of entries) {
    if (e.t <= at) prev = e;
  }
  if (!prev) return null;
  return { name: prev.name, y: prev.y, m: prev.m, d: prev.d, h: prev.h, mi: prev.mi };
}

/**
 * 计算大运。节气表异常时返回 null（展示层降级，不影响四柱）。
 */
export function computeLuckPillars(params: LuckPillarsParams): LuckPillarsResult | null {
  const { year, month, day, hour, minute, yearGan, monthGanZhi, gender } = params;

  // 方向：阳年男 / 阴年女顺排；性别未填按男（PRD 决策 6）
  const yangYear = GAN_YIN_YANG[yearGan] === '阳';
  const effectiveMale = gender !== 'female';
  const forward = yangYear === effectiveMale;

  // 起运：数到下一节（顺）或上一节（逆），按古典时辰粒度折算。
  // 注意区间方向：顺排 = 出生 → 下一节；逆排 = 上一节 → 出生（与库一致）。
  const boundary = findBoundaryJie(year, month, day, hour, minute, forward);
  if (!boundary) return null;
  const birthAt = { y: year, m: month, d: day, h: hour };
  const boundaryAt = { y: boundary.y, m: boundary.m, d: boundary.d, h: boundary.h };
  const age = forward ? convertIntervalToAge(birthAt, boundaryAt) : convertIntervalToAge(boundaryAt, birthAt);

  // 序列：从月柱序位 ±1 步进 8 步
  const monthIdx = JIA_ZI_60.indexOf(monthGanZhi);
  if (monthIdx < 0) return null;
  const step = forward ? 1 : -1;
  const firstAge = age.years + 1; // 古典“X 岁起运”块：起运岁数向下取整 +1 起
  // 起运日期（历法算术），同时是年份标签的基准：首步大运的起始年取起运日期
  // 所在的公历年，因为起运折算可能跨进第二个公历年（1986-09-12 + 8 岁 9 个月
  // → 1995-06-12）。旧公式「出生年 + 起运整岁数」会把这类盘整块标早一年
  // （首运标成 1994–2003，而起运实在 1995-06），并让「当前大运」在起运那年
  // 的头几个月错划到上一步。
  const startDate = addAgeToDate(year, month, day, age.years, age.months, age.days);
  const firstStartYear = Number(startDate.slice(0, 4));
  const luckPillars: LuckPillar[] = [];
  for (let i = 0; i < 8; i++) {
    const ganZhi = JIA_ZI_60[(monthIdx + step * (i + 1) + 600) % 60];
    const startAge = firstAge + i * 10;
    luckPillars.push({
      ganZhi,
      startYear: firstStartYear + i * 10,
      endYear: firstStartYear + i * 10 + 9,
      startAge,
      endAge: startAge + 9,
    });
  }

  return {
    luckPillars,
    qiYun: {
      years: age.years,
      months: age.months,
      days: age.days,
      direction: forward ? 'forward' : 'backward',
      startDate,
      boundaryJie: boundary.name,
    },
  };
}
