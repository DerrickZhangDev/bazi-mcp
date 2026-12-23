/**
 * 概念工具页的参考数据与文案语料。
 *
 * 设计判据（见竞品审计报告）：
 *   「标题如果读起来像我产品里的一章，就是错的。」
 * 因此这里的每一段都按"用户搜索的那个问题"来写，而不是按我们的功能分区来写。
 *
 * 所有古典映射（五行/十神/干支）都是固定表，与 src/engine/constants.ts 同源。
 * 本文件是纯数据，服务端与客户端都可导入。
 */
import type { ReactNode } from 'react';
import type { Gan, ShiShen, WuXing, Zhi } from '@/engine/constants.ts';
// 相对路径（不是 @/ 别名）是有意的：本文件会被 src/engine/__tests__/selftest.mts
// 在**纯 Node** 下直接加载，而 @/ 别名只有打包器与打桩的检查脚本能解析。
// 下面那行是 type-only import，编译期即擦除，所以用别名没事；这行是值导入，必须是相对路径。
import { ENGINE_VERSION } from '../../engine/version.ts';
import type { ResultKey } from './result-key.ts';

/* ------------------------------------------------------------------ *
 * 五行
 * ------------------------------------------------------------------ */

export interface ElementMeta {
  zh: WuXing;
  en: string;
  pinyin: string;
  /** 中式象征色（与 chart-display 同源） */
  color: string;
  /** 相生：我生者 */
  generates: WuXing;
  /** 相克：我克者 */
  controls: WuXing;
  season: string;
  /** 该五行的天干 */
  stems: string;
  /** 该五行的地支 */
  branches: string;
}

export const ELEMENTS: ElementMeta[] = [
  {
    zh: '木', en: 'Wood', pinyin: 'Mù', color: '#3E7C4F',
    generates: '火', controls: '土', season: 'Spring',
    stems: '甲 乙', branches: '寅 卯',
  },
  {
    zh: '火', en: 'Fire', pinyin: 'Huǒ', color: '#C0392B',
    generates: '土', controls: '金', season: 'Summer',
    stems: '丙 丁', branches: '巳 午',
  },
  {
    zh: '土', en: 'Earth', pinyin: 'Tǔ', color: '#B8860B',
    generates: '金', controls: '水', season: 'Late summer · seasonal transitions',
    stems: '戊 己', branches: '辰 戌 丑 未',
  },
  {
    zh: '金', en: 'Metal', pinyin: 'Jīn', color: '#8A8F98',
    generates: '水', controls: '木', season: 'Autumn',
    stems: '庚 辛', branches: '申 酉',
  },
  {
    zh: '水', en: 'Water', pinyin: 'Shuǐ', color: '#2C5F8A',
    generates: '木', controls: '火', season: 'Winter',
    stems: '壬 癸', branches: '亥 子',
  },
];

/** 相克关系的通俗解释（用于生克环的说明文案） */
export const CONTROL_NOTES: { pair: string; note: string }[] = [
  { pair: 'Wood → Earth', note: 'roots break up soil' },
  { pair: 'Earth → Water', note: 'banks and dams hold a river' },
  { pair: 'Water → Fire', note: 'water puts out fire' },
  { pair: 'Fire → Metal', note: 'heat melts and tempers metal' },
  { pair: 'Metal → Wood', note: 'an axe fells a tree' },
];

export const GENERATION_NOTES: { pair: string; note: string }[] = [
  { pair: 'Wood → Fire', note: 'wood is the fuel of fire' },
  { pair: 'Fire → Earth', note: 'fire leaves ash, which is earth' },
  { pair: 'Earth → Metal', note: 'metal is mined out of the ground' },
  { pair: 'Metal → Water', note: 'a cold metal surface condenses dew' },
  { pair: 'Water → Wood', note: 'water is what grows a plant' },
];

/* ------------------------------------------------------------------ *
 * 十神
 * ------------------------------------------------------------------ */

export interface TenGodMeta {
  zh: ShiShen;
  en: string;
  pinyin: string;
  /** 与日主的关系类型 */
  relation: 'Peer' | 'Output' | 'Wealth' | 'Officer' | 'Resource';
  /** 阴阳：同极性 / 反极性 */
  polarity: 'same' | 'opposite';
  oneLine: string;
}

