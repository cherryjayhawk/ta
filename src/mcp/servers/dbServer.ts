import dotenv from "dotenv";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { neon } from "@neondatabase/serverless";

// === Load environment ===
dotenv.config();

// === Database Setup ===
const { PGHOST, PGDATABASE, PGUSER, PGPASSWORD } = process.env;

if (!PGHOST || !PGDATABASE || !PGUSER || !PGPASSWORD) {
  console.error("❌ Missing database environment variables.");
  process.exit(1);
}

// Membuat konektor query siap pakai
const sql = neon(
  `postgresql://${PGUSER}:${PGPASSWORD}@${PGHOST}/${PGDATABASE}?sslmode=require`
);

// === MCP Server ===
const server = new McpServer({
  name: "db-server",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
  },
});

// === Register Tool: get_daily_summary ===
server.registerTool(
  "get_daily_summary",
  {
    title: "Daily Summary",
    description: "Fetch average sensor readings from the last 24 hours.",
    inputSchema: {},
    outputSchema: {
      temperature_avg: z.number().nullable(),
      humidity_avg: z.number().nullable(),
      light_avg: z.number().nullable(),
      soil_moisture_avg: z.number().nullable(),
      data_points: z.number(),
    },
  },
  async () => {
    try {
      const result = await sql`
        SELECT
            AVG(temperature) AS temperature_avg,
            AVG(humidity) AS humidity_avg,
            AVG(light) AS light_avg,
            AVG(soil_moisture) AS soil_moisture_avg,
            COUNT(*) AS data_points
        FROM sensor_data
        WHERE time > NOW() - INTERVAL '24 hours';
      `;

      const row = result[0] || {};

      // 🔧 Pastikan semua nilai numerik di-cast dari string → number
      const summary = {
        temperature_avg: row.temperature_avg ? Number(row.temperature_avg) : null,
        humidity_avg: row.humidity_avg ? Number(row.humidity_avg) : null,
        light_avg: row.light_avg ? Number(row.light_avg) : null,
        soil_moisture_avg: row.soil_moisture_avg ? Number(row.soil_moisture_avg) : null,
        data_points: row.data_points ? Number(row.data_points) : 0,
      };

      const textOutput = `
**🌿 Greenhouse Daily Summary (last 24h)**
- 🌡️ Avg Temperature: ${summary.temperature_avg?.toFixed(2) ?? "N/A"} °C
- 💧 Avg Humidity: ${summary.humidity_avg?.toFixed(2) ?? "N/A"} %
- ☀️ Avg Light: ${summary.light_avg?.toFixed(2) ?? "N/A"} lux
- 🌱 Avg Soil Moisture: ${summary.soil_moisture_avg?.toFixed(2) ?? "N/A"} %
- 📊 Data Points: ${summary.data_points ?? 0}
      `.trim();

      return {
        content: [{ type: "text", text: textOutput }],
        structuredContent: summary,
      };
    } catch (err) {
      console.error("❌ Query error:", err);
      throw new Error("Failed to fetch daily summary from database");
    }
  }
);

// === Express App ===
const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  res.on("close", () => transport.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

const port = parseInt(process.env.PORT || "4000");
app
  .listen(port, () => {
    console.log(`✅ dbServer MCP running at http://localhost:${port}/mcp`);
  })
  .on("error", (err) => {
    console.error("Server error:", err);
    process.exit(1);
  });
