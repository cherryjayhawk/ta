import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import { getDailySummary } from "./mcp/clients/dbClient";
import { getCattleyaGuide } from "./mcp/clients/fileClient";

dotenv.config();

const app = express();
app.use(cors());
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.get("/api/decision", async (req, res) => {
  try {
    // === 1. Ambil data harian dari DB MCP ===
    const data = await getDailySummary();

    // === 2. Ambil panduan budidaya dari Markdown MCP ===
    const guide = await getCattleyaGuide();

    // === 3. Buat prompt yang menggabungkan data + panduan ===
    const prompt = `
Kamu adalah sistem *Decision Support singkat* untuk greenhouse anggrek Cattleya.
Gunakan panduan budidaya di bawah ini untuk menilai kondisi harian dan memberikan saran tindakan.

## Panduan Budidaya
${guide}

## Data Harian Greenhouse
- Suhu rata-rata: ${data.structured.temperature_avg?.toFixed(2) ?? "N/A"} °C
- Kelembaban rata-rata: ${data.structured.humidity_avg?.toFixed(2) ?? "N/A"} %
- Cahaya rata-rata: ${data.structured.light_avg?.toFixed(2) ?? "N/A"} lux
- Kelembaban tanah rata-rata: ${data.structured.soil_moisture_avg?.toFixed(2) ?? "N/A"} %
- Jumlah titik data: ${data.structured.data_points ?? 0}

## Instruksi
1. Analisis apakah kondisi saat ini sesuai dengan panduan.
2. Jika ada yang tidak sesuai, berikan rekomendasi *singkat namun informatif*.
3. Setiap rekomendasi harus mencakup:
   - parameter yang perlu diperbaiki,
   - tindakan spesifik yang harus dilakukan,
   - dan efek singkat dari tindakan tersebut.
4. Jika semua sesuai, tulis kalimat singkat positif.
5. Jangan jelaskan alasan panjang, cukup langsung ke inti rekomendasi.

## Output Format
Tuliskan hasil akhir dalam format berikut:
(jika ada ketidaksesuaian)
- **[Parameter]**: [Tindakan spesifik]. [Tujuan singkat atau efek yang diharapkan].
(jika tidak ada ketidaksesuaian atau semua sudah sesuai)
(tulis kalimat singkat positif)
`;

    // === 4. Panggil model OpenAI ===
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    const responseText =
      completion.choices[0]?.message?.content ?? "Tidak ada hasil.";

    // === 5. Kirim hasil ke frontend ===
    res.json({
      decision: responseText,
      // @ts-ignore
      guide_excerpt: guide.slice(0, 300) + "...",
      data,
    });
  } catch (err) {
    console.error("❌ Gagal menghasilkan rekomendasi:", err);
    res.status(500).json({ error: "Gagal membuat rekomendasi." });
  }
});

const port = process.env.HOST_PORT || 5000;
app.listen(port, () =>
  console.log(`✅ Host backend running on http://localhost:${port}`)
);
