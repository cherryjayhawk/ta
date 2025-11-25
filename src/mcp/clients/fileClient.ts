import dotenv from "dotenv";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

dotenv.config();

const MCP_SERVER_URL =
  process.env.MCP_SERVER_URL || "http://localhost:4001/mcp";

/**
 * Fungsi untuk membaca isi resource markdown dari MCP Server.
 */
export async function getCattleyaGuide() {
  const transport = new StreamableHTTPClientTransport(new URL(MCP_SERVER_URL));

  const client = new Client({
    name: "markdown-client",
    version: "1.0.0",
  });

  // Hubungkan ke server
  await client.connect(transport);

  // URI resource sesuai yang terdaftar di server
  const resourceUri = "file:///panduan_budidaya_anggrek_cattleya.md";

  // Panggil resource
  const result = await client.readResource({
    uri: resourceUri,
  });

  // Ambil teksnya
  const text = result.contents?.[0]?.text || "(tidak ada isi)";

  // Tutup koneksi
  await transport.close();

  return text;
}
