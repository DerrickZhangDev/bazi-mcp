/**
 * Synastry (合盘) — 两张盘之间的结构性关系。
 *
 * 设计原则（与整个引擎一致）：**只输出事实，不输出判定**。
 * 这里没有"匹配度百分比"——把三组计数平均成一个分数是凭空制造精度，
 * 而我们能诚实给出的东西反而更多：日主五行关系、双方五行互补、
 * 跨盘 16 组天干对 + 16 组地支对命中的冲合刑害、夫妻宫（日支×日支）、生肖关系。
 *
 * 零历法库依赖，Node 与浏览器同构，可被 selftest 直接跑。
 */
import type { Gan, ShiShen, WuXing, Zhi } from './constants.ts';
import { GAN_WU_XING, ZHI_SHENG_XIAO, ZHI_WU_XING, shiShen } from './constants.ts';
import {
  PILLAR_LABEL_EN,
  PILLAR_ORDER,
  branchPairRelations,
  stemPairRelations,
  type InteractionKind,
  type PillarKey,
} from './interactions.ts';
import type { Chart, FourPillars } from './types.ts';

/* ------------------------------------------------------------------ *
 * 五行生克环
 * ------------------------------------------------------------------ */

export const ELEMENT_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

/** 相生：我生者 */
const GENERATES: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
/** 相克：我克者 */
const CONTROLS: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const WU_XING_EN: Record<WuXing, string> = { 木: 'Wood', 火: 'Fire', 土: 'Earth', 金: 'Metal', 水: 'Water' };

const ANIMAL_EN: Record<string, string> = {
  鼠: 'Rat', 牛: 'Ox', 虎: 'Tiger', 兔: 'Rabbit', 龙: 'Dragon', 蛇: 'Snake',
  马: 'Horse', 羊: 'Goat', 猴: 'Monkey', 鸡: 'Rooster', 狗: 'Dog', 猪: 'Pig',
};

export function elementEn(wx: WuXing): string {
  return WU_XING_EN[wx];
}

/** A 的日主五行相对 B 的日主五行，正好落在五种关系之一（相生环 + 相克环覆盖全部 25 种组合） */
export type ElementLink = 'same' | 'a-generates-b' | 'b-generates-a' | 'a-controls-b' | 'b-controls-a';

export function elementLink(a: WuXing, b: WuXing): ElementLink {
  if (a === b) return 'same';
  if (GENERATES[a] === b) return 'a-generates-b';
  if (GENERATES[b] === a) return 'b-generates-a';
  if (CONTROLS[a] === b) return 'a-controls-b';
  if (CONTROLS[b] === a) return 'b-controls-a';
  // 五行环的数学性质保证不会走到这里
  throw new Error(`[synastry] unmapped element pair: ${a}/${b}`);
}

/** 关系的书面语（不含吉凶判断） */
export const ELEMENT_LINK_NOTE: Record<ElementLink, string> = {
  same: 'Same element — the two day masters mirror each other. Classical readings call this a peer bond: easy mutual recognition, and the same blind spots.',
  'a-generates-b': 'A’s element generates B’s. In classical readings the generating side is the one that feeds, sponsors or sets up conditions.',
  'b-generates-a': 'B’s element generates A’s. The support runs from B toward A.',
  'a-controls-b': 'A’s element controls B’s. Control is a structural relationship, not a verdict — it is read as steering, standards or pressure, depending on the rest of both charts.',
  'b-controls-a': 'B’s element controls A’s. The steering or pressure runs from B toward A.',
};

/* ------------------------------------------------------------------ *
 * 输入投影（便于离线自测，不必先算两张真盘）
 * ------------------------------------------------------------------ */

export interface SynastryInput {
  dayMaster: Gan;
  pillars: FourPillars;
  /** 八个字的五行合计（4 天干 + 4 地支） */
  counts: Record<WuXing, number>;
  /** 年支生肖（中文），如 '蛇' */
  zodiac: string;
}

export function fromChart(chart: Chart): SynastryInput {
  return {
    dayMaster: chart.dayMaster.gan,
    pillars: chart.pillars,
    counts: chart.wuXing.total,
    zodiac: chart.zodiac,
  };
}

/* ------------------------------------------------------------------ *
 * 跨盘关系
 * ------------------------------------------------------------------ */

export interface CrossHit {
  level: 'stem' | 'branch';
  /** A 的哪一柱 */
  aPillar: PillarKey;
  /** B 的哪一柱 */
  bPillar: PillarKey;
  /** 两个字（A 在前） */
  chars: [string, string];
  kind: InteractionKind;
  labelZh: string;
  label: string;
  element?: WuXing;
  detail: string;
}

