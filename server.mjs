import express from "express";
import cors from "cors";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT || 3001);
const csvPath = process.env.CSV_PATH || path.join(__dirname, "weather.csv");
const distPath = path.join(__dirname, "dist");

app.use(cors());
app.use(express.json());

function parseNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function computeSummary(rows) {
  if (!rows.length) {
    return null;
  }

  const latest = rows[rows.length - 1];
  const temperatures = rows.map((item) => item.temperature_C).filter((item) => item !== null);
  const humidity = rows.map((item) => item.relative_humidity_pct).filter((item) => item !== null);
  const wind = rows.map((item) => item.windspeed_kmh).filter((item) => item !== null);

  const min = (items) => (items.length ? Math.min(...items) : null);
  const max = (items) => (items.length ? Math.max(...items) : null);
  const avg = (items) => (items.length ? items.reduce((sum, item) => sum + item, 0) / items.length : null);

  return {
    latest,
    minTemperature: min(temperatures),
    maxTemperature: max(temperatures),
    avgTemperature: avg(temperatures),
    minHumidity: min(humidity),
    maxHumidity: max(humidity),
    avgHumidity: avg(humidity),
    maxWind: max(wind)
  };
}

async function loadWeatherData() {
  await fs.access(csvPath);
  const raw = await fs.readFile(csvPath, "utf8");
  const lines = raw.split(/\r?\n/).filter(Boolean);

  if (lines.length < 2) {
    return { rows: [], summary: null };
  }

  const rows = lines.slice(1).map((line) => {
    const [timestamp, temperature, windspeed, weatherCode, humidity] = line.split(",");

    return {
      timestamp,
      temperature_C: parseNumber(temperature),
      windspeed_kmh: parseNumber(windspeed),
      weather_code: parseNumber(weatherCode),
      relative_humidity_pct: parseNumber(humidity)
    };
  }).filter((row) => row.timestamp);

  return {
    rows,
    summary: computeSummary(rows)
  };
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "weather-dashboard-api" });
});

app.get("/api/weather", async (req, res) => {
  try {
    const payload = await loadWeatherData();
    res.json(payload);
  } catch (error) {
    console.error("[weather] Failed to load CSV:", csvPath, error);
    res.status(500).json({
      message: "Failed to load configured CSV file",
      csvPath,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

app.use(express.static(distPath));

app.get("/{*splat}", async (req, res, next) => {
  try {
    await fs.access(path.join(distPath, "index.html"));
    res.sendFile(path.join(distPath, "index.html"));
  } catch {
    next();
  }
});

app.listen(port, () => {
  console.log(`Weather dashboard server running on http://localhost:${port}`);
  console.log(`Using CSV file at: ${csvPath}`);
});
