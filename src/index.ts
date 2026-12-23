#!/usr/bin/env node
/**
 * BaziPattern MCP server (stdio).
 *
 * Deterministic BaZi calculation with no API key, no network calls and no AI
 * interpretation. Every tool response carries engineVersion, ruleSetId and a
 * sourceUrl pointing to the corresponding methodology page.
 *
 * Requires Node >= 22.18 for native TypeScript type stripping.
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.ts';

const server = createServer();
await server.connect(new StdioServerTransport());
