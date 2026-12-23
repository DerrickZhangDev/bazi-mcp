/**
 * 生肖配对（Chinese zodiac compatibility）。
 *
 * 设计立场（与 /compatibility 同一套）：
 *   流行的生肖配对表把地支关系翻译成星级（鼠×牛 4 星、鼠×马 1 星），
 *   本模块做相反的事——**把星级还原成关系本身**，并公开这些关系从哪来。
 *   因此这里没有分数、没有"吉/凶"、没有百分比，只有：
 *     六合 / 六冲 / 六害 / 相刑 / 自刑（复用 interactions.ts 的同一张表，不新造数据）
 *     + 两支是否同属一个三合局（三合需三字齐全，两支构不成局）
 *     + 两支五行的生克方向
 *
 * 另一个必须说清的点：生肖只等于**年支**——八字里的一个位置、八个字里的一个字。
 * 完整合盘看的是四柱之间的 16 组天干 + 16 组地支关系（见 engine/synastry.ts）。
 *
 * 与 constants.ts 同规则：全是固定映射，不调用历法库，Node / 浏览器同构。
 */
import { ZHI_WU_XING, type WuXing, type YinYang, type Zhi } from './constants.ts';
import { BRANCH_TRINES, branchPairRelations, type InteractionKind, type PairRelation } from './interactions.ts';
import { annualPillar } from './annual-pillars.ts';

/* ------------------------------------------------------------------ *
 * 十二生肖元数据
 * ------------------------------------------------------------------ */

export interface ZodiacInfo {
  zhi: Zhi;
  /** 英文名，如 'Rat' */
  animal: string;
  /** 中文名，如 '鼠' */
  animalZh: string;
  pinyin: string;
  /** 地支五行 */
  element: WuXing;
  polarity: YinYang;
  polarityEn: 'Yang' | 'Yin';
  /** 该支所辖时辰（子时跨日，故写 23:00–01:00） */
  hours: string;
  /** 三合局：所属五行 + 另外两位（需要三字齐全才成局） */
  trine: { element: WuXing; mates: Zhi[] };
}

/** 手写部分：只有名字、拼音、时辰是古表，其余全部从已有常数推导 */
const ZODIAC_NAMES: { zhi: Zhi; animal: string; animalZh: string; pinyin: string; hours: string }[] = [
  { zhi: '子', animal: 'Rat', animalZh: '鼠', pinyin: 'Zǐ', hours: '23:00–01:00' },
  { zhi: '丑', animal: 'Ox', animalZh: '牛', pinyin: 'Chǒu', hours: '01:00–03:00' },
  { zhi: '寅', animal: 'Tiger', animalZh: '虎', pinyin: 'Yín', hours: '03:00–05:00' },
  { zhi: '卯', animal: 'Rabbit', animalZh: '兔', pinyin: 'Mǎo', hours: '05:00–07:00' },
  { zhi: '辰', animal: 'Dragon', animalZh: '龙', pinyin: 'Chén', hours: '07:00–09:00' },
  { zhi: '巳', animal: 'Snake', animalZh: '蛇', pinyin: 'Sì', hours: '09:00–11:00' },
  { zhi: '午', animal: 'Horse', animalZh: '马', pinyin: 'Wǔ', hours: '11:00–13:00' },
  { zhi: '未', animal: 'Goat', animalZh: '羊', pinyin: 'Wèi', hours: '13:00–15:00' },
  { zhi: '申', animal: 'Monkey', animalZh: '猴', pinyin: 'Shēn', hours: '15:00–17:00' },
  { zhi: '酉', animal: 'Rooster', animalZh: '鸡', pinyin: 'Yǒu', hours: '17:00–19:00' },
  { zhi: '戌', animal: 'Dog', animalZh: '狗', pinyin: 'Xū', hours: '19:00–21:00' },
  { zhi: '亥', animal: 'Pig', animalZh: '猪', pinyin: 'Hài', hours: '21:00–23:00' },
];

/** 阳支：子寅辰午申戌（与天干阴阳同构，交替分布） */
const YANG_BRANCHES = new Set<Zhi>(['子', '寅', '辰', '午', '申', '戌']);

function trineOf(zhi: Zhi): { element: WuXing; mates: Zhi[] } {
  const group = BRANCH_TRINES.find((t) => t.members.includes(zhi))!;
  return { element: group.element, mates: group.members.filter((m) => m !== zhi) };
}

export const ZODIACS: ZodiacInfo[] = ZODIAC_NAMES.map((n) => ({
  ...n,
  element: ZHI_WU_XING[n.zhi],
  polarity: YANG_BRANCHES.has(n.zhi) ? '阳' : '阴',
  polarityEn: YANG_BRANCHES.has(n.zhi) ? 'Yang' : 'Yin',
  trine: trineOf(n.zhi),
}));

