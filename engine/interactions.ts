/**
 * 地支/天干之间的结构性关系 —— 冲、合、刑、害、三合、三会。
 *
 * 与 constants.ts 同规则：这里全是固定古典映射，没有计算、不调用历法库。
 * 每张表都给出中文传统名与英文解释，UI 只做排版，不做判断。
 *
 * 注意（诚实条款）：一份盘里同一个地支对可能同时命中多种关系——
 * 寅巳既是「害」也是「刑」，巳申既是「合」也是「刑」。这不是 bug，
 * 古典体系本来就允许叠加；本模块全部保留，不做挑选。
 */
import type { Gan, WuXing, Zhi } from './constants.ts';
import type { FourPillars } from './types.ts';

export type PillarKey = 'year' | 'month' | 'day' | 'hour';

/** 四柱的固定展示顺序 */
export const PILLAR_ORDER: PillarKey[] = ['year', 'month', 'day', 'hour'];

export const PILLAR_LABEL_EN: Record<PillarKey, string> = {
  year: 'Year',
  month: 'Month',
  day: 'Day',
  hour: 'Hour',
};

export type InteractionKind =
  | 'stem-combination' // 天干五合
  | 'stem-clash' // 天干相冲
  | 'branch-combination' // 地支六合
  | 'branch-clash' // 地支六冲
  | 'branch-harm' // 地支六害
  | 'branch-punishment' // 地支相刑（互刑）
  | 'branch-self-punishment' // 自刑
  | 'branch-trine' // 三合局
  | 'branch-direction'; // 三会方

export interface InteractionHit {
  kind: InteractionKind;
  level: 'stem' | 'branch';
  /** 参与的柱位（按 PILLAR_ORDER 排序） */
  pillars: PillarKey[];
  /** 参与的字 */
  chars: string[];
  /** 传统中文名，如「六冲」 */
  labelZh: string;
  /** 英文名，如 'Clash' */
  label: string;
  /** 一句英文解释（含实际字） */
  detail: string;
  /** 合化 / 局所属五行（仅合、三合、三会有） */
  element?: WuXing;
}

/* ------------------------------------------------------------------ *
 * 固定表
 * ------------------------------------------------------------------ */

/** 天干五合 */
export const STEM_COMBINATIONS: { pair: [Gan, Gan]; element: WuXing }[] = [
  { pair: ['甲', '己'], element: '土' },
  { pair: ['乙', '庚'], element: '金' },
  { pair: ['丙', '辛'], element: '水' },
  { pair: ['丁', '壬'], element: '木' },
  { pair: ['戊', '癸'], element: '火' },
];

/** 天干相冲（戊己居中，无冲） */
export const STEM_CLASHES: [Gan, Gan][] = [
  ['甲', '庚'],
  ['乙', '辛'],
  ['丙', '壬'],
  ['丁', '癸'],
];

/** 地支六合 */
export const BRANCH_COMBINATIONS: { pair: [Zhi, Zhi]; element: WuXing }[] = [
  { pair: ['子', '丑'], element: '土' },
  { pair: ['寅', '亥'], element: '木' },
  { pair: ['卯', '戌'], element: '火' },
  { pair: ['辰', '酉'], element: '金' },
  { pair: ['巳', '申'], element: '水' },
  { pair: ['午', '未'], element: '土' },
];

/** 地支六冲 */
export const BRANCH_CLASHES: [Zhi, Zhi][] = [
  ['子', '午'],
  ['丑', '未'],
  ['寅', '申'],
  ['卯', '酉'],
  ['辰', '戌'],
  ['巳', '亥'],
];

/** 地支六害（穿） */
export const BRANCH_HARMS: [Zhi, Zhi][] = [
  ['子', '未'],
  ['丑', '午'],
  ['寅', '巳'],
  ['卯', '辰'],
  ['申', '亥'],
  ['酉', '戌'],
];

