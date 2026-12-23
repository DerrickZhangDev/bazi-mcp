/**
 * Nine deterministic BaZi tools.
 *
 * Every tool is local computation only: no API keys, no HTTP, no model calls.
 * The data files and engine are synced verbatim from bazipattern.com via
 * `npm run sync`, with sha256 provenance in data/sync-manifest.json.
 */
import { readFileSync } from 'node:fs';
import { computeChart } from '../engine/index.ts';
import { analyzeInteractions } from '../engine/interactions.ts';
import { fromChart, synastry } from '../engine/synastry.ts';
import { resolveTrueSolarTime as resolveTrueSolarTimeLib } from '../lib/true-solar-time.js';
import {
  BIRTH_PROPERTIES,
  BIRTH_REQUIRED,
  ToolInputError,
  asRecord,
  envelope,
  formatWall,
  optionalInt,
  optionalString,
  parseBirthArgs,
  requireString,
  textResult,
} from './common.ts';
import { RULE_CATALOGUE, RULES } from './rules.ts';

type DstData = {
  sampleSize: number;
  zones: Record<string, {
    seasons: {
      startLocal: string;
      startWallBefore: string;
      startUtc: string;
      endLocal: string;
      endWallBefore: string;
      endUtc: string;
      minutes: number;
    }[];
  }>;
  impact: {
    id: string;
    total: number;
    hourChanged: number;
    dayChanged: number;
    monthChanged: number;
    yearChanged: number;
    minutes: number;
  }[];
  examples: Record<string, unknown>[];
};

type LichunData = {
  dataset: string;
  description: string;
  source: string;
  license: string;
  engine: Record<string, string>;
  convention: Record<string, string>;
  summary: Record<string, unknown>;
  years: Record<string, unknown>[];
};

const dstData = JSON.parse(readFileSync(new URL('../data/dst-impact.json', import.meta.url), 'utf8')) as DstData;
const lichunData = JSON.parse(
  readFileSync(new URL('../data/lichun-vs-lunar-new-year-1901-2099.json', import.meta.url), 'utf8'),
) as LichunData;

export interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const BIRTH_SCHEMA = {
  type: 'object',
  properties: BIRTH_PROPERTIES,
  required: BIRTH_REQUIRED,
  additionalProperties: false,
};

const COUNTRY_ZONE: Record<string, { zone: string; sourceUrl: string }> = {
  china: { zone: 'Asia/Shanghai', sourceUrl: '/true-solar-time/china' },
  japan: { zone: 'Asia/Tokyo', sourceUrl: '/true-solar-time/japan' },
  korea: { zone: 'Asia/Seoul', sourceUrl: '/true-solar-time/korea' },
};

const ZONE_SOURCE: Record<string, string> = {
  'Asia/Shanghai': '/true-solar-time/china',
  'Asia/Tokyo': '/true-solar-time/japan',
  'Asia/Seoul': '/true-solar-time/korea',
};

const ZONE_IMPACT_IDS: Record<string, string[]> = {
  'Asia/Tokyo': ['japan-dst'],
  'Asia/Seoul': ['korea-dst', 'korea-830'],
  'Asia/Shanghai': ['china-dst-1986'],
};

const PILLAR_KEYS = ['year', 'month', 'day', 'hour'] as const;
function pillarsOf(chart: ReturnType<typeof computeChart>) {
  return {
    year: chart.pillars.year.ganZhi,
    month: chart.pillars.month.ganZhi,
    day: chart.pillars.day.ganZhi,
    hour: chart.pillars.hour?.ganZhi ?? null,
  };
}

