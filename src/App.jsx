import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const POLL_INTERVAL_MS = 5000;
const DEMO_USER = import.meta.env.VITE_DEMO_USER || "admin";
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || "weather123";

function formatNumber(value, unit = "") {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "N/A";
  }
  return `${value.toFixed(1)}${unit}`;
}

function prettyTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }
  return date.toLocaleString("en-CO", {
    hour12: false,
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function weatherCodeLabel(code) {
  const map = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    80: "Rain showers",
    95: "Thunderstorm"
  };
  return map[code] || `Code ${code}`;
}

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!loggedIn) {
      return undefined;
    }

    let active = true;

    async function fetchWeather() {
      try {
        const response = await fetch("/api/weather");
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`);
        }
        const payload = await response.json();
        if (!active) {
          return;
        }
        setRows(payload.rows || []);
        setSummary(payload.summary || null);
        setError("");
        setLastRefresh(new Date());
      } catch (err) {
        if (!active) {
          return;
        }
        setError(err instanceof Error ? err.message : "Unknown error while fetching data");
      }
    }

    fetchWeather();
    const intervalId = setInterval(fetchWeather, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [loggedIn]);

  const chartData = useMemo(
    () => rows.map((item) => ({ ...item, timeLabel: prettyTime(item.timestamp) })),
    [rows]
  );

  function handleLogin(event) {
    event.preventDefault();
    if (username === DEMO_USER && password === DEMO_PASSWORD) {
      setLoggedIn(true);
      setAuthError("");
      return;
    }
    setAuthError("Invalid username or password");
  }

  if (!loggedIn) {
    return (
      <main className="page auth-bg">
        <section className="card login-card">
          <p className="eyebrow">Medellin Weather</p>
          <h1>Secure Dashboard Access</h1>
          <p className="subtle">Sign in to view the 10-minute weather log dashboard.</p>

          <form className="login-form" onSubmit={handleLogin}>
            <label>
              Username
              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter user"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                required
              />
            </label>

            {authError && <p className="error-text">{authError}</p>}

            <button type="submit">Login</button>
          </form>

          <p className="hint">Default credentials: {DEMO_USER} / {DEMO_PASSWORD}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Live Weather Dashboard</p>
          <h1>Medellin, Colombia</h1>
          <p className="subtle">Updates every 5 seconds from weather.csv</p>
        </div>

        <div className="toolbar">
          <button
            type="button"
            className="toggle-btn"
            onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? "Switch to Light" : "Switch to Dark"}
          </button>
          <button
            type="button"
            className="toggle-btn"
            onClick={() => {
              setLoggedIn(false);
              setPassword("");
            }}
          >
            Logout
          </button>
        </div>
      </header>

      {error && <p className="error-text">{error}</p>}

      <section className="stats-grid">
        <article className="card stat-card">
          <h2>Current Temp</h2>
          <p>{formatNumber(summary?.latest?.temperature_C, " C")}</p>
        </article>
        <article className="card stat-card">
          <h2>Current Humidity</h2>
          <p>{formatNumber(summary?.latest?.relative_humidity_pct, " %")}</p>
        </article>
        <article className="card stat-card">
          <h2>Current Wind</h2>
          <p>{formatNumber(summary?.latest?.windspeed_kmh, " km/h")}</p>
        </article>
        <article className="card stat-card">
          <h2>Weather</h2>
          <p>{summary?.latest ? weatherCodeLabel(summary.latest.weather_code) : "N/A"}</p>
        </article>
      </section>

      <section className="charts-grid">
        <article className="card chart-card">
          <h2>Temperature Trend</h2>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timeLabel" minTickGap={36} />
                <YAxis unit="C" />
                <Tooltip />
                <Area type="monotone" dataKey="temperature_C" stroke="#f59e0b" fill="url(#tempFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="card chart-card">
          <h2>Humidity and Wind Speed</h2>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timeLabel" minTickGap={36} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="relative_humidity_pct" stroke="#22c55e" dot={false} />
                <Line type="monotone" dataKey="windspeed_kmh" stroke="#3b82f6" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <footer className="footer-note">
        <p>Rows loaded: {rows.length}</p>
        <p>Last refresh: {lastRefresh ? lastRefresh.toLocaleTimeString("en-CO", { hour12: false }) : "never"}</p>
      </footer>
    </main>
  );
}

export default App;
