/**
 * 流年（annual pillar）与「百年大运流年时间轴」。
 *
 * 流年干支是纯算术：公历年 Y 的年柱 = 六十甲子序位 (Y − 4) mod 60，
 * 因为 1984 年是甲子年。注意语境差异——年柱在八字里随「立春」换，
 * 所以「某公历年」的流年是指该年立春之后生效的那一柱。
 * 本模块不含任何历法库调用，可在服务端、客户端、Node 测试里同构运行。
 */
import { JIA_ZI_60, type GanZhi } from './constants.ts';
import type { LuckPillar } from './types.ts';

/**
 * 公历年 Y 的流年干支。
 * 1984 = 甲子（序位 0），故序位 = ((Y − 4) mod 60 + 60) mod 60。
 */
export function annualPillar(year: number): GanZhi {
  return JIA_ZI_60[(((year - 4) % 60) + 60) % 60];
}

export interface AnnualCell {
  year: number;
  /** 虚岁式年龄：year − birthYear */
  age: number;
  ganZhi: GanZhi;
}

export interface TimelineSegment {
  /** null = 起运之前的早年（按月柱论），或大运不可用时全部归入 */
  luck: LuckPillar | null;
  /** 大运块序号（0-based）；起运前为 null */
  index: number | null;
  years: AnnualCell[];
}

export interface BuildTimelineParams {
  birthYear: number;
  luckPillars: LuckPillar[] | null;
  /** 展示年数，默认 100 年（出生年起算） */
  span?: number;
}

/**
 * 把 100 个流年按大运块分组。
 *
 * 引擎给出 8 步大运（约 80 年）；起运之前的若干年（童年）不属于任何大运块，
 * 用 luck = null 的段表示，而不是硬塞进第一步。起运之后不足 100 年的部分
 * 同样以原样呈现——宁可有空白，也不编造第 9、10 步。
 */
export function buildLuckTimeline({ birthYear, luckPillars, span = 100 }: BuildTimelineParams): TimelineSegment[] {
  const segments: TimelineSegment[] = [];
  let current: TimelineSegment | null = null;

  for (let i = 0; i < span; i++) {
    const year = birthYear + i;
    const cell: AnnualCell = { year, age: i, ganZhi: annualPillar(year) };

    let luck: LuckPillar | null = null;
    let index: number | null = null;
    if (luckPillars) {
      const idx = luckPillars.findIndex((lp) => year >= lp.startYear && year <= lp.endYear);
      if (idx >= 0) {
        luck = luckPillars[idx];
        index = idx;
      }
    }

    if (!current || current.index !== index) {
      current = { luck, index, years: [] };
      segments.push(current);
    }
    current.years.push(cell);
  }

  return segments;
}