export const TOOLS: ToolDefinition[] = [
  {
    name: 'cast_bazi_chart',
    title: 'Cast a BaZi (Four Pillars) chart',
    description:
      'Compute the four pillars, day master, ten gods, hidden stems, five-element distribution, solar terms and luck pillars from a birth time and place. Returns the full calculation receipt (equation of time, longitude correction, historical DST, solar term instants, engine version and conventions).',
    inputSchema: BIRTH_SCHEMA,
  },
  {
    name: 'resolve_true_solar_time',
    title: 'Resolve true solar time',
    description:
      'Decompose the correction from a civil clock time to true solar time: equation of time, longitude term against the zone standard meridian, and historical daylight saving adjustment. Powered by the zero-dependency bazi-solar-time library.',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Local civil date YYYY-MM-DD.' },
        time: { type: 'string', pattern: '^\\d{2}:\\d{2}$', description: 'Local civil clock time HH:mm.' },
        timezone: { type: 'string', description: 'IANA timezone of the birthplace.' },
        longitude: { type: ['number', 'null'], description: 'Longitude east of Greenwich in degrees; null skips the longitude term.' },
      },
      required: ['date', 'time', 'timezone'],
      additionalProperties: false,
    },
  },
  {
    name: 'compare_conventions',
    title: 'Compare calculation conventions',
    description:
      'Run the same birth input under three engine-supported variants (true solar time with longitude, equation of time only, and uncorrected clock time) and report exactly which pillars change. This is the tool for "why do two BaZi calculators disagree?".',
    inputSchema: BIRTH_SCHEMA,
  },
  {
    name: 'check_dst_impact',
    title: 'Check historical daylight saving impact',
    description:
      'Look up historical DST / standard-offset windows and minute-by-minute pillar impact rates for Japan, Korea (including UTC+8:30 1954–1961) and China (1986–1991 and earlier windows).',
    inputSchema: {
      type: 'object',
      properties: {
        country: { type: 'string', enum: ['china', 'japan', 'korea'], description: 'Country shorthand for zone.' },
        zone: { type: 'string', description: 'IANA zone, e.g. Asia/Tokyo. Overrides country.' },
        year: { type: 'integer', description: 'Optional calendar year to filter DST windows and examples.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'check_li_chun_boundary',
    title: 'Check 立春 vs Lunar New Year boundary',
    description:
      'For any year 1901–2099, return the exact instant of 立春, the civil date of Lunar New Year, the gap between them, and the year pillar each convention assigns inside that window.',
    inputSchema: {
      type: 'object',
      properties: {
        year: { type: 'integer', minimum: 1901, maximum: 2099, description: 'Gregorian year, 1901–2099.' },
      },
      required: ['year'],
      additionalProperties: false,
    },
  },
  {
    name: 'analyze_interactions',
    title: 'Analyze stem and branch interactions',
    description:
      'Cast the chart and enumerate every classical stem/branch combination, clash, harm, punishment, trine and direction hit. Overlapping relations are all reported; no composite score is assigned.',
    inputSchema: BIRTH_SCHEMA,
  },
  {
    name: 'compute_luck_pillars',
    title: 'Compute luck pillars and Qi Yun',
    description:
      'Return the Qi Yun start age/date, direction, boundary solar term, and the subsequent ten-year luck pillars for a birth input.',
    inputSchema: BIRTH_SCHEMA,
  },
  {
    name: 'synastry_compare',
    title: 'Compare two charts (synastry)',
    description:
      'Compute both charts from birth inputs and return cross-chart stem/branch hits, day-master relations, five-element exchanges and zodiac relations. No compatibility score.',
    inputSchema: {
      type: 'object',
      properties: {
        personA: { ...BIRTH_SCHEMA, description: 'First person’s birth input.' },
        personB: { ...BIRTH_SCHEMA, description: 'Second person’s birth input.' },
      },
      required: ['personA', 'personB'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_calculation_rule',
    title: 'Get a calculation rule or the rule catalogue',
    description:
      'Return the exact definition, engine value and source URL for one rule id, or the full catalogue when ruleId is omitted. Use this to cite a convention rather than paraphrase it.',
    inputSchema: {
      type: 'object',
      properties: {
        ruleId: { type: 'string', description: 'Rule id such as bp.year.lichun-exact-moment. Omit to list all rules.' },
      },
      additionalProperties: false,
    },
  },
];

function runCast(raw: unknown) {
  const input = parseBirthArgs(raw);
  const chart = computeChart(input);
  return envelope({ chart }, { sourceUrl: '/methodology' });
}

function runResolve(raw: unknown) {
  const obj = asRecord(raw);
  const date = requireString(obj, 'date');
  const time = requireString(obj, 'time');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ToolInputError('"date" must be YYYY-MM-DD.');
  if (!/^\d{2}:\d{2}$/.test(time)) throw new ToolInputError('"time" must be HH:mm.');
  const timezone = requireString(obj, 'timezone');
  let longitude: number | null = null;
  if (obj.longitude !== undefined && obj.longitude !== null) {
    if (typeof obj.longitude !== 'number' || !Number.isFinite(obj.longitude)) {
      throw new ToolInputError('"longitude" must be a finite number or null.');
    }
    longitude = obj.longitude;
  }
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }); }
  catch { throw new ToolInputError(`"timezone" is not a valid IANA zone: ${timezone}`); }

  const r = resolveTrueSolarTimeLib({ year: y, month: m, day: d, hour: hh, minute: mm }, timezone, longitude);
  return envelope(
    {
      enteredWall: `${date} ${time}`,
      timezone,
      longitude,
      utc: r.utc.toISOString(),
      trueSolarWall: formatWall(r.wall),
      correctionMinutes: r.correctionMinutes,
      equationOfTimeMinutes: r.equationOfTimeMinutes,
      longitudeCorrectionMinutes: r.longitudeCorrectionMinutes,
      daylightSavingMinutes: r.daylightSavingMinutes,
      tzOffsetMinutes: r.tzOffsetMinutes,
      standardOffsetMinutes: r.standardOffsetMinutes,
      formula: 'true solar = civil clock + equation of time + longitude correction + DST adjustment',
      library: 'bazi-solar-time (zero dependencies)',
    },
    { sourceUrl: '/true-solar-time' },
  );
}

function runCompare(raw: unknown) {
  const base = parseBirthArgs(raw);
  const variants = [
    { id: 'true_solar_with_longitude', useTrueSolarTime: true, longitude: base.longitude },
    { id: 'true_solar_eot_only', useTrueSolarTime: true, longitude: null },
    { id: 'clock_time', useTrueSolarTime: false, longitude: base.longitude },
  ];
  const rows = variants.map((v) => {
    const chart = computeChart({ ...base, useTrueSolarTime: v.useTrueSolarTime, longitude: v.longitude });
    return {
      id: v.id,
      useTrueSolarTime: v.useTrueSolarTime,
      longitude: v.longitude,
      trueSolarWall: chart.time?.trueSolarWall ?? null,
      correctionMinutes: chart.time?.correctionMinutes ?? null,
      daylightSavingMinutes: chart.time?.daylightSavingMinutes ?? null,
      pillars: pillarsOf(chart),
      dayMaster: chart.dayMaster.gan,
      changedPillars: [] as (typeof PILLAR_KEYS)[number][],
    };
  });
  const reference = rows[0].pillars;
  for (const row of rows) {
    row.changedPillars = PILLAR_KEYS.filter((k) => row.pillars[k] !== reference[k]);
  }
  return envelope(
    {
      input: base,
      variants: rows,
      lateZiRule: {
        computedByEngine: true,
        dayBoundary: 'midnight',
        lateZiHourStem: 'next-day-stem',
        lateZiDayPillar: 'current-day',
        note: 'A birth at 23:00–23:59 keeps the current day pillar while its hour stem is taken from the next day’s day stem. No alternative late-zi convention is simulated here.',
      },
    },
    { sourceUrl: '/blog/why-bazi-calculators-differ' },
  );
}

function runDstImpact(raw: unknown) {
  const obj = asRecord(raw);
  const country = optionalString(obj, 'country');
  const zoneArg = optionalString(obj, 'zone');
  const year = optionalInt(obj, 'year');

  let zone = zoneArg;
  if (country) {
    if (!COUNTRY_ZONE[country]) throw new ToolInputError(`Unknown country: ${country}`);
    if (zoneArg && zoneArg !== COUNTRY_ZONE[country].zone) {
      throw new ToolInputError(`"zone" ${zoneArg} conflicts with country ${country}`);
    }
    zone = COUNTRY_ZONE[country].zone;
  }
  if (zone && !dstData.zones[zone]) {
    throw new ToolInputError(`No DST window dataset for zone ${zone}. Available: ${Object.keys(dstData.zones).join(', ')}`);
  }

  let seasons = zone ? dstData.zones[zone].seasons : Object.values(dstData.zones).flatMap((z) => z.seasons);
  if (year !== null) {
    seasons = seasons.filter((s) => Number(s.startLocal.slice(0, 4)) === year || Number(s.endLocal.slice(0, 4)) === year);
  }
  const zoneList = zone ? [zone] : Object.keys(dstData.zones);
  const impactIds = zoneList.flatMap((z) => ZONE_IMPACT_IDS[z] ?? []);
  const impact = dstData.impact.filter((i) => impactIds.includes(i.id));
  let examples = dstData.examples.filter(
    (e) => zoneList.includes(String(e.timezone)) && (year === null || String(e.birthDate).startsWith(String(year))),
  );
  if (zone) examples = examples.filter((e) => e.timezone === zone);

  return envelope(
    {
      sampleSize: dstData.sampleSize,
      zone: zone ?? 'all',
      year: year ?? 'all',
      windows: seasons,
      impactRates: impact.map((i) => ({
        ...i,
        hourChangedPercent: Number(((i.hourChanged / i.total) * 100).toFixed(1)),
        dayChangedPercent: Number(((i.dayChanged / i.total) * 100).toFixed(1)),
      })),
      examples,
    },
    { sourceUrl: zone ? (ZONE_SOURCE[zone] ?? '/true-solar-time') : '/true-solar-time' },
  );
}

function runLiChun(raw: unknown) {
  const obj = asRecord(raw);
  const rawYear = obj.year;
  let n: number;
  if (typeof rawYear === 'number' && Number.isInteger(rawYear)) n = rawYear;
  else if (typeof rawYear === 'string' && /^\d{4}$/.test(rawYear)) n = Number(rawYear);
  else throw new ToolInputError('"year" must be an integer between 1901 and 2099.');
  if (n < 1901 || n > 2099) throw new ToolInputError('"year" must be between 1901 and 2099.');
  const found = lichunData.years.find((entry) => entry.year === n);
  if (!found) throw new ToolInputError(`Year ${n} not present in the dataset.`);
  return envelope(
    {
      dataset: lichunData.dataset,
      license: lichunData.license,
      source: lichunData.source,
      convention: lichunData.convention,
      summary: lichunData.summary,
      entry: found,
    },
    { sourceUrl: '/boundaries' },
  );
}

function runInteractions(raw: unknown) {
  const input = parseBirthArgs(raw);
  const chart = computeChart(input);
  const hits = analyzeInteractions(chart.pillars);
  const byKind: Record<string, number> = {};
  for (const h of hits) byKind[h.kind] = (byKind[h.kind] ?? 0) + 1;
  return envelope(
    {
      pillars: pillarsOf(chart),
      dayMaster: chart.dayMaster.gan,
      hits,
      count: hits.length,
      byKind,
      note: 'All classical pair hits are reported; no composite compatibility or luck score is produced.',
    },
    { sourceUrl: '/methodology' },
  );
}

function runLuckPillars(raw: unknown) {
  const input = parseBirthArgs(raw);
  const chart = computeChart(input);
  return envelope(
    {
      pillars: pillarsOf(chart),
      trueSolarWall: chart.time?.trueSolarWall ?? null,
      solarTerm: chart.solarTerm,
      qiYun: chart.qiYun,
      luckPillars: chart.luckPillars,
      note: 'startYear is the Gregorian year containing the block start date; endYear = startYear + 9.',
    },
    { sourceUrl: '/luck-pillars' },
  );
}

function runSynastry(raw: unknown) {
  const obj = asRecord(raw);
  const a = parseBirthArgs(obj.personA);
  const b = parseBirthArgs(obj.personB);
  const ca = computeChart(a);
  const cb = computeChart(b);
  return envelope(
    {
      personA: { pillars: pillarsOf(ca), dayMaster: ca.dayMaster.gan },
      personB: { pillars: pillarsOf(cb), dayMaster: cb.dayMaster.gan },
      synastry: synastry(fromChart(ca), fromChart(cb)),
      note: 'No composite compatibility score is produced.',
    },
    { sourceUrl: '/compatibility' },
  );
}

function runRule(raw: unknown) {
  const obj = asRecord(raw);
  const ruleId = optionalString(obj, 'ruleId');
  if (!ruleId) return envelope(RULE_CATALOGUE, { sourceUrl: '/methodology' });
  const found = RULES.find((r) => r.id === ruleId);
  if (!found) throw new ToolInputError(`Unknown ruleId "${ruleId}". Omit ruleId to list all ${RULES.length} rules.`);
  return envelope({ rule: found }, { sourceUrl: found.sourceUrl });
}

const HANDLERS: Record<string, (args: unknown) => Record<string, unknown>> = {
  cast_bazi_chart: runCast,
  resolve_true_solar_time: runResolve,
  compare_conventions: runCompare,
  check_dst_impact: runDstImpact,
  check_li_chun_boundary: runLiChun,
  analyze_interactions: runInteractions,
  compute_luck_pillars: runLuckPillars,
  synastry_compare: runSynastry,
  get_calculation_rule: runRule,
};

export function dispatchTool(name: string, args: unknown): ReturnType<typeof textResult> {
  const handler = HANDLERS[name];
  if (!handler) {
    return textResult({ error: `Unknown tool: ${name}`, availableTools: Object.keys(HANDLERS) }, true);
  }
  try {
    return textResult(handler(args));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return textResult(
      {
        error: message,
        inputError: err instanceof ToolInputError,
        sourceUrl: 'https://bazipattern.com/methodology',
      },
      true,
    );
  }
}
