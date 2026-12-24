# bazi-mcp

Deterministic BaZi (Four Pillars / 八字 / 사주 / 四柱推命) calculation as an MCP server.

**No API key. No network calls. No AI interpretation.** Every result is computed locally from a birth time and place, and carries the engine version, rule-set ID and a `sourceUrl` pointing to the human-readable calculation page on [bazipattern.com](https://bazipattern.com/methodology).

Requires **Node >= 20.9**. The release tarball ships compiled JavaScript in `dist/`, built from source with `npm run build`; no TypeScript runtime or build step is needed on the user's machine.

## Install

```json
{
  "mcpServers": {
    "bazi": {
      "command": "npx",
      "args": ["-y", "https://github.com/DerrickZhangDev/bazi-mcp/releases/download/v0.1.0/bazipattern-bazi-mcp-0.1.0.tgz"]
    }
  }
}
```

Works with Claude Desktop, Claude Code, Cursor, Cline and any stdio MCP client.

## Tools (9)

| Tool | What it computes |
| --- | --- |
| `cast_bazi_chart` | Four pillars, day master, ten gods, hidden stems, five-element distribution, solar terms, luck pillars, plus the full true-solar-time calculation receipt |
| `resolve_true_solar_time` | Equation of time, longitude term against the zone's standard meridian, and historical DST adjustment, step by step |
| `compare_conventions` | Same birth under true solar time with longitude, equation of time only, and uncorrected clock time — reports exactly which pillars change |
| `check_dst_impact` | Historical DST / standard-offset windows and minute-by-minute pillar impact rates for Japan, Korea (incl. UTC+8:30 1954–1961) and China (1986–1991 and earlier) |
| `check_li_chun_boundary` | For any year 1901–2099: exact instant of 立春, Lunar New Year date, gap, and the year pillar under each convention |
| `analyze_interactions` | All stem/branch combinations, clashes, harms, punishments, trines and directions — overlaps kept, no composite score |
| `compute_luck_pillars` | Qi Yun start age/date, direction, boundary solar term and eight ten-year luck pillars |
| `synastry_compare` | Cross-chart relations, day-master and five-element exchanges, zodiac relations — no compatibility score |
| `get_calculation_rule` | Exact definition, engine value and source URL for one rule id, or the full 14-rule catalogue |

### Worked example

Input: `1990-02-04 10:00`, `Asia/Taipei`, longitude `121.5654`.

- Equation of time: `-13.614 min`
- Longitude correction: `+6.262 min` (1.5654° east of the UTC+8 standard meridian)
- True solar wall time: `1990-02-04 09:52` (before the 10:14 立春 instant)
- Four pillars: **己巳 · 丁丑 · 庚子 · 辛巳**

Every tool response looks like:

```json
{
  "engineVersion": "1.1.0",
  "library": "lunar-javascript@1.7.7",
  "ruleSetId": "bp.lichun.midnight.nightzi.v1",
  "sourceUrl": "https://bazipattern.com/methodology",
  "methodologyUrl": "https://bazipattern.com/methodology",
  "result": { "..." : "..." }
}
```

## Why the conventions matter

The year pillar changes at the astronomical instant of 立春, never on 1 January or at Lunar New Year. The day pillar changes at 00:00 true solar time. A birth at 23:00–23:59 keeps the current day pillar but takes its hour stem from the next day's day stem. Call `get_calculation_rule` for the full, machine-readable rule set, or read [bp.lichun.midnight.nightzi.v1](https://bazipattern.com/methodology).

Two corrections stand between a birth certificate and a chart: longitude against the zone's standard meridian, and the equation of time. Historical offsets and daylight saving come from the IANA tz database via `Intl.DateTimeFormat` — China's 1986–1991 summer time, Japan's midnight-switching 1948–1951 summers, Korea's UTC+8:30 years (1954–1961) are all handled. Call `check_dst_impact` for the measured pillar impact rates.

## Provenance and verification

`npm run sync` copies the engine, the vendored `lunar-javascript@1.7.7` calendar library, the two CC BY 4.0 datasets and the 169-case self-test verbatim from [DerrickZhangDev/bazi-blueprint](https://github.com/DerrickZhangDev/bazi-blueprint) (override with `--source=<path>`). `data/sync-manifest.json` records the source commit and sha256 of every file; `scripts/smoke.mjs` verifies every hash before starting the server.

The true-solar-time layer is also published standalone as [bazi-solar-time](https://github.com/DerrickZhangDev/bazi-solar-time) (zero dependencies, MIT).

```bash
npm test        # 17 true-solar tests (12 vectors + 5 invariants) + 169 engine cases + 12 MCP protocol tests
npm run build   # compile src/engine/lib to dist/ (also runs automatically on npm pack / publish)
npm run smoke   # provenance hashes + built stdio worked example
npm run typecheck
```

## Data and license

- Code: MIT (see [LICENSE](./LICENSE)).
- `vendor/lunar-javascript/lunar.js`: `lunar-javascript@1.7.7`, MIT, sha256 `9750324bfe1aa63c146f8c72b1143df924466c11c8a5277d7d9225c541a18aaa`.
- `data/lichun-vs-lunar-new-year-1901-2099.json` and `data/dst-impact.json`: CC BY 4.0, source [bazipattern.com/boundaries](https://bazipattern.com/boundaries) and [bazipattern.com/true-solar-time](https://bazipattern.com/true-solar-time).

For cultural exploration and entertainment only. Not medical, legal or financial advice.
