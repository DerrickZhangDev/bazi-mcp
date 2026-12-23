/**
 * Static catalogue of the calculation rules this server executes.
 *
 * Values come from the engine itself (ENGINE_CONVENTIONS / RULE_SET_DEFAULTS),
 * never from a hand-maintained second copy. `get_calculation_rule` returns
 * these entries with a sourceUrl so a model or a reader can cite a rule rather
 * than paraphrase a website.
 */
import { readFileSync } from 'node:fs';
import { ENGINE_CONVENTIONS, RULE_SET_DEFAULTS, RULE_SET_ID, RULE_SET_SUMMARY } from '../engine/ruleset.ts';
import { ENGINE_LIBRARY, ENGINE_VERSION } from '../engine/version.ts';
import { url } from './common.ts';

const manifest = JSON.parse(
  readFileSync(new URL('../data/sync-manifest.json', import.meta.url), 'utf8'),
) as { vendorSha256Registered: string; sourceCommit: string };

export interface RuleEntry {
  id: string;
  value: string;
  definition: string;
  sourceUrl: string;
}

/** Engine convention key behind each rule id. Absent for dataset/clock rules. */
const ENGINE_KEY: Record<string, keyof typeof RULE_SET_DEFAULTS> = {
  'bp.year.lichun-exact-moment': 'yearBoundary',
  'bp.month.jie-exact-moment': 'monthBoundary',
  'bp.day.midnight': 'dayBoundary',
  'bp.hour.late-zi-next-day-stem': 'lateZiHourStem',
  'bp.hour.late-zi-current-day': 'lateZiDayPillar',
  'bp.time.true-solar': 'defaultTimeBasis',
  'bp.qiyun.birth-to-jie-days-over-3': 'qiYunBasis',
  'bp.luck.direction.yang-male-forward': 'luckPillarDirection',
  'bp.luck.labels.start-year-of-block': 'luckPillarLabels',
  'bp.interactions.split-pairs-keep-overlaps': 'branchInteractions',
  'bp.vendor.lunar-javascript-1.7.7': 'engine.library',
};

const RULE_DEFINITIONS: { id: string; value?: string; definition: string; sourceUrl: string }[] = [
  {
    id: 'bp.year.lichun-exact-moment',
    definition: 'The year pillar changes at the astronomical instant of 立春 (Start of Spring), never on 1 January or at Lunar New Year.',
    sourceUrl: '/boundaries',
  },
  {
    id: 'bp.month.jie-exact-moment',
    definition: 'The month pillar changes at the exact instant of each of the twelve 节 (jie) solar terms, not at the first of the lunar month.',
    sourceUrl: '/methodology',
  },
  {
    id: 'bp.day.midnight',
    definition: 'The day pillar changes at 00:00 true solar time (子正换日).',
    sourceUrl: '/methodology',
  },
  {
    id: 'bp.hour.late-zi-next-day-stem',
    definition: 'For births at 23:00–23:59 (晚子时), the hour stem is derived from the next day’s day stem via 五鼠遁.',
    sourceUrl: '/methodology',
  },
  {
    id: 'bp.hour.late-zi-current-day',
    definition: 'For births at 23:00–23:59 (晚子时), the day pillar remains the current day.',
    sourceUrl: '/methodology',
  },
  {
    id: 'bp.time.true-solar',
    definition: 'Birth clock time is corrected to true solar time by the equation of time, the longitude term against the zone’s standard meridian, and the historical DST adjustment, in that order.',
    sourceUrl: '/true-solar-time',
  },
  {
    id: 'bp.clock.iana-historical-dst',
    value: 'Intl.DateTimeFormat (IANA tzdb)',
    definition: 'Civil time offsets are resolved from the IANA tz database via Intl.DateTimeFormat, including historical offset changes and daylight saving windows.',
    sourceUrl: '/true-solar-time',
  },
  {
    id: 'bp.qiyun.birth-to-jie-days-over-3',
    definition: 'Qi Yun (起运) is the number of days from birth to the next/prior 节 divided by 3 (3 days = 1 year, 1 remainder day = 4 months).',
    sourceUrl: '/luck-pillars',
  },
  {
    id: 'bp.luck.direction.yang-male-forward',
    definition: 'Luck pillars run forward for yang-year males and yin-year females, backward otherwise; an unspecified gender defaults to male.',
    sourceUrl: '/luck-pillars',
  },
  {
    id: 'bp.luck.labels.start-year-of-block',
    definition: 'A luck pillar’s startYear is the Gregorian year containing its start date; its endYear is startYear + 9.',
    sourceUrl: '/luck-pillars',
  },
  {
    id: 'bp.interactions.split-pairs-keep-overlaps',
    definition: 'Stem and branch relations are reported as individual pair hits; overlapping relations are all kept rather than collapsed into a single score.',
    sourceUrl: '/methodology',
  },
  {
    id: 'bp.data.lichun-1901-2099',
    value: '1901–2099',
    definition: '199 years of exact 立春 instants, Lunar New Year civil dates, the gap between them, and the year pillar under each convention. CC BY 4.0.',
    sourceUrl: '/boundaries',
  },
  {
    id: 'bp.data.dst-impact',
    value: '1948–1991 (three zones)',
    definition: 'Minute-by-minute scan of historical DST windows in Japan, Korea (including UTC+8:30) and China, with the share of births whose hour or day pillar changes. CC BY 4.0.',
    sourceUrl: '/true-solar-time',
  },
  {
    id: 'bp.vendor.lunar-javascript-1.7.7',
    definition: `Vendored ephemeris library ${ENGINE_LIBRARY}, byte-for-byte verified against sha256 ${manifest.vendorSha256Registered}.`,
    sourceUrl: '/methodology',
  },
];

export const RULES: RuleEntry[] = RULE_DEFINITIONS.map((entry) => {
  const key = ENGINE_KEY[entry.id];
  const value = key
    ? String(RULE_SET_DEFAULTS[key])
    : entry.value ?? (() => { throw new Error(`Rule ${entry.id} has no value`); })();
  return { id: entry.id, value, definition: entry.definition, sourceUrl: url(entry.sourceUrl) };
});

// Assert the catalogue agrees with the engine rather than drifting from it.
for (const [id, key] of Object.entries(ENGINE_KEY)) {
  const found = RULES.find((r) => r.id === id);
  if (!found || found.value !== String(RULE_SET_DEFAULTS[key])) {
    throw new Error(`Rule catalogue drift for ${id}`);
  }
}
// Cross-check the convention subset as well.
if (ENGINE_CONVENTIONS.yearBoundary !== RULE_SET_DEFAULTS.yearBoundary) {
  throw new Error('ENGINE_CONVENTIONS / RULE_SET_DEFAULTS mismatch');
}

export const RULE_CATALOGUE = {
  engineVersion: ENGINE_VERSION,
  library: ENGINE_LIBRARY,
  ruleSetId: RULE_SET_ID,
  ruleSetSummary: RULE_SET_SUMMARY,
  sourceCommit: manifest.sourceCommit,
  vendorSha256: manifest.vendorSha256Registered,
  rules: RULES,
};