/** 和谐类 / 摩擦类：用于计数展示，注意二者不互相抵消 */
const HARMONY_KINDS: InteractionKind[] = ['stem-combination', 'branch-combination', 'branch-trine', 'branch-direction'];
const FRICTION_KINDS: InteractionKind[] = ['stem-clash', 'branch-clash', 'branch-harm', 'branch-punishment', 'branch-self-punishment'];

function sides(key: PillarKey): string {
  return `${PILLAR_LABEL_EN[key].toLowerCase()} pillar`;
}

function crossDetail(level: 'stem' | 'branch', aKey: PillarKey, bKey: PillarKey, chars: [string, string], kind: InteractionKind, element?: WuXing): string {
  const [x, y] = chars;
  const el = element ? `${WU_XING_EN[element]} ${element}` : '';
  const where = `A’s ${sides(aKey)} and B’s ${sides(bKey)}`;
  switch (kind) {
    case 'stem-combination':
      return `${where}: stems ${x} and ${y} combine, reading as the two pulling toward ${el}.`;
    case 'stem-clash':
      return `${where}: stems ${x} and ${y} sit in direct opposition — opposite elements facing each other.`;
    case 'branch-combination':
      return `${where}: branches ${x} and ${y} form a six-combination, binding their qi toward ${el}.`;
    case 'branch-clash':
      return `${where}: branches ${x} and ${y} clash — the strongest structural tension in the system.`;
    case 'branch-harm':
      return `${where}: branches ${x} and ${y} form a harm — quieter than a clash, but it persists.`;
    case 'branch-punishment':
      return `${where}: branches ${x} and ${y} punish each other — a repeating, self-reinforcing pattern.`;
    case 'branch-self-punishment':
      return `${where}: both carry ${x} — the branch doubles on itself.`;
    default:
      return `${where}: ${x} and ${y}.`;
  }
}

/**
 * 跨盘关系全扫：A 的四柱 × B 的四柱。
 * 天干 16 对 + 地支 16 对，只返回命中的关系（无命中即无输出，不补位）。
 * 输出顺序固定：先按柱序扫天干，再按柱序扫地支 —— 同一对输入永远同序。
 */
export function crossInteractions(a: SynastryInput, b: SynastryInput): CrossHit[] {
  const hits: CrossHit[] = [];
  const keysA = PILLAR_ORDER.filter((k) => a.pillars[k] !== null);
  const keysB = PILLAR_ORDER.filter((k) => b.pillars[k] !== null);

  const push = (level: 'stem' | 'branch', ka: PillarKey, kb: PillarKey, chars: [string, string], rels: ReturnType<typeof stemPairRelations>) => {
    for (const rel of rels) {
      hits.push({
        level,
        aPillar: ka,
        bPillar: kb,
        chars,
        kind: rel.kind,
        labelZh: rel.labelZh,
        label: rel.label,
        element: rel.element,
        detail: crossDetail(level, ka, kb, chars, rel.kind, rel.element),
      });
    }
  };

  for (const ka of keysA) {
    for (const kb of keysB) {
      const pa = a.pillars[ka]!;
      const pb = b.pillars[kb]!;
      push('stem', ka, kb, [pa.gan, pb.gan], stemPairRelations(pa.gan, pb.gan));
    }
  }
  for (const ka of keysA) {
    for (const kb of keysB) {
      const pa = a.pillars[ka]!;
      const pb = b.pillars[kb]!;
      push('branch', ka, kb, [pa.zhi, pb.zhi], branchPairRelations(pa.zhi, pb.zhi));
    }
  }
  return hits;
}

/* ------------------------------------------------------------------ *
 * 五行互补
 * ------------------------------------------------------------------ */

export interface ElementExchangeRow {
  element: WuXing;
  en: string;
  /** A 的八个字里该五行出现次数 */
  aCount: number;
  bCount: number;
  /** 只有 A 有 */
  fromA: boolean;
  /** 只有 B 有 */
  fromB: boolean;
  /** 双方都缺 */
  absentBoth: boolean;
}

export function elementExchange(a: SynastryInput, b: SynastryInput): ElementExchangeRow[] {
  return ELEMENT_ORDER.map((element) => {
    const aCount = a.counts[element];
    const bCount = b.counts[element];
    return {
      element,
      en: WU_XING_EN[element],
      aCount,
      bCount,
      fromA: aCount > 0 && bCount === 0,
      fromB: bCount > 0 && aCount === 0,
      absentBoth: aCount === 0 && bCount === 0,
    };
  });
}

/* ------------------------------------------------------------------ *
 * 日主关系（含十神视角）
 * ------------------------------------------------------------------ */

