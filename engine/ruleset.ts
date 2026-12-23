/**
 * ★ 规则集身份（rule-set ID）★
 *
 * 为什么需要一个能对外点名的编号：
 *   这个品类里所有"两个网站算得不一样"的争论，最后都落在三个开关上——
 *   年柱在立春那一刻换、日柱在 00:00 换、23:00–23:59 的时干怎么取。
 *   没有编号，别人（和人之外的检索系统）只能引用"那个网站的说法"；
 *   有编号，才能引用"按 bp.lichun.midnight.nightzi.v1 算"。
 *
 * 为什么 ID 不是手写常量：
 *   手写的 ID 会漂。改了一条默认值却忘了改 ID，页面就会长期对外宣称一套
 *   它自己并不执行的规则 —— 比没有 ID 更糟。所以这里把 ID **派生**出来：
 *   每个 token 由实际默认值映射得到（Record 的 key 是字面量联合类型，
 *   新增一个取值时 TypeScript 会直接报缺 key），改默认值 = 换 ID。
 *
 * 与 `chart.engine.conventions` 的关系：
 *   ENGINE_CONVENTIONS 是唯一真值，chart.ts 原样把它写进每张盘。
 *   页面、llms.txt、schema、data 集都读这里，不另写字面量。
 */

import type { ChartConventions } from './types.ts';
import { ENGINE_LIBRARY } from './version.ts';

/** 引擎实际执行的约定。改这里 = 改全站（必须同步重跑自测与 goldenset） */
export const ENGINE_CONVENTIONS: ChartConventions = {
  yearBoundary: 'lichun-exact-moment',
  monthBoundary: 'jie-exact-moment',
  dayBoundary: 'midnight',
  lateZiHourStem: 'next-day-stem',
  lateZiDayPillar: 'current-day',
  defaultTimeBasis: 'true-solar-time',
  qiYunBasis: 'birth-to-jie-days-over-3',
  luckPillarDirection: 'yang-male-forward',
};

/**
 * 对外公布的完整默认值表 —— 比 `ChartConventions` 多出三项：
 * 大运年份标签、地支关系的叠加规则、历法数据源。
 *
 * 为什么分两层：`ENGINE_CONVENTIONS` 会原样写进每张盘的 `chart.engine.conventions`，
 * 是对外的**计算契约**，改动等于改 API 输出；而下面这两条是展示口径，不进 chart。
 * 分开之后，页面可以逐条列出全部十条，chart 的载荷保持不变。
 */
export const RULE_SET_DEFAULTS = {
  ...ENGINE_CONVENTIONS,
  luckPillarLabels: 'start-year-of-block',
  branchInteractions: 'split-pairs-keep-overlaps',
  'engine.library': ENGINE_LIBRARY,
} as const;

export type RuleSetKey = keyof typeof RULE_SET_DEFAULTS;

/**
 * 三个最常引起分歧的开关 → ID token。
 * 刻意只编码这三个：它们解释了跨站差异的绝大多数，也足够短到能被引用。
 */
const YEAR_TOKEN: Record<ChartConventions['yearBoundary'], string> = {
  'lichun-exact-moment': 'lichun',
};

const DAY_TOKEN: Record<ChartConventions['dayBoundary'], string> = {
  midnight: 'midnight',
};

const ZI_TOKEN: Record<ChartConventions['lateZiHourStem'], string> = {
  'next-day-stem': 'nightzi',
};

/**
 * ID 的 schema 版本。**只在 token 的语义变化时**才升（例如把立春改成春节基准）。
 * 与 ENGINE_VERSION 不同：引擎小改（修一个 bug、加一个字段）不换规则集。
 */
export const RULE_SET_SCHEMA = 'v1';

/** 当前规则集编号，如 `bp.lichun.midnight.nightzi.v1` */
export const RULE_SET_ID = [
  'bp',
  YEAR_TOKEN[ENGINE_CONVENTIONS.yearBoundary],
  DAY_TOKEN[ENGINE_CONVENTIONS.dayBoundary],
  ZI_TOKEN[ENGINE_CONVENTIONS.lateZiHourStem],
  RULE_SET_SCHEMA,
].join('.');

/**
 * 一句话说明这个编号意味着什么（英文，可直接被引用）。
 * llms.txt 与 methodology 页共用这一句，避免两处措辞各说各话。
 */
export const RULE_SET_SUMMARY =
  'The year pillar changes at the astronomical instant of 立春 (Start of Spring), never on 1 January or at Lunar New Year; ' +
  'the day pillar changes at 00:00 local solar time; births at 23:00–23:59 keep the current day pillar but take the hour stem from the next day’s day stem.';
