/**
 * BaZi chart data model — the product's core contract.
 * Every chart produced by the engine carries its engine version and the
 * conventions used, so reports and cached results stay reproducible.
 */
import type { Gan, GanZhi, ShiShen, WuXing, YinYang, Zhi } from './constants.ts';

export interface Pillar {
  /** 天干 */
  gan: Gan;
  /** 地支 */
  zhi: Zhi;
  /** 干支合写，如 '甲子' */
  ganZhi: GanZhi;
  /** 天干五行 */
  ganWuXing: WuXing;
  /** 地支五行 */
  zhiWuXing: WuXing;
  /** 天干十神（相对日主） */
  ganShiShen: ShiShen;
  /** 地支藏干 */
  hiddenGan: Gan[];
  /** 藏干十神（相对日主，与 hiddenGan 对齐） */
  hiddenGanShiShen: ShiShen[];
  /** 纳音，如 '海中金' */
  naYin: string;
}

export interface FourPillars {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  /** 时辰未知时为 null */
  hour: Pillar | null;
}

export interface ChartConventions {
  /** 年柱边界：立春精确时刻 */
  yearBoundary: 'lichun-exact-moment';
  /** 月柱边界：节的精确时刻 */
  monthBoundary: 'jie-exact-moment';
  /** 日柱边界：00:00（子正换日） */
  dayBoundary: 'midnight';
  /** 晚子时（23:00-23:59）时干按次日日干起 */
  lateZiHourStem: 'next-day-stem';
  /** 晚子时日柱仍算当天 */
  lateZiDayPillar: 'current-day';
  /** 默认时间基准：真太阳时 */
  defaultTimeBasis: 'true-solar-time';
  /** 大运起排基准：出生（真太阳时校正后）到下一/上一节的天数 ÷ 3 */
  qiYunBasis: 'birth-to-jie-days-over-3';
  /** 大运方向基准：阳年男/阴年女顺排，性别未填按男 */
  luckPillarDirection: 'yang-male-forward';
}

export interface EngineMeta {
  name: 'bazipattern';
  /** 本引擎语义版本 */
  version: string;
  /** 底层历法库及版本 */
  library: string;
  conventions: ChartConventions;
}

export interface BirthInput {
  /** 出生日期（用户输入的当地日期）'YYYY-MM-DD' */
  birthDate: string;
  /** 出生时间 'HH:mm'；未知时为 null */
  birthTime: string | null;
  /** 出生地 IANA 时区，如 'Asia/Shanghai' */
  timezone: string;
  /** 出生地经度（东经为正），用于真太阳时校正；null 表示不校正 */
  longitude: number | null;
  /** 出生地纬度（预留，当前不参与计算） */
  latitude: number | null;
  /** 性别（大运排布需要；免费盘可为 null） */
  gender: 'male' | 'female' | null;
  /** 是否使用真太阳时（默认 true；false 时直接使用输入的当地墙上时间） */
  useTrueSolarTime?: boolean;
}

export interface TimeResolution {
  /** 用户输入的当地时间 'YYYY-MM-DD HH:mm' */
  enteredWall: string;
  /** 换算后的 UTC 时刻（ISO 8601） */
  utcInstant: string;
  /** 真太阳时校正后的当地时间 'YYYY-MM-DD HH:mm'（排盘实际使用） */
  trueSolarWall: string;
  /** 真太阳时相对输入时间的总校正（分钟，可正可负） */
  correctionMinutes: number;
  /** 均时差（分钟） */
  equationOfTimeMinutes: number;
  /** 经度校正（分钟） */
  longitudeCorrectionMinutes: number;
  /** 该时刻的时区偏移（分钟，含历史夏令时） */
  tzOffsetMinutes: number;
  /** 该时区的标准偏移（分钟，不含夏令时） */
  standardOffsetMinutes: number;
  /** 夏令时调整（分钟）：标准偏移 − 该时刻偏移。夏令时中为负，已从时钟读数中扣除 */
  daylightSavingMinutes: number;
}

export interface SolarTermInfo {
  /** 生日之后最近的已过节气名 */
  passedJie: string | null;
  /** 该节气精确时刻（当地时间 'YYYY-MM-DD HH:mm:ss'） */
  passedJieAt: string | null;
  /** 生日之后即将到来的下一个节气名 */
  nextJie: string | null;
  nextJieAt: string | null;
}

export interface WuXingDistribution {
  /** 四柱天干五行计数（4 个） */
  ganCount: Record<WuXing, number>;
  /** 四柱地支五行计数（4 个） */
  zhiCount: Record<WuXing, number>;
  /** 天干+地支合计（8 个） */
  total: Record<WuXing, number>;
  /** 日主强弱参考：同我+生我 的合计 */
  support: number;
  /** 日主所受克泄耗合计 */
  drain: number;
}

/** 一步大运（约 10 年） */
export interface LuckPillar {
  /** 大运干支 */
  ganZhi: GanZhi;
  /** 起始公历年（出生年 + 起运岁数 + i×10） */
  startYear: number;
  /** 结束公历年（startYear + 9） */
  endYear: number;
  /** 起始年龄（起运岁数向下取整 +1 + i×10） */
  startAge: number;
  /** 结束年龄（startAge + 9） */
  endAge: number;
}

/** 起运信息 */
export interface QiYun {
  /** 起运岁数（古典折算：3 天 = 1 岁） */
  years: number;
  /** 起运月数（余天 × 4） */
  months: number;
  /** 起运天数（余月 × 30） */
  days: number;
  /** 顺排（月柱顺推）或逆排（月柱逆推） */
  direction: 'forward' | 'backward';
  /** 起运时刻（出生 + 起运岁数的公历日期，YYYY-MM-DD） */
  startDate: string;
  /** 所数的边界节气名（顺=下一节，逆=上一节） */
  boundaryJie: string;
}

export interface Chart {
  engine: EngineMeta;
  input: BirthInput;
  timeKnown: boolean;
  time: TimeResolution | null;
  pillars: FourPillars;
  /** 日主（日干） */
  dayMaster: { gan: Gan; wuXing: WuXing; yinYang: YinYang };
  /** 年支生肖 */
  zodiac: string;
  /** 五行分布 */
  wuXing: WuXingDistribution;
  /** 农历信息（展示用） */
  lunar: { year: string; month: string; day: string; time: string | null } | null;
  solarTerm: SolarTermInfo | null;
  /** 大运（8 步运柱）；节气表异常时为 null */
  luckPillars: LuckPillar[] | null;
  /** 起运信息；同上 */
  qiYun: QiYun | null;
}
