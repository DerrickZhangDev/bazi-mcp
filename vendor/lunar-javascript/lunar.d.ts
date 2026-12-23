/**
 * Minimal typed surface for the vendored lunar-javascript@1.7.7 (MIT).
 * Source: https://github.com/6tail/lunar-javascript — vendored for version pinning.
 * Only the members used by src/engine are declared; see lunar.js for the full API.
 */
declare namespace LunarJS {
  class Solar {
    private constructor();
    static fromYmd(year: number, month: number, day: number): Solar;
    static fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): Solar;
    static fromJulianDay(julianDay: number): Solar;
    static fromDate(date: Date): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    getSecond(): number;
    toYmd(): string;
    toYmdHms(): string;
    getJulianDay(): number;
    getLunar(): Lunar;
    getWeek(): number;
    subtract(solar: Solar): number;
    nextDay(days: number, onlyWorkday?: boolean): Solar;
  }

  class Lunar {
    private constructor();
    /** 年柱（立春精确时刻切换） */
    getYearInGanZhiExact(): string;
    /** 年柱（立春当日 00:00 切换，日期粒度——不用于排盘） */
    getYearInGanZhiByLiChun(): string;
    /** 年柱（正月初一切换——不用于排盘） */
    getYearInGanZhi(): string;
    /** 月柱（节的精确时刻切换） */
    getMonthInGanZhiExact(): string;
    /** 月柱（节当日 00:00 切换，日期粒度——不用于排盘） */
    getMonthInGanZhi(): string;
    /** 日柱（00:00 换日） */
    getDayInGanZhi(): string;
    /** 日柱（23:00-23:59 算次日——少数派约定，不用于排盘） */
    getDayInGanZhiExact(): string;
    /** 时柱（23:00-23:59 按次日日干起时，主流黄历约定） */
    getTimeInGanZhi(): string;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
    getYearShengXiao(): string;
    getDayShengXiao(): string;
    /** 当日节气名（中文），非节气日返回 '' */
    getJieQi(): string;
    /** 下一个「节」（不含中气）。仅用于 selftest 交叉验证 */
    getNextJie(): Lunar;
    /** 上一个「节」（不含中气）。仅用于 selftest 交叉验证 */
    getPrevJie(): Lunar;
    getJieQiTable(): Record<string, Solar>;
    getMonthInChinese(): string;
    getDayInChinese(): string;
    /** 八字（含大运）。仅用于 selftest 交叉验证 Oracle，排盘不使用 */
    getEightChar(): EightChar;
  }

  /** 八字。仅用于 selftest 交叉验证 Oracle */
  class EightChar {
    private constructor();
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    getYearGan(): string;
    getMonthGan(): string;
    getDayGan(): string;
    getTimeGan(): string;
    /** gender: 1 = 男, 0 = 女（已探测验证） */
    getYun(gender: number): Yun;
  }

  /** 大运组。仅用于 selftest 交叉验证 Oracle */
  class Yun {
    private constructor();
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    isForward(): boolean;
    getStartSolar(): Solar;
    /** 10 项：index 0 为起运前窗口（干支为空串），index 1 起为正式大运 */
    getDaYun(): DaYun[];
  }

  class DaYun {
    private constructor();
    getGanZhi(): string;
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getEndAge(): number;
    getIndex(): number;
  }

  /** 静态表（运行时键为中文，如 SHI_SHEN['甲甲'] = '比肩'） */
  class LunarUtil {
    private constructor();
    static SHI_SHEN: Record<string, string>;
    static ZHI_HIDE_GAN: Record<string, string[]>;
    static NAYIN: Record<string, string>;
    static WU_XING_GAN: Record<string, string>;
    static WU_XING_ZHI: Record<string, string>;
    static SHENGXIAO: string[];
    static GAN: string[];
    static ZHI: string[];
  }
}

export = LunarJS;
