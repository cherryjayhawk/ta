import dotenv from "dotenv";
import express from "express";
import fs from "fs/promises";
import path from "path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";

dotenv.config();

const __dirname = process.cwd();

// === MCP Server ===
const server = new McpServer({
  name: "cattleya-guide-server",
  version: "1.0.0",
  capabilities: {
    resources: {}, // hanya resource, tanpa tools
  },
});

// === Path absolut ke file markdown ===
const markdownPath = path.join(__dirname, "src/mcp/files/panduan_budidaya_anggrek_cattleya.md");

// === URI publik (hanya label, tidak harus benar-benar bisa diakses) ===
const markdownURI = "file:///panduan_budidaya_anggrek_cattleya.md"

// === Register Resource ===
server.registerResource(
  "panduan-cattleya",
  markdownURI,
  {
    title: "Panduan Budidaya Anggrek Cattleya di Greenhouse",
    description: "Panduan lengkap perawatan dan budidaya anggrek Cattleya di lingkungan greenhouse.",
    mimeType: "text/markdown",
  },
  async (): Promise<ReadResourceResult> => {
    try {
      const content = await fs.readFile(markdownPath, "utf-8");
      return {
        contents: [
          {
            uri: markdownURI,
            text: content,
          },
        ],
      };
    } catch (err: any) {
      return {
        contents: [
          {
            uri: markdownURI,
            text: `Gagal membaca file markdown: ${err.message}`,
          },
        ],
      };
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

const port = parseInt(process.env.PORT || "4001");
app
  .listen(port, () => {
    console.log(`✅ MCP Server running at http://localhost:${port}/mcp`);
  })
  .on("error", (err) => {
    console.error("Server error:", err);
    process.exit(1);
  });