const BY_ZHI = new Map<Zhi, ZodiacInfo>(ZODIACS.map((z) => [z.zhi, z]));

export function zodiacByBranch(zhi: Zhi): ZodiacInfo {
  return BY_ZHI.get(zhi)!;
}

/** 按英文名或中文名查（大小写不敏感），供 URL / 表单使用 */
export function zodiacByAnimal(name: string): ZodiacInfo | null {
  const q = name.trim().toLowerCase();
  return ZODIACS.find((z) => z.animal.toLowerCase() === q || z.animalZh === name.trim()) ?? null;
}

/** 生肖名 → slug（'Rat' → 'rat'），供程序化 URL 使用 */
export function zodiacSlug(z: ZodiacInfo): string {
  return z.animal.toLowerCase();
}

/**
 * 公历年 Y 的生肖（**立春口径**，即年支）。
 * 流行的生肖表按春节换年，两者在春节到立春之间的那几周不一致 ——
 * 本函数给的是八字年支，页面必须说明这一点，而不是假装没有分歧。
 */
export function zodiacOfYear(year: number): ZodiacInfo {
  return zodiacByBranch(annualPillar(year)[1] as Zhi);
}

/* ------------------------------------------------------------------ *
 * 关系文案（生肖语境，不用干支术语吓人）
 * ------------------------------------------------------------------ */

const RELATION_TITLE: Record<InteractionKind, { en: string; zh: string }> = {
  'branch-combination': { en: 'Six-combination', zh: '六合' },
  'branch-clash': { en: 'Six-clash', zh: '六冲' },
  'branch-harm': { en: 'Six-harm', zh: '六害' },
  'branch-punishment': { en: 'Punishment', zh: '相刑' },
  'branch-self-punishment': { en: 'Self-punishment', zh: '自刑' },
  'stem-combination': { en: 'Stem combination', zh: '天干五合' },
  'stem-clash': { en: 'Stem clash', zh: '天干相冲' },
  'branch-trine': { en: 'Three-harmony', zh: '三合局' },
  'branch-direction': { en: 'Directional meeting', zh: '三会方' },
};

const ELEMENT_EN: Record<WuXing, string> = {
  木: 'Wood',
  火: 'Fire',
  土: 'Earth',
  金: 'Metal',
  水: 'Water',
};

function relationDetail(kind: InteractionKind, a: ZodiacInfo, b: ZodiacInfo): string {
  const pair = `${a.animal} and ${b.animal}`;
  switch (kind) {
    case 'branch-combination':
      return `${pair} form a 六合 six-combination — the closest pairing in the twelve-branch table, and the one classical matchmakers treat as a natural fit. Read it as a working rhythm between two directions of energy, not as a verdict on two people.`;
    case 'branch-clash':
      return `${pair} sit directly opposite each other on the twelve-branch ring — a 六冲 six-clash. This is the pairing most often described as "too different"; structurally it is tension between two opposed directions, which some charts use well and others do not.`;
    case 'branch-harm':
      return `${pair} form a 六害 six-harm — quieter than a clash and easier to miss. Classical readings describe it as persistent low-level friction that never quite resolves itself.`;
    case 'branch-punishment':
      return `${pair} form a 相刑 punishment — a relation that repeats and reinforces itself. It is read as a pattern the pair keeps returning to, not as an event.`;
    case 'branch-self-punishment':
      return `Both signs are ${a.animal}, and ${a.zhi} is one of the four branches (辰 Dragon, 午 Horse, 酉 Rooster, 亥 Pig) where meeting your own sign is classed as 自刑 self-punishment. Popular tables call same-sign pairings the most compatible; on these four branches the classical reading is the opposite — the same trait doubling on itself.`;
    default:
      return pair;
  }
}

/* ------------------------------------------------------------------ *
 * 配对
 * ------------------------------------------------------------------ */

export interface ZodiacRelation extends PairRelation {
  /** 英文名（Six-combination …） */
  title: string;
  /** 中文名（六合 …） */
  titleZh: string;
  /** 一句人话解释 */
  detail: string;
}

/** 两支的五行关系（相同 / 相生 / 相克） */
export type ElementRelation = 'same' | 'a-generates-b' | 'b-generates-a' | 'a-controls-b' | 'b-controls-a';

const GENERATES: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROLS: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

export interface ZodiacPairing {
  a: ZodiacInfo;
  b: ZodiacInfo;
  /** 地支关系（可叠加；多数组合为空数组） */
  relations: ZodiacRelation[];
  /** 两支同属一个三合局时的信息（三合需三字齐全，两支只是同伴） */
  trineMate: { element: WuXing; third: ZodiacInfo } | null;
  elementRelation: ElementRelation;
  sameAnimal: boolean;
  /** 一句综合（英文） */
  summary: string;
}

