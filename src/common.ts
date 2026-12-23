/**
 * Shared envelope, error handling and input validation for all MCP tools.
 *
 * Every tool response carries the engine identity and a sourceUrl pointing to
 * the human-readable calculation page on bazipattern.com. The link is not an
 * advert: it is the evidence trail for a deterministic result.
 */

import { ENGINE_LIBRARY, ENGINE_VERSION } from '../engine/version.ts';
import { RULE_SET_ID } from '../engine/ruleset.ts';
import type { BirthInput } from '../engine/types.ts';

export const SITE_ORIGIN = 'https://bazipattern.com';
export const METHODOLOGY_URL = `${SITE_ORIGIN}/methodology`;

export interface EnvelopeMeta {
  sourceUrl: string;
  methodologyUrl?: string;
}

export class ToolInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolInputError';
  }
}

export function url(path: string): string {
  return path.startsWith('http') ? path : `${SITE_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** Wrap a deterministic result with its provenance. */
export function envelope(result: unknown, meta: EnvelopeMeta): Record<string, unknown> {
  return {
    engineVersion: ENGINE_VERSION,
    library: ENGINE_LIBRARY,
    ruleSetId: RULE_SET_ID,
    sourceUrl: url(meta.sourceUrl),
    methodologyUrl: url(meta.methodologyUrl ?? '/methodology'),
    result,
  };
}

export function asRecord(args: unknown): Record<string, unknown> {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    throw new ToolInputError('Arguments must be a JSON object.');
  }
  return args as Record<string, unknown>;
}

export function requireString(obj: Record<string, unknown>, key: string): string {
  const v = obj[key];
  if (typeof v !== 'string' || v.trim() === '') {
    throw new ToolInputError(`"${key}" must be a non-empty string.`);
  }
  return v.trim();
}

export function optionalString(obj: Record<string, unknown>, key: string): string | null {
  const v = obj[key];
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string') throw new ToolInputError(`"${key}" must be a string or null.`);
  return v.trim() || null;
}

export function optionalNumber(obj: Record<string, unknown>, key: string): number | null {
  const v = obj[key];
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new ToolInputError(`"${key}" must be a finite number or null.`);
  }
  return v;
}

export function optionalInt(obj: Record<string, unknown>, key: string): number | null {
  const v = optionalNumber(obj, key);
  if (v === null) return null;
  if (!Number.isInteger(v)) throw new ToolInputError(`"${key}" must be an integer.`);
  return v;
}

export function optionalBool(obj: Record<string, unknown>, key: string, fallback: boolean): boolean {
  const v = obj[key];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== 'boolean') throw new ToolInputError(`"${key}" must be a boolean.`);
  return v;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

export function parseBirthArgs(raw: unknown) {
  const obj = asRecord(raw);
  const birthDate = requireString(obj, 'birthDate');
  if (!DATE_RE.test(birthDate)) throw new ToolInputError('"birthDate" must be YYYY-MM-DD.');
  const birthTime = optionalString(obj, 'birthTime');
  if (birthTime !== null && !TIME_RE.test(birthTime)) {
    throw new ToolInputError('"birthTime" must be HH:mm or null.');
  }
  const timezone = requireString(obj, 'timezone');
  // Fail early with a clear message instead of an opaque Intl RangeError.
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }); }
  catch { throw new ToolInputError(`"timezone" is not a valid IANA zone: ${timezone}`); }

  const longitude = optionalNumber(obj, 'longitude');
  if (longitude !== null && (longitude < -180 || longitude > 180)) {
    throw new ToolInputError('"longitude" must be between -180 and 180 degrees.');
  }
  const latitude = optionalNumber(obj, 'latitude');
  const gender = optionalString(obj, 'gender');
  if (gender !== null && gender !== 'male' && gender !== 'female') {
    throw new ToolInputError('"gender" must be "male", "female" or null.');
  }
  const useTrueSolarTime = optionalBool(obj, 'useTrueSolarTime', true);

  return {
    birthDate,
    birthTime,
    timezone,
    longitude,
    latitude,
    gender,
    useTrueSolarTime,
  } satisfies BirthInput;
}

export const BIRTH_PROPERTIES = {
  birthDate: {
    type: 'string',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    description: 'Local civil date of birth, YYYY-MM-DD.',
  },
  birthTime: {
    type: ['string', 'null'],
    pattern: '^\\d{2}:\\d{2}$',
    description: 'Local civil clock time HH:mm, or null when the birth time is unknown.',
  },
  timezone: {
    type: 'string',
    description: 'IANA timezone of the birthplace, e.g. Asia/Shanghai. Historical offsets and DST are applied.',
  },
  longitude: {
    type: ['number', 'null'],
    description: 'Birthplace longitude east of Greenwich in degrees; null skips the longitude correction (equation of time only).',
  },
  latitude: {
    type: ['number', 'null'],
    description: 'Optional birthplace latitude; reserved, currently not used by the calculation.',
  },
  gender: {
    type: ['string', 'null'],
    enum: ['male', 'female', null],
    description: 'Required to determine luck pillar direction; null defaults to male per the engine convention.',
  },
  useTrueSolarTime: {
    type: 'boolean',
    default: true,
    description: 'true (default) applies the true-solar-time correction; false uses the entered clock time directly.',
  },
} as const;

export const BIRTH_REQUIRED = ['birthDate', 'timezone'];

export function textResult(payload: unknown, isError = false): {
  content: { type: 'text'; text: string }[];
  isError?: boolean;
} {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatWall(w: { year: number; month: number; day: number; hour: number; minute: number; second?: number }): string {
  const base = `${w.year}-${pad2(w.month)}-${pad2(w.day)} ${pad2(w.hour)}:${pad2(w.minute)}`;
  return w.second === undefined ? base : `${base}:${pad2(w.second)}`;
}
