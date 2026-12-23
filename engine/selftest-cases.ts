/**
 * 自测规模的**单一来源**。
 *
 * 为什么需要这个文件：
 *   /methodology 页会向公众印出「Self-test status: N / N cases green」，而 N 曾经是
 *   硬编码在页面里的字面量。结果是它从 85 一路漂到 141 都没人发现——页面在说假话，
 *   而我们是拿"可复现、可审计"当卖点的。smoke 还把 '85 / 85' 当成断言，等于两道闸门
 *   一起锁住了一个过时数字。
 *
 * 现在怎么保证不再漂移（三方同源 + 双向校验）：
 *   1. `engine:selftest` 实跑结束后**硬断言** pass === SELFTEST_CASES，不等就直接失败，
 *      并提示来这里改数。所以数字只能通过"跑一次自测"来更新。
 *   2. /methodology 页渲染的就是这里的常量——页面与引擎不可能再各说各话。
 *   3. smoke 从本文件正则提取数字，断言页面里印的确实是它。
 *
 * 改引擎后如果项数变了：跑 `npm run engine:selftest`，它会告诉你新数是多少。
 */

/** 当前自测项数（由 `npm run engine:selftest` 实跑校验） */
export const SELFTEST_CASES = 169;

/**
 * 自测分组（A–O）。
 * /methodology 页按这个数组渲染分组徽章，并断言页面的描述条目数与它等长——
 * 所以"加了新组却忘了写说明"会在构建期暴露，而不是悄悄少印一组。
 */
export const SELFTEST_GROUPS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O',
] as const;
