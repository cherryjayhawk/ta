// backend/hostApp.ts
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import {getDailySummary } from "./clients/dbClient";

dotenv.config();

const app = express();
app.use(cors());
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.get("/api/summary", async (req, res) => {
  try {
    const data = await getDailySummary();

    const prompt = `
Kamu adalah sistem monitoring greenhouse.
Buat ringkasan kondisi harian berdasarkan data berikut:

- Suhu rata-rata: ${data.structured.temperature_avg?.toFixed(2) ?? "N/A"} °C
- Kelembaban rata-rata: ${data.structured.humidity_avg?.toFixed(2) ?? "N/A"} %
- Cahaya rata-rata: ${data.structured.light_avg?.toFixed(2) ?? "N/A"} lux
- Kelembaban tanah rata-rata: ${data.structured.soil_moisture_avg?.toFixed(2) ?? "N/A"} %
- Jumlah titik data: ${data.structured.data_points ?? 0}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    res.json({
      summary: completion.choices[0]?.message?.content ?? "Tidak ada hasil.",
      data,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Gagal mengambil ringkasan" });
  }
});

const port = process.env.HOST_PORT || 5000;
app.listen(port, () => console.log(`✅ Host backend running on http://localhost:${port}`));
