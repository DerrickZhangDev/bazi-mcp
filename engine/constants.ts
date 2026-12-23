/**
 * Deterministic BaZi reference tables.
 * All tables here are fixed classical mappings — no computation, no library calls.
 * They were cross-validated against lunar-javascript's own tables in the engine
 * self-test (scripts: engine-selftest).
 */

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export type Gan = (typeof GAN)[number];
export type Zhi = (typeof ZHI)[number];
export type GanZhi = string; // two-char 干支, e.g. '甲子'

export type WuXing = '木' | '火' | '土' | '金' | '水';
export type YinYang = '阳' | '阴';

/** 天干五行：甲乙木 丙丁火 戊己土 庚辛金 壬癸水 */
export const GAN_WU_XING: Record<Gan, WuXing> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
};

/** 天干阴阳：甲丙戊庚壬为阳，乙丁己辛癸为阴 */
export const GAN_YIN_YANG: Record<Gan, YinYang> = {
  甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳',
  己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴',
};

/** 地支五行：亥子水 寅卯木 巳午火 申酉金 丑辰未戌土 */
export const ZHI_WU_XING: Record<Zhi, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

/** 地支生肖 */
export const ZHI_SHENG_XIAO: Record<Zhi, string> = {
  子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇',
  午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
};

/** 藏干（本气在前）：子癸 丑己癸辛 寅甲丙戊 卯乙 辰戊乙癸 巳丙庚戊 午丁己 未己丁乙 申庚壬戊 酉辛 戌戊辛丁 亥壬甲 */
export const ZHI_HIDDEN_GAN: Record<Zhi, Gan[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '庚', '戊'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
};

/**
 * 十神（相对日主）。判断规则：
 * - 同我者（同五行）：阴阳同=比肩，异=劫财
 * - 我生者（我生之五行）：阴阳同=食神，异=伤官
 * - 我克者：阴阳同=偏财，异=正财
 * - 克我者：阴阳同=七杀，异=正官
 * - 生我者：阴阳同=偏印，异=正印
 */
export const SHI_SHEN = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'] as const;
export type ShiShen = (typeof SHI_SHEN)[number];

const WU_XING_SHENG: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
const WU_XING_KE: Record<WuXing, WuXing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }; // 我克

export function shiShen(dayGan: Gan, otherGan: Gan): ShiShen {
  const dayWx = GAN_WU_XING[dayGan];
  const otherWx = GAN_WU_XING[otherGan];
  const sameYinYang = GAN_YIN_YANG[dayGan] === GAN_YIN_YANG[otherGan];
  if (otherWx === dayWx) return sameYinYang ? '比肩' : '劫财';
  if (WU_XING_SHENG[dayWx] === otherWx) return sameYinYang ? '食神' : '伤官';
  if (WU_XING_KE[dayWx] === otherWx) return sameYinYang ? '偏财' : '正财';
  // 克我
  const keWo = (Object.keys(WU_XING_KE) as WuXing[]).find((k) => WU_XING_KE[k] === dayWx);
  if (keWo === otherWx) return sameYinYang ? '七杀' : '正官';
  // 生我
  const shengWo = (Object.keys(WU_XING_SHENG) as WuXing[]).find((k) => WU_XING_SHENG[k] === dayWx);
  if (shengWo === otherWx) return sameYinYang ? '偏印' : '正印';
  throw new Error(`unreachable: ${dayGan} vs ${otherGan}`);
}

/** 六十甲子（用于日柱序列校验） */
export const JIA_ZI_60: GanZhi[] = (() => {
  const out: GanZhi[] = [];
  for (let i = 0; i < 60; i++) out.push(GAN[i % 10] + ZHI[i % 12]);
  return out;
})();

