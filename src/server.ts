import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { ENGINE_VERSION } from '../engine/version.ts';
import { TOOLS, dispatchTool } from './tools.ts';

/** Build the MCP server with all nine deterministic tools registered. */
export function createServer() {
  const server = new Server(
    { name: 'bazi-mcp', version: ENGINE_VERSION },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
  server.setRequestHandler(CallToolRequestSchema, async (request) =>
    dispatchTool(request.params.name, request.params.arguments ?? {}),
  );

  return server;
}