function elementRelationOf(a: WuXing, b: WuXing): ElementRelation {
  if (a === b) return 'same';
  if (GENERATES[a] === b) return 'a-generates-b';
  if (GENERATES[b] === a) return 'b-generates-a';
  if (CONTROLS[a] === b) return 'a-controls-b';
  return 'b-controls-a';
}

/**
 * 两个地支（生肖）之间的关系。
 * 注意：传入顺序不影响结果——关系表是无序的，返回的 relations 亦与顺序无关。
 */
export function zodiacPairing(aZhi: Zhi, bZhi: Zhi): ZodiacPairing {
  const a = zodiacByBranch(aZhi);
  const b = zodiacByBranch(bZhi);

  const relations: ZodiacRelation[] = branchPairRelations(aZhi, bZhi).map((r) => ({
    ...r,
    title: RELATION_TITLE[r.kind].en,
    titleZh: RELATION_TITLE[r.kind].zh,
    detail: relationDetail(r.kind, a, b),
  }));

  // 三合同伴：同属一个三合局（且不是同一个支）
  let trineMate: ZodiacPairing['trineMate'] = null;
  if (aZhi !== bZhi) {
    const group = BRANCH_TRINES.find((t) => t.members.includes(aZhi) && t.members.includes(bZhi));
    if (group) {
      const third = group.members.find((m) => m !== aZhi && m !== bZhi)!;
      trineMate = { element: group.element, third: zodiacByBranch(third) };
    }
  }

  const elementRelation = elementRelationOf(a.element, b.element);
  const sameAnimal = aZhi === bZhi;

  let summary: string;
  if (relations.length > 0) {
    const names = relations.map((r) => `${r.title} (${r.titleZh})`).join(' + ');
    summary = `${a.animal} and ${b.animal}: ${names} between the two branches.`;
  } else if (sameAnimal) {
    summary = `${a.animal} and ${b.animal}: the same sign, and not one of the four self-punishing branches — the branch table lists no special relation for it.`;
  } else if (trineMate) {
    summary = `${a.animal} and ${b.animal}: no direct relation. They do both belong to the ${ELEMENT_EN[trineMate.element]} trine (三合), which needs ${trineMate.third.animal} as the third sign to form.`;
  } else {
    summary = `${a.animal} and ${b.animal}: no classical relation between the two branches — which is the ordinary case, not a bad result.`;
  }

  return { a, b, relations, trineMate, elementRelation, sameAnimal, summary };
}

/** 全部 78 个无序组合（含 12 个同生肖组合）——参考表与统计用 */
export function allZodiacPairs(): { a: ZodiacInfo; b: ZodiacInfo; pairing: ZodiacPairing }[] {
  const out: { a: ZodiacInfo; b: ZodiacInfo; pairing: ZodiacPairing }[] = [];
  for (let i = 0; i < ZODIACS.length; i++) {
    for (let j = i; j < ZODIACS.length; j++) {
      out.push({ a: ZODIACS[i], b: ZODIACS[j], pairing: zodiacPairing(ZODIACS[i].zhi, ZODIACS[j].zhi) });
    }
  }
  return out;
}

export interface ZodiacPairingStats {
  /** 无序组合总数（78 = 12×13/2） */
  totalPairs: number;
  /** 至少命中一种关系的组合数 */
  withRelation: number;
  /** 完全没有古典关系的组合数 */
  noRelation: number;
  /** 各关系命中次数（叠加的会各计一次） */
  byKind: Record<string, number>;
  /** 同时命中两种以上关系的组合数 */
  multiKind: number;
  /** 仅有三合同伴关系（无其他关系）的组合数 */
  pureTrineMates: number;
}

/** 全表统计——页面上的"78 对里 53 对没有关系"这句话由它实算，不手写 */
export function zodiacPairingStats(): ZodiacPairingStats {
  const pairs = allZodiacPairs();
  const byKind: Record<string, number> = {};
  let withRelation = 0;
  let multiKind = 0;
  let pureTrineMates = 0;

  for (const { pairing } of pairs) {
    if (pairing.relations.length > 0) withRelation++;
    if (pairing.relations.length > 1) multiKind++;
    if (pairing.relations.length === 0 && pairing.trineMate) pureTrineMates++;
    for (const r of pairing.relations) byKind[r.title] = (byKind[r.title] ?? 0) + 1;
  }

  return {
    totalPairs: pairs.length,
    withRelation,
    noRelation: pairs.length - withRelation,
    byKind,
    multiKind,
    pureTrineMates,
  };
}