/**
 * 纳音五行（30 组，对应六十甲子每两柱）。
 * 甲子乙丑海中金，丙寅丁卯炉中火，戊辰己巳大林木，庚午辛未路旁土，壬申癸酉剑锋金，
 * 甲戌乙亥山头火，丙子丁丑涧下水，戊寅己卯城头土，庚辰辛巳白蜡金，壬午癸未杨柳木，
 * 甲申乙酉泉中水，丙戌丁亥屋上土，戊子己丑霹雳火，庚寅辛卯松柏木，壬辰癸巳长流水，
 * 甲午乙未砂中金，丙申丁酉山下火，戊戌己亥平地木，庚子辛丑壁上土，壬寅癸卯金箔金，
 * 甲辰乙巳覆灯火，丙午丁未天河水，戊申己酉大驿土，庚戌辛亥钗钏金，壬子癸丑桑柘木，
 * 甲寅乙卯大溪水，丙辰丁巳沙中土，戊午己未天上火，庚申辛酉石榴木，壬戌癸亥大海水
 */
export const NA_YIN: Record<GanZhi, string> = {
  甲子: '海中金', 乙丑: '海中金', 丙寅: '炉中火', 丁卯: '炉中火',
  戊辰: '大林木', 己巳: '大林木', 庚午: '路旁土', 辛未: '路旁土',
  壬申: '剑锋金', 癸酉: '剑锋金', 甲戌: '山头火', 乙亥: '山头火',
  丙子: '涧下水', 丁丑: '涧下水', 戊寅: '城头土', 己卯: '城头土',
  庚辰: '白蜡金', 辛巳: '白蜡金', 壬午: '杨柳木', 癸未: '杨柳木',
  甲申: '泉中水', 乙酉: '泉中水', 丙戌: '屋上土', 丁亥: '屋上土',
  戊子: '霹雳火', 己丑: '霹雳火', 庚寅: '松柏木', 辛卯: '松柏木',
  壬辰: '长流水', 癸巳: '长流水', 甲午: '砂中金', 乙未: '砂中金',
  丙申: '山下火', 丁酉: '山下火', 戊戌: '平地木', 己亥: '平地木',
  庚子: '壁上土', 辛丑: '壁上土', 壬寅: '金箔金', 癸卯: '金箔金',
  甲辰: '覆灯火', 乙巳: '覆灯火', 丙午: '天河水', 丁未: '天河水',
  戊申: '大驿土', 己酉: '大驿土', 庚戌: '钗钏金', 辛亥: '钗钏金',
  壬子: '桑柘木', 癸丑: '桑柘木', 甲寅: '大溪水', 乙卯: '大溪水',
  丙辰: '沙中土', 丁巳: '沙中土', 戊午: '天上火', 己未: '天上火',
  庚申: '石榴木', 辛酉: '石榴木', 壬戌: '大海水', 癸亥: '大海水',
};

/** 二十四节气名（按公历年度顺序，立春为首） */
export const JIE_QI_NAMES = [
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
] as const;

/** 月支随节的映射：节 → 月支（用于校验） */
export const JIE_TO_MONTH_ZHI: Record<string, Zhi> = {
  立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未',
  立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑',
};

/** 五虎遁：年干 → 正月（寅月）天干。甲己丙作首，乙庚戊为头，丙辛寻庚起，丁壬壬位流，戊癸甲为真 */
export const HU_START_STEM: Record<Gan, Gan> = {
  甲: '丙', 己: '丙', 乙: '戊', 庚: '戊', 丙: '庚', 辛: '庚', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲',
};

/** 五鼠遁：日干 → 子时天干。甲己还加甲，乙庚丙作初，丙辛从戊起，丁壬庚子居，戊癸何方发，壬子是真途 */
export const SHU_START_STEM: Record<Gan, Gan> = {
  甲: '甲', 己: '甲', 乙: '丙', 庚: '丙', 丙: '戊', 辛: '戊', 丁: '庚', 壬: '庚', 戊: '壬', 癸: '壬',
};

/** 时辰分支表：23-01 子，01-03 丑 …（晚子时 23:00-23:59 归子时，时干按次日） */
export function zhiOfHour(hour: number): Zhi {
  // 23,0 -> 子(0); 1,2 -> 丑(1); ... 21,22 -> 亥(11)
  const idx = Math.floor(((hour + 1) % 24) / 2);
  return ZHI[idx];
}

/** 时辰中文名，如 '午时' */
export function shiChenName(hour: number): string {
  return zhiOfHour(hour) + '时';
}