export const TEN_GODS: TenGodMeta[] = [
  { zh: '比肩', en: 'Companion', pinyin: 'Bǐ Jiān', relation: 'Peer', polarity: 'same', oneLine: 'Same element, same polarity — a peer standing level with you. Independence, self-reliance, competition among equals.' },
  { zh: '劫财', en: 'Rob Wealth', pinyin: 'Jié Cái', relation: 'Peer', polarity: 'opposite', oneLine: 'Same element, opposite polarity — the peer who takes a share. Boldness, social risk, money that moves.' },
  { zh: '食神', en: 'Eating God', pinyin: 'Shí Shén', relation: 'Output', polarity: 'same', oneLine: 'What you generate, expressed evenly. Craft, teaching, enjoyment, steady creative output.' },
  { zh: '伤官', en: 'Hurting Officer', pinyin: 'Shāng Guān', relation: 'Output', polarity: 'opposite', oneLine: 'What you generate, expressed against the grain. Talent, originality, impatience with authority.' },
  { zh: '偏财', en: 'Indirect Wealth', pinyin: 'Piān Cái', relation: 'Wealth', polarity: 'same', oneLine: 'What you control, at range. Opportunistic income, deal-making, resources that arrive in bursts.' },
  { zh: '正财', en: 'Direct Wealth', pinyin: 'Zhèng Cái', relation: 'Wealth', polarity: 'opposite', oneLine: 'What you control, steadily. Salaried income, accumulated assets, thrift and admin.' },
  { zh: '七杀', en: 'Seven Killings', pinyin: 'Qī Shā', relation: 'Officer', polarity: 'same', oneLine: 'What controls you, bluntly. Pressure, discipline under load, decisive action when it is handled well.' },
  { zh: '正官', en: 'Direct Officer', pinyin: 'Zhèng Guān', relation: 'Officer', polarity: 'opposite', oneLine: 'What controls you, by rule. Structure, responsibility, position, reputation held to a standard.' },
  { zh: '偏印', en: 'Indirect Seal', pinyin: 'Piān Yìn', relation: 'Resource', polarity: 'same', oneLine: 'What generates you, off-centre. Unconventional learning, intuition, methods that are not in the textbook.' },
  { zh: '正印', en: 'Direct Seal', pinyin: 'Zhèng Yìn', relation: 'Resource', polarity: 'opposite', oneLine: 'What generates you, squarely. Formal education, support from elders, protection and legitimacy.' },
];

export const RELATION_SUMMARY: { relation: TenGodMeta['relation']; kind: string; meaning: string }[] = [
  { relation: 'Peer', kind: 'Same element as the day master', meaning: 'Siblings, colleagues, competitors — your own kind.' },
  { relation: 'Output', kind: 'What the day master produces', meaning: 'Ideas, work, expression, children in classical readings.' },
  { relation: 'Wealth', kind: 'What the day master controls', meaning: 'Assets, income, resources, and the people you direct.' },
  { relation: 'Officer', kind: 'What controls the day master', meaning: 'Rules, duties, hierarchy, pressure, accountability.' },
  { relation: 'Resource', kind: 'What produces the day master', meaning: 'Learning, support, credentials, the people who back you.' },
];

/* ------------------------------------------------------------------ *
 * 十日主
 * ------------------------------------------------------------------ */

export interface DayMasterProfile {
  gan: Gan;
  pinyin: string;
  en: string;
  element: WuXing;
  polarity: 'Yang' | 'Yin';
  /** 意象 */
  image: string;
  /** 一句话性格（不可当断言用） */
  blurb: string;
}

export const DAY_MASTERS: DayMasterProfile[] = [
  { gan: '甲', pinyin: 'Jiǎ', en: 'Yang Wood', element: '木', polarity: 'Yang', image: 'the tall tree', blurb: 'Growth with a direction. Yang Wood is read as principle and long-term structure — it tends to grow through an obstacle rather than around it.' },
  { gan: '乙', pinyin: 'Yǐ', en: 'Yin Wood', element: '木', polarity: 'Yin', image: 'the vine', blurb: 'Growth by adaptation. Yin Wood is read as resilience and relationship — it survives by finding the route that is already there.' },
  { gan: '丙', pinyin: 'Bǐng', en: 'Yang Fire', element: '火', polarity: 'Yang', image: 'the sun', blurb: 'Light without a target. Yang Fire is the most outwardly visible of the ten — read as expression, warmth and reach.' },
  { gan: '丁', pinyin: 'Dīng', en: 'Yin Fire', element: '火', polarity: 'Yin', image: 'the lamp', blurb: 'Light with intent. Yin Fire concentrates on one thing at a time — read as focus, selective warmth and quiet intensity.' },
  { gan: '戊', pinyin: 'Wù', en: 'Yang Earth', element: '土', polarity: 'Yang', image: 'the mountain', blurb: 'Mass and stability. Yang Earth is what things get built on — read as reliability, endurance and holding ground.' },
  { gan: '己', pinyin: 'Jǐ', en: 'Yin Earth', element: '土', polarity: 'Yin', image: 'the field', blurb: 'The soil in the pot. Yin Earth is the most accommodating of the ten — read as cultivation, patience and giving things conditions to grow.' },
  { gan: '庚', pinyin: 'Gēng', en: 'Yang Metal', element: '金', polarity: 'Yang', image: 'the blade', blurb: 'Material that becomes useful by being worked. Yang Metal is read as directness, decisiveness and a low tolerance for ambiguity.' },
  { gan: '辛', pinyin: 'Xīn', en: 'Yin Metal', element: '金', polarity: 'Yin', image: 'the jewel', blurb: 'Precision and finish. Yin Metal is valued for quality rather than force — read as refinement, standards and discernment.' },
  { gan: '壬', pinyin: 'Rén', en: 'Yang Water', element: '水', polarity: 'Yang', image: 'the ocean', blurb: 'The largest thing in the chart by volume. Yang Water moves constantly and takes the shape of its container — read as range and adaptability.' },
  { gan: '癸', pinyin: 'Guǐ', en: 'Yin Water', element: '水', polarity: 'Yin', image: 'the rain', blurb: 'Arrives quietly and gets into everything. Yin Water nourishes without announcing itself — read as subtlety and persistence through softness.' },
];

