import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// === MCP Client Config ===
const MCP_SERVER_URL =
  process.env.MCP_SERVER_URL || "http://localhost:4000/mcp";

export interface DailySummary {
  temperature_avg: number | null;
  humidity_avg: number | null;
  light_avg: number | null;
  soil_moisture_avg: number | null;
  data_points: number;
}

export async function getDailySummary() {
  const transport = new StreamableHTTPClientTransport(new URL(MCP_SERVER_URL));

  const client = new Client({
    name: "db-client",
    version: "1.0.0",
  });

  await client.connect(transport);

  const result = await client.callTool({
    name: "get_daily_summary",
    arguments: {},
  });

  // @ts-ignore
  const text: string = result.content?.[0]?.text || "(no content returned)";
  const structured: DailySummary = result.structuredContent as DailySummary;

  await transport.close();

  return { text, structured };
}
