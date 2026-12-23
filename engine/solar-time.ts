/**
 * True solar time (真太阳时) resolution.
 *
 * Pipeline: entered wall time (IANA tz) → UTC instant (DST/historical-offset aware
 * via Intl) → true solar time = UTC + longitude correction + equation of time.
 *
 * The timezone offset is derived from Intl.DateTimeFormat, which encodes each
 * IANA zone's full historical rules (e.g. China DST 1986-1991, US historical
 * DST), so births during DST periods resolve correctly.
 */

/** 时区偏移（分钟，含当时夏令时），给定瞬间 */
export function tzOffsetMinutes(timeZone: string, at: Date): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = dtf.formatToParts(at);
  const get = (type: string): number => {
    const p = parts.find((x) => x.type === type);
    if (!p) throw new Error(`Intl parts missing ${type} for ${timeZone}`);
    return Number(p.value);
  };
  const asUtc = Date.UTC(
    get('year'), get('month') - 1, get('day'),
    get('hour') === 24 ? 0 : get('hour'), get('minute'), get('second'),
  );
  // 减去整分钟以内的秒级抖动，偏移按整分钟返回
  return Math.round((asUtc - at.getTime()) / 60000);
}

/**
 * 均时差（Equation of Time，分钟）。
 * 太阳真时与平时的差：EoT > 0 表示太阳超前（日晷快）。
 * 采用天文年历级数（B = 2π(N-1)/365，N 为年积日），全年误差 < ~15 秒。
 * 校验：2/11 前后 ≈ -14.2min，11/3 前后 ≈ +16.4min。
 */
export function equationOfTimeMinutes(at: Date): number {
  const start = Date.UTC(at.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((at.getTime() - start) / 86400000) + 1;
  const B = (2 * Math.PI * (dayOfYear - 1)) / 365;
  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(B) -
      0.032077 * Math.sin(B) -
      0.014615 * Math.cos(2 * B) -
      0.040849 * Math.sin(2 * B))
  );
}

/**
 * 把当地墙上时间解析为 UTC 瞬间。
 * 经典两遍法：utc = wallAsUtc - offset(utc)，迭代两次以跨越夏令时边界。
 * （不使用差值迭代：夏令时间隙/重叠时刻会振荡。）
 */
export function wallToUtc(
  wall: { year: number; month: number; day: number; hour: number; minute: number },
  timeZone: string,
): Date {
  const target = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  let utc = target;
  for (let i = 0; i < 2; i++) {
    utc = target - tzOffsetMinutes(timeZone, new Date(utc)) * 60000;
  }
  return new Date(utc);
}