/* ------------------------------------------------------------------ *
 * 干支表
 * ------------------------------------------------------------------ */

export const STEMS: { gan: Gan; pinyin: string; element: WuXing; polarity: 'Yang' | 'Yin'; note: string }[] = [
  { gan: '甲', pinyin: 'Jiǎ', element: '木', polarity: 'Yang', note: 'yang wood' },
  { gan: '乙', pinyin: 'Yǐ', element: '木', polarity: 'Yin', note: 'yin wood' },
  { gan: '丙', pinyin: 'Bǐng', element: '火', polarity: 'Yang', note: 'yang fire' },
  { gan: '丁', pinyin: 'Dīng', element: '火', polarity: 'Yin', note: 'yin fire' },
  { gan: '戊', pinyin: 'Wù', element: '土', polarity: 'Yang', note: 'yang earth' },
  { gan: '己', pinyin: 'Jǐ', element: '土', polarity: 'Yin', note: 'yin earth' },
  { gan: '庚', pinyin: 'Gēng', element: '金', polarity: 'Yang', note: 'yang metal' },
  { gan: '辛', pinyin: 'Xīn', element: '金', polarity: 'Yin', note: 'yin metal' },
  { gan: '壬', pinyin: 'Rén', element: '水', polarity: 'Yang', note: 'yang water' },
  { gan: '癸', pinyin: 'Guǐ', element: '水', polarity: 'Yin', note: 'yin water' },
];

export const BRANCHES: {
  zhi: Zhi; pinyin: string; element: WuXing; animal: string; hours: string; season: string; hidden: string;
}[] = [
  { zhi: '子', pinyin: 'Zǐ', element: '水', animal: 'Rat', hours: '23:00–01:00', season: 'midwinter', hidden: '癸' },
  { zhi: '丑', pinyin: 'Chǒu', element: '土', animal: 'Ox', hours: '01:00–03:00', season: 'late winter', hidden: '己 癸 辛' },
  { zhi: '寅', pinyin: 'Yín', element: '木', animal: 'Tiger', hours: '03:00–05:00', season: 'early spring', hidden: '甲 丙 戊' },
  { zhi: '卯', pinyin: 'Mǎo', element: '木', animal: 'Rabbit', hours: '05:00–07:00', season: 'mid-spring', hidden: '乙' },
  { zhi: '辰', pinyin: 'Chén', element: '土', animal: 'Dragon', hours: '07:00–09:00', season: 'late spring', hidden: '戊 乙 癸' },
  { zhi: '巳', pinyin: 'Sì', element: '火', animal: 'Snake', hours: '09:00–11:00', season: 'early summer', hidden: '丙 庚 戊' },
  { zhi: '午', pinyin: 'Wǔ', element: '火', animal: 'Horse', hours: '11:00–13:00', season: 'midsummer', hidden: '丁 己' },
  { zhi: '未', pinyin: 'Wèi', element: '土', animal: 'Goat', hours: '13:00–15:00', season: 'late summer', hidden: '己 丁 乙' },
  { zhi: '申', pinyin: 'Shēn', element: '金', animal: 'Monkey', hours: '15:00–17:00', season: 'early autumn', hidden: '庚 壬 戊' },
  { zhi: '酉', pinyin: 'Yǒu', element: '金', animal: 'Rooster', hours: '17:00–19:00', season: 'mid-autumn', hidden: '辛' },
  { zhi: '戌', pinyin: 'Xū', element: '土', animal: 'Dog', hours: '19:00–21:00', season: 'late autumn', hidden: '戊 辛 丁' },
  { zhi: '亥', pinyin: 'Hài', element: '水', animal: 'Pig', hours: '21:00–23:00', season: 'early winter', hidden: '壬 甲' },
];

