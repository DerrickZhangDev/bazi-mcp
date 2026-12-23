/**
 * ★ 引擎身份的单一来源 ★
 *
 * 为什么单独一个文件：
 *   版本号与历法库标识曾经硬编码在 9 个文件、11 处（config / 组件 / 页面文案），
 *   而真正的定义只有 chart.ts 一处。漂移的后果不是崩溃，是**对外印错数字**——
 *   这个站已经先例过一次：/methodology 的自测项数从 85 漂到 141 没人发现，
 *   首页 teaser 更是在印 “60/60 self-test cases green”（实际 168）。
 *   拿“可复现、可审计”当卖点的站，页面上的数字必须只有一个出处。
 *
 * 三重保证（不靠自觉）：
 *   1. 本模块是 ENGINE_VERSION / ENGINE_LIBRARY 的**唯一字面量出处**；
 *   2. `npm run single-source:check` 扫描 src/，任何其他文件出现版本字面量、
 *      `lunar-javascript <版本>`、或硬写的自测项数（`N/N cases`）一律判红；
 *   3. 自测项数的单一来源是 `selftest-cases.ts`，本文件**不重复**它，
 *      否则等于制造第二个真值。
 *
 * 本模块是**零依赖叶子模块**：site.ts / 组件 / 页面都可以直接 import，
 * 不会顺带把 chart.ts（及其 lunar-javascript）拖进客户端 bundle。
 */

/** 引擎版本。改这里 = 改全站，改完必须重跑完整验收（见 docs/engine-lock.md） */
export const ENGINE_VERSION = '1.1.0';

/** 历法库标识（机器可读）。写进每张图表的 engine.library 字段 */
export const ENGINE_LIBRARY = 'lunar-javascript@1.7.7';

/**
 * 历法库的人读名字，供页面文案使用。
 * 由 ENGINE_LIBRARY 派生（`@` → 空格），所以不存在第二个字面量可漂移。
 */
export const ENGINE_LIBRARY_LABEL = ENGINE_LIBRARY.replace('@', ' ');