/** 把 UTC 瞬间表示为某时区的墙上时间组件 */
export function utcToWall(at: Date, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = dtf.formatToParts(at);
  const get = (type: string): number => {
    const p = parts.find((x) => x.type === type);
    if (!p) throw new Error(`Intl parts missing ${type} for ${timeZone}`);
    return Number(p.value);
  };
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') === 24 ? 0 : get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

export interface TrueSolarResult {
  utc: Date;
  /** 真太阳时的墙上时间组件 */
  wall: { year: number; month: number; day: number; hour: number; minute: number; second: number };
  /** 该时刻在用的时区偏移（分钟，含夏令时） */
  tzOffsetMinutes: number;
  /** 该时区的标准偏移（分钟，不含夏令时） */
  standardOffsetMinutes: number;
  /** 夏令时（或标准偏移变更）调整：标准偏移 − 该时刻偏移。夏令时中为负，须从时钟读数中扣除 */
  daylightSavingMinutes: number;
  equationOfTimeMinutes: number;
  /** (经度 - 时区标准经线) * 4 分钟 */
  longitudeCorrectionMinutes: number;
  /** 总校正 = 均时差 + 经度校正 + 夏令时调整（分钟）；时钟读数 + 总校正 = 真太阳时 */
  correctionMinutes: number;
}

/** 由毫秒时间戳得到「某偏移下的墙上时间」组件：不作时区查表，偏移由调用方给定 */
function msToWall(ms: number): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

/**
 * 计算真太阳时。
 * @param wall 输入的当地墙上时间
 * @param timeZone IANA 时区
 * @param longitude 出生地经度（东经为正）；null 时仅应用均时差
 */
export function resolveTrueSolarTime(
  wall: { year: number; month: number; day: number; hour: number; minute: number },
  timeZone: string,
  longitude: number | null,
): TrueSolarResult {
  const utc = wallToUtc(wall, timeZone);
  const offset = tzOffsetMinutes(timeZone, utc);
  // 标准偏移（不含夏令时）。经度项必须以它为准 —— 时区的标准经线是地理常量，
  // 不随夏令时移动；用当前在用的偏移会让经度项在夏令时里凭空多算一小时。
  const stdOffset = standardOffsetMinutes(timeZone, utc);
  // 时钟比标准时间快出来的部分（夏令时中 = −60）。它必须从时钟读数里扣掉，
  // 否则夏令时那一小时会原样落进喂给四柱的时间。
  const dst = stdOffset - offset;
  const eot = equationOfTimeMinutes(utc);
  const stdMeridian = (stdOffset / 60) * 15;
  // 双等号是有意的：null 与 undefined 都表示「没有经度」。
  // 调用方若漏传该字段（JS 调用方绕过类型检查，或手写调试脚本），下面那行会算出 NaN，
  // 一路传到 Intl.DateTimeFormat.formatToParts 才抛 "Invalid time value" ——
  // 那个栈完全指不到是哪个字段出的问题。这里直接降级为不做经度校正。
  const lonCorr = longitude == null ? 0 : (longitude - stdMeridian) * 4;
  const correction = eot + lonCorr + dst;
  // 真太阳时的墙上时间 = 输入的时钟读数 + 总校正。
  // 物理上它恒等于 UTC + 经度×4min + 均时差，与时区规则无关（stdOffset 与 offset 相消）。
  // 这里刻意在「时钟空间」里做加法定出墙上时间，而不是把校正量加到 UTC 上再让 Intl 反查一次偏移 ——
  // 校正量可以跨过夏令时切换点，反查会拿到切换后的偏移，那一小时就又漏回来了。
  const wallMs = utc.getTime() + offset * 60000 + Math.round(correction * 60000);
  return {
    utc,
    wall: msToWall(wallMs),
    tzOffsetMinutes: offset,
    standardOffsetMinutes: stdOffset,
    daylightSavingMinutes: dst,
    equationOfTimeMinutes: eot,
    longitudeCorrectionMinutes: lonCorr,
    correctionMinutes: correction,
  };
}

/**
 * 时区的标准偏移（分钟，不含夏令时）：取当年 1 月与 7 月偏移中**数值较小**者。
 *
 * 夏令时只会把偏移的数值推大（东经 +480→+540，西经 −300→−240 也一样），
 * 所以标准偏移是两值中的最小值。曾经这里比较绝对值，对东经时区恰好正确，
 * 对西经时区则取到夏令时偏移 —— 纽约冬季被判成 −240 而非 −300，标准经线因此偏东 15°，
 * 经度项固定差 −60 分（见 selftest G 组「西经时区」用例）。
 */
export function standardOffsetMinutes(timeZone: string, near: Date): number {
  const y = near.getUTCFullYear();
  const jan = tzOffsetMinutes(timeZone, new Date(Date.UTC(y, 0, 15, 12)));
  const jul = tzOffsetMinutes(timeZone, new Date(Date.UTC(y, 6, 15, 12)));
  return Math.min(jan, jul);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatWall(w: { year: number; month: number; day: number; hour: number; minute: number }): string {
  return `${w.year}-${pad2(w.month)}-${pad2(w.day)} ${pad2(w.hour)}:${pad2(w.minute)}`;
}