export interface DayMasterRelation {
  a: { gan: Gan; element: WuXing; yinYang: 'Yang' | 'Yin' };
  b: { gan: Gan; element: WuXing; yinYang: 'Yang' | 'Yin' };
  link: ElementLink;
  /** A 的日主看 B 的日主，是哪个十神 */
  aSeesB: ShiShen;
  /** B 的日主看 A 的日主，是哪个十神 */
  bSeesA: ShiShen;
}

const YANG_GAN: Gan[] = ['甲', '丙', '戊', '庚', '壬'];

function polarity(gan: Gan): 'Yang' | 'Yin' {
  return YANG_GAN.includes(gan) ? 'Yang' : 'Yin';
}

/* ------------------------------------------------------------------ *
 * 生肖关系（年支）
 * ------------------------------------------------------------------ */

export interface ZodiacRelation {
  a: { zhi: Zhi; animalZh: string; animal: string };
  b: { zhi: Zhi; animalZh: string; animal: string };
  hits: { kind: InteractionKind; labelZh: string; label: string; element?: WuXing }[];
}

/* ------------------------------------------------------------------ *
 * 汇总
 * ------------------------------------------------------------------ */

export interface SynastryResult {
  dayMaster: DayMasterRelation;
  /** 五行互补（5 行） */
  exchange: ElementExchangeRow[];
  /** A 缺、B 补上的五行 */
  filledByB: WuXing[];
  /** B 缺、A 补上的五行 */
  filledByA: WuXing[];
  /** 双方都缺的五行 */
  absentBoth: WuXing[];
  /** 跨盘命中的全部关系 */
  cross: CrossHit[];
  /** 夫妻宫：日支 × 日支 的命中（古典合婚的第一顺位参考） */
  spousePalace: CrossHit[];
  zodiac: ZodiacRelation;
  /** 八个字合并后的五行合计（两张盘相加） */
  combined: Record<WuXing, number>;
  tallies: {
    /** 合类（天干合 + 六合 + 三合 + 三会）命中数 */
    harmony: number;
    /** 冲刑害类命中数 */
    friction: number;
  };
}

/**
 * 合盘分析。**不做吉凶判定**：三组计数各自成立，互不抵消，也不折算成分数。
 */
export function synastry(a: SynastryInput, b: SynastryInput): SynastryResult {
  const cross = crossInteractions(a, b);

  const combined = { ...a.counts } as Record<WuXing, number>;
  for (const el of ELEMENT_ORDER) combined[el] += b.counts[el];

  const exchange = elementExchange(a, b);

  const yearA = a.pillars.year!.zhi;
  const yearB = b.pillars.year!.zhi;

  return {
    dayMaster: {
      a: { gan: a.dayMaster, element: GAN_WU_XING[a.dayMaster], yinYang: polarity(a.dayMaster) },
      b: { gan: b.dayMaster, element: GAN_WU_XING[b.dayMaster], yinYang: polarity(b.dayMaster) },
      link: elementLink(GAN_WU_XING[a.dayMaster], GAN_WU_XING[b.dayMaster]),
      aSeesB: shiShen(a.dayMaster, b.dayMaster),
      bSeesA: shiShen(b.dayMaster, a.dayMaster),
    },
    exchange,
    filledByB: exchange.filter((r) => r.fromB).map((r) => r.element),
    filledByA: exchange.filter((r) => r.fromA).map((r) => r.element),
    absentBoth: exchange.filter((r) => r.absentBoth).map((r) => r.element),
    cross,
    spousePalace: cross.filter((h) => h.level === 'branch' && h.aPillar === 'day' && h.bPillar === 'day'),
    zodiac: {
      a: { zhi: yearA, animalZh: ZHI_SHENG_XIAO[yearA], animal: ANIMAL_EN[ZHI_SHENG_XIAO[yearA]] ?? ZHI_SHENG_XIAO[yearA] },
      b: { zhi: yearB, animalZh: ZHI_SHENG_XIAO[yearB], animal: ANIMAL_EN[ZHI_SHENG_XIAO[yearB]] ?? ZHI_SHENG_XIAO[yearB] },
      hits: branchPairRelations(yearA, yearB).map((r) => ({
        kind: r.kind,
        labelZh: r.labelZh,
        label: r.label,
        element: r.element,
      })),
    },
    combined,
    tallies: {
      harmony: cross.filter((h) => HARMONY_KINDS.includes(h.kind)).length,
      friction: cross.filter((h) => FRICTION_KINDS.includes(h.kind)).length,
    },
  };
}

/** 地支五行（合盘页面展示用） */
export function branchElement(zhi: Zhi): WuXing {
  return ZHI_WU_XING[zhi];
}