/** 地支相刑（互刑对） */
export const BRANCH_PUNISHMENTS: [Zhi, Zhi][] = [
  // 无恩之刑
  ['寅', '巳'],
  ['巳', '申'],
  ['申', '寅'],
  // 恃势之刑
  ['丑', '戌'],
  ['戌', '未'],
  ['未', '丑'],
  // 无礼之刑
  ['子', '卯'],
];

/** 自刑：同支再现 */
export const BRANCH_SELF_PUNISHMENTS: Zhi[] = ['辰', '午', '酉', '亥'];

/** 三合局 */
export const BRANCH_TRINES: { members: [Zhi, Zhi, Zhi]; element: WuXing; labelZh: string }[] = [
  { members: ['申', '子', '辰'], element: '水', labelZh: '申子辰三合水局' },
  { members: ['亥', '卯', '未'], element: '木', labelZh: '亥卯未三合木局' },
  { members: ['寅', '午', '戌'], element: '火', labelZh: '寅午戌三合火局' },
  { members: ['巳', '酉', '丑'], element: '金', labelZh: '巳酉丑三合金局' },
];

/** 三会方 */
export const BRANCH_DIRECTIONS: {
  members: [Zhi, Zhi, Zhi];
  element: WuXing;
  direction: string;
  labelZh: string;
}[] = [
  { members: ['寅', '卯', '辰'], element: '木', direction: 'East', labelZh: '寅卯辰会东方木' },
  { members: ['巳', '午', '未'], element: '火', direction: 'South', labelZh: '巳午未会南方火' },
  { members: ['申', '酉', '戌'], element: '金', direction: 'West', labelZh: '申酉戌会西方金' },
  { members: ['亥', '子', '丑'], element: '水', direction: 'North', labelZh: '亥子丑会北方水' },
];

/* ------------------------------------------------------------------ *
 * 单对关系判定（矩阵 UI 与全盘分析共用同一份逻辑）
 * ------------------------------------------------------------------ */