/* ------------------------------------------------------------------ *
 * 每个工具页的公共骨架文案
 * ------------------------------------------------------------------ */

export interface ConceptToolContent {
  /** 路由 */
  href: string;
  /** 结果视图 key（用默认 MiniChart 时必填；自带工具组件的页面可省略） */
  view?: ResultKey;
  eyebrow: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  /** answer-first 首段：先给答案，再展开 */
  lead: string;
  /** "The short version" 卡片 */
  shortVersion: string;
  shortVersionNote?: string;
  /** 工具区标题与说明 */
  toolHeading: string;
  toolNote: string;
  /** 三步说明 */
  howItWorks: { title: string; body: string }[];
  /** 深度内容分节 */
  sections: {
    id: string;
    h2: string;
    paras: string[];
    list?: string[];
    /**
     * 正文之后的自定义节点（表格、图、数据块）。
     * 只给「段落表达不了」的内容留口子——排版骨架仍归 ConceptPage，
     * 否则每个新页都要复制一遍侧栏与面包屑。
     */
    extra?: ReactNode;
  }[];
  /** 可复现示例说明 */
  exampleNote: string;
  /** 示例里要强调的那一点 */
  exampleCallout: { title: string; body: string };
  faq: { q: string; a: string }[];
  related: { href: string; label: string; note: string }[];
}

/** 示例盘面的真实数字（由引擎实跑，见 /methodology） */
export const EXAMPLE = {
  date: '4 Feb 1990',
  time: '10:00',
  place: 'Taipei, Taiwan',
  timezone: 'Asia/Taipei',
  pillars: [
    { key: 'year', label: 'Year 年', short: 'Year', gz: '己巳', pinyin: 'Jǐ Sì', tenGod: 'Direct Seal 正印', naYin: '大林木',
      ganElement: '土', zhiElement: '火', animal: 'Snake', hidden: '丙庚戊', hiddenGods: '七杀 · 比肩 · 偏印' },
    { key: 'month', label: 'Month 月', short: 'Month', gz: '丁丑', pinyin: 'Dīng Chǒu', tenGod: 'Direct Officer 正官', naYin: '涧下水',
      ganElement: '火', zhiElement: '土', animal: 'Ox', hidden: '己癸辛', hiddenGods: '正印 · 伤官 · 劫财' },
    { key: 'day', label: 'Day 日', short: 'Day', gz: '庚子', pinyin: 'Gēng Zǐ', tenGod: 'Day Master · Yang Metal', naYin: '壁上土',
      ganElement: '金', zhiElement: '水', animal: 'Rat', hidden: '癸', hiddenGods: '伤官' },
    { key: 'hour', label: 'Hour 时', short: 'Hour', gz: '辛巳', pinyin: 'Xīn Sì', tenGod: 'Rob Wealth 劫财', naYin: '白蜡金',
      ganElement: '金', zhiElement: '火', animal: 'Snake', hidden: '丙庚戊', hiddenGods: '七杀 · 比肩 · 偏印' },
  ],
  /** 八个字的五行计数（引擎实跑） */
  counts: { 木: 0, 火: 3, 土: 2, 金: 2, 水: 1 } as Record<WuXing, number>,
  support: 4,
  drain: 4,
  /** 十神计数（含藏干） */
  tenGodTally: [
    { zh: '正印', count: 2 }, { zh: '七杀', count: 2 }, { zh: '比肩', count: 2 },
    { zh: '偏印', count: 2 }, { zh: '伤官', count: 2 }, { zh: '劫财', count: 2 },
    { zh: '正官', count: 1 },
  ] as { zh: ShiShen; count: number }[],
  /** 立春精确时刻，用于"14 分钟"的故事 */
  lichunAt: '10:14',
  /** 农历纪年为 庚午（马），年柱为 己巳（蛇）——春节 vs 立春 */
  zodiacLabel: 'Horse',
  yearBranchAnimal: 'Snake',
} as const;

/** 所有工具页共用的底部信任行 */
export const TOOL_TRUST = [
  'Computed in your browser — nothing is sent anywhere',
  `Engine v${ENGINE_VERSION} · deterministic, same input → same output`,
  'Free, no sign-up, no result limits',
];
