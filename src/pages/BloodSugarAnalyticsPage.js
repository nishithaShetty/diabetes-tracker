import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import "./BloodSugarAnalyticsPage.css";

const GLUCOSE_CSV_PATH = `${process.env.PUBLIC_URL}/data/lingo-glucose-data-2026-APR-19.csv`;

function parseGlucoseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && !/^\d{4}-\d{2}-\d{2}T/.test(line.trim())) continue;
    const lastComma = line.lastIndexOf(",");
    if (lastComma <= 0) continue;
    const timeStr = line.slice(0, lastComma).trim();
    const mg = parseFloat(line.slice(lastComma + 1).trim());
    if (Number.isNaN(mg)) continue;
    const t = new Date(timeStr);
    if (Number.isNaN(t.getTime())) continue;
    rows.push({ time: t, mgdl: mg });
  }
  rows.sort((a, b) => a.time - b.time);
  return rows;
}

function dateKeyLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDateTime(d) {
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatTime(d) {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatDayHeading(key) {
  const [y, mo, da] = key.split("-").map(Number);
  if (!y || !mo || !da) return key;
  return new Date(y, mo - 1, da).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function BloodSugarAnalyticsPage() {
  const [readings, setReadings] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("graph");
  const [expandedDay, setExpandedDay] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    fetch(GLUCOSE_CSV_PATH)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load data (${r.status})`);
        return r.text();
      })
      .then((text) => {
        if (cancelled) return;
        const parsed = parseGlucoseCsv(text);
        setReadings(parsed);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Failed to load glucose file.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const chartData = useMemo(() => {
    return readings.map((r) => ({
      ts: r.time.getTime(),
      mgdl: r.mgdl,
      timeLabel: formatDateTime(r.time),
    }));
  }, [readings]);

  const daySummaries = useMemo(() => {
    const map = new Map();
    for (const r of readings) {
      const key = dateKeyLocal(r.time);
      if (!map.has(key)) {
        map.set(key, { dateKey: key, readings: [], min: r.mgdl, max: r.mgdl, sum: 0 });
      }
      const g = map.get(key);
      g.readings.push(r);
      g.min = Math.min(g.min, r.mgdl);
      g.max = Math.max(g.max, r.mgdl);
      g.sum += r.mgdl;
    }
    const list = Array.from(map.values()).map((g) => ({
      ...g,
      count: g.readings.length,
      avg: Math.round((g.sum / g.readings.length) * 10) / 10,
      readings: [...g.readings].sort((a, b) => b.time - a.time),
    }));
    list.sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
    return list;
  }, [readings]);

  const toggleDay = useCallback((dateKey) => {
    setExpandedDay((prev) => (prev === dateKey ? null : dateKey));
  }, []);

  return (
    <div className="bs-analytics">
      <header className="bs-analytics__header">
        <h1 className="bs-analytics__title">Blood sugar analytics</h1>
        <p className="bs-analytics__subtitle">
          Data from <code>public/data/lingo-glucose-data-2026-APR-19.csv</code> (export from your device as CSV if you
          use Excel).
        </p>
      </header>

      {loadError ? (
        <div className="bs-analytics__banner bs-analytics__banner--error" role="alert">
          {loadError} Ensure the file exists under <code>public/data/</code>.
        </div>
      ) : null}

      <div className="bs-analytics__tabs" role="tablist" aria-label="Analytics view">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "graph"}
          className={`bs-analytics__tab${tab === "graph" ? " is-active" : ""}`}
          onClick={() => setTab("graph")}
        >
          Graph
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "table"}
          className={`bs-analytics__tab${tab === "table" ? " is-active" : ""}`}
          onClick={() => setTab("table")}
        >
          Data by day
        </button>
      </div>

      {loading ? (
        <p className="bs-analytics__loading">Loading readings…</p>
      ) : tab === "graph" ? (
        <section className="bs-analytics__panel" aria-labelledby="bs-graph-heading">
          <h2 id="bs-graph-heading" className="bs-analytics__panel-title">
            Glucose over time
          </h2>
          <p className="bs-analytics__panel-desc">
            Each point is a reading (mg/dL) with local date and time on the axis.
          </p>
          {readings.length === 0 ? (
            <p className="bs-analytics__empty">No readings in file.</p>
          ) : (
            <div className="bs-analytics__chart-wrap">
              <ResponsiveContainer width="100%" height={420}>
                <LineChart data={chartData} margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="ts"
                    type="number"
                    scale="time"
                    domain={["dataMin", "dataMax"]}
                    tickFormatter={(ts) =>
                      new Date(ts).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })
                    }
                    minTickGap={32}
                    stroke="#9ca3af"
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    width={48}
                    stroke="#9ca3af"
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    label={{
                      value: "mg/dL",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#6b7280",
                      fontSize: 12,
                    }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb" }}
                    formatter={(value) => [`${value} mg/dL`, "Glucose"]}
                    labelFormatter={(ts) => formatDateTime(new Date(ts))}
                  />
                  <Line
                    type="monotone"
                    dataKey="mgdl"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      ) : (
        <section className="bs-analytics__panel" aria-labelledby="bs-table-heading">
          <h2 id="bs-table-heading" className="bs-analytics__panel-title">
            Records by day
          </h2>
          <p className="bs-analytics__panel-desc">
            Click a row to expand and see all blood sugar readings that day, newest first.
          </p>
          {daySummaries.length === 0 ? (
            <p className="bs-analytics__empty">No data to show.</p>
          ) : (
            <div className="bs-analytics__table-card">
              <table className="bs-analytics__table">
                <thead>
                  <tr>
                    <th scope="col">Day</th>
                    <th scope="col">Readings</th>
                    <th scope="col">Min</th>
                    <th scope="col">Max</th>
                    <th scope="col">Avg</th>
                    <th scope="col" className="bs-analytics__th-narrow">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daySummaries.map((day) => {
                    const open = expandedDay === day.dateKey;
                    return (
                      <FragmentRow
                        key={day.dateKey}
                        day={day}
                        open={open}
                        onToggle={() => toggleDay(day.dateKey)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function FragmentRow({ day, open, onToggle }) {
  return (
    <>
      <tr className={`bs-analytics__row${open ? " is-open" : ""}`}>
        <td>
          <button type="button" className="bs-analytics__day-btn" onClick={onToggle} aria-expanded={open}>
            <span className="bs-analytics__chevron" aria-hidden>
              {open ? "▼" : "▶"}
            </span>
            {formatDayHeading(day.dateKey)}
          </button>
        </td>
        <td>{day.count}</td>
        <td>{day.min} mg/dL</td>
        <td>{day.max} mg/dL</td>
        <td>{day.avg} mg/dL</td>
        <td>
          <button type="button" className="bs-analytics__linkish" onClick={onToggle}>
            {open ? "Hide" : "View"}
          </button>
        </td>
      </tr>
      {open ? (
        <tr className="bs-analytics__detail-row">
          <td colSpan={6}>
            <div className="bs-analytics__detail">
              <table className="bs-analytics__detail-table">
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Glucose (mg/dL)</th>
                  </tr>
                </thead>
                <tbody>
                  {day.readings.map((r, idx) => (
                    <tr key={`${day.dateKey}-${r.time.getTime()}-${idx}`}>
                      <td>{formatTime(r.time)}</td>
                      <td>{r.mgdl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