const WU_XING_EN: Record<WuXing, string> = { 木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water' };

function samePair<T>(a: T, b: T, pair: [T, T]): boolean {
  return (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);
}

export interface PairRelation {
  kind: InteractionKind;
  labelZh: string;
  label: string;
  element?: WuXing;
}

/** 天干两字之间的关系（可同时命中合与冲——如甲庚只冲不合；戊癸只合不冲） */
export function stemPairRelations(a: Gan, b: Gan): PairRelation[] {
  const out: PairRelation[] = [];
  for (const c of STEM_COMBINATIONS) {
    if (samePair(a, b, c.pair)) {
      out.push({
        kind: 'stem-combination',
        labelZh: '天干五合',
        label: 'Stem combination',
        element: c.element,
      });
    }
  }
  for (const c of STEM_CLASHES) {
    if (samePair(a, b, c)) out.push({ kind: 'stem-clash', labelZh: '天干相冲', label: 'Stem clash' });
  }
  return out;
}

/** 地支两字之间的关系（可叠加：寅巳同属害与刑） */
export function branchPairRelations(a: Zhi, b: Zhi): PairRelation[] {
  const out: PairRelation[] = [];
  for (const c of BRANCH_COMBINATIONS) {
    if (samePair(a, b, c.pair)) {
      out.push({ kind: 'branch-combination', labelZh: '六合', label: 'Combination', element: c.element });
    }
  }
  for (const c of BRANCH_CLASHES) {
    if (samePair(a, b, c)) out.push({ kind: 'branch-clash', labelZh: '六冲', label: 'Clash' });
  }
  for (const c of BRANCH_HARMS) {
    if (samePair(a, b, c)) out.push({ kind: 'branch-harm', labelZh: '六害', label: 'Harm' });
  }
  for (const c of BRANCH_PUNISHMENTS) {
    if (samePair(a, b, c)) out.push({ kind: 'branch-punishment', labelZh: '相刑', label: 'Punishment' });
  }
  if (a === b && BRANCH_SELF_PUNISHMENTS.includes(a)) {
    out.push({ kind: 'branch-self-punishment', labelZh: '自刑', label: 'Self-punishment' });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 全盘分析
 * ------------------------------------------------------------------ */

function englishDetail(kind: InteractionKind, chars: string[], element: WuXing | undefined): string {
  const [x, y] = chars;
  const el = element ? WU_XING_EN[element] : '';
  switch (kind) {
    case 'stem-combination':
      return `${x} and ${y} form a stem combination, read as combining toward ${el} ${element}.`;
    case 'stem-clash':
      return `${x} and ${y} are in direct stem opposition — opposite elements facing each other.`;
    case 'branch-combination':
      return `${x} and ${y} form a six-combination, binding their elements together (toward ${el} ${element}).`;
    case 'branch-clash':
      return `${x} and ${y} are in direct opposition — the strongest structural tension in the system.`;
    case 'branch-harm':
      return `${x} and ${y} form a harm relation — quieter friction than a clash, but persistent.`;
    case 'branch-punishment':
      return `${x} and ${y} form a punishment — a repeating, self-reinforcing pattern.`;
    case 'branch-self-punishment':
      return `${x} appears more than once — the branch punishes itself, doubling its own energy.`;
    case 'branch-trine':
      return `${chars.join(' ')} form a three-harmony, pooling into a full ${el} ${element} structure.`;
    case 'branch-direction':
      return `${chars.join(' ')} form a directional meeting, the strongest possible ${el} ${element} formation.`;
  }
}

/**
 * 分析一张盘里所有的结构性关系。
 *
 * 输出顺序固定：天干对 → 地支对 → 三合 → 三会。
 * 时辰未知（三柱）时按实际存在的柱计算，不做补位。
 */
export function analyzeInteractions(pillars: FourPillars): InteractionHit[] {
  const filled = PILLAR_ORDER.filter((k) => pillars[k] !== null).map((k) => ({
    key: k,
    gan: pillars[k]!.gan,
    zhi: pillars[k]!.zhi,
  }));

  const hits: InteractionHit[] = [];

  // ---- 天干 ----
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      for (const rel of stemPairRelations(filled[i].gan, filled[j].gan)) {
        const chars = [filled[i].gan, filled[j].gan];
        hits.push({
          kind: rel.kind,
          level: 'stem',
          pillars: [filled[i].key, filled[j].key],
          chars,
          labelZh: rel.labelZh,
          label: rel.label,
          element: rel.element,
          detail: englishDetail(rel.kind, chars, rel.element),
        });
      }
    }
  }

  // ---- 地支 ----
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      for (const rel of branchPairRelations(filled[i].zhi, filled[j].zhi)) {
        const chars = [filled[i].zhi, filled[j].zhi];
        hits.push({
          kind: rel.kind,
          level: 'branch',
          pillars: [filled[i].key, filled[j].key],
          chars,
          labelZh: rel.labelZh,
          label: rel.label,
          element: rel.element,
          detail: englishDetail(rel.kind, chars, rel.element),
        });
      }
    }
  }

  // ---- 三合局（需三个字齐全；两个字的半合不单列） ----
  for (const t of BRANCH_TRINES) {
    const matched = filled.filter((p) => t.members.includes(p.zhi));
    const distinct = new Set(matched.map((p) => p.zhi));
    if (distinct.size === 3) {
      hits.push({
        kind: 'branch-trine',
        level: 'branch',
        pillars: matched.map((p) => p.key),
        chars: [...t.members],
        labelZh: t.labelZh,
        label: 'Three-harmony',
        element: t.element,
        detail: englishDetail('branch-trine', [...t.members], t.element),
      });
    }
  }

  // ---- 三会方 ----
  for (const d of BRANCH_DIRECTIONS) {
    const matched = filled.filter((p) => d.members.includes(p.zhi));
    const distinct = new Set(matched.map((p) => p.zhi));
    if (distinct.size === 3) {
      hits.push({
        kind: 'branch-direction',
        level: 'branch',
        pillars: matched.map((p) => p.key),
        chars: [...d.members],
        labelZh: d.labelZh,
        label: `${d.direction} meeting`,
        element: d.element,
        detail: englishDetail('branch-direction', [...d.members], d.element),
      });
    }
  }

  return hits;
}
