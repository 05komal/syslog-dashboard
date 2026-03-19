import { NextResponse } from "next/server";
import fs from "fs";
import os from "os";

// ── Types ─────────────────────────────────────────────────────────────────────
export interface LogEntry {
  id: string;
  timestamp: string;         // ISO string
  level: "ERROR" | "WARN" | "INFO" | "DEBUG" | "CRITICAL";
  source: string;
  message: string;
  raw: string;
}

export interface TimeSeriesPoint {
  time: string;              // e.g. "12:45"
  ERROR: number;
  WARN: number;
  INFO: number;
  CRITICAL: number;
}

export interface SyslogData {
  logs: LogEntry[];
  timeSeries: TimeSeriesPoint[];
  summary: {
    total: number;
    ERROR: number;
    WARN: number;
    INFO: number;
    DEBUG: number;
    CRITICAL: number;
    errorRate: number;       // percentage
    topSources: { name: string; count: number }[];
  };
}

// ── Syslog line-level regex patterns ──────────────────────────────────────────
const LEVEL_PATTERNS: { level: LogEntry["level"]; pattern: RegExp }[] = [
  { level: "CRITICAL", pattern: /critical|emerg|alert/i },
  { level: "ERROR",    pattern: /error|err\b|fail(?:ed|ure)?|fatal/i },
  { level: "WARN",     pattern: /warn(?:ing)?/i },
  { level: "DEBUG",    pattern: /debug/i },
  { level: "INFO",     pattern: /info|notice/i },
];

function detectLevel(line: string): LogEntry["level"] {
  for (const { level, pattern } of LEVEL_PATTERNS) {
    if (pattern.test(line)) return level;
  }
  return "INFO";
}

// Standard syslog timestamp: "Mar 19 12:34:56"
const SYSLOG_LINE_RE =
  /^(\w+\s+\d+\s+\d+:\d+:\d+)\s+(\S+)\s+([^:\[]+)(?:\[\d+\])?:\s*(.*)/;

function parseSyslogLine(line: string, idx: number): LogEntry | null {
  if (!line.trim()) return null;
  const m = SYSLOG_LINE_RE.exec(line);
  const level = detectLevel(line);
  if (m) {
    // Parse the syslog timestamp into an ISO string (assume current year)
    const year = new Date().getFullYear();
    const ts = new Date(`${m[1]} ${year}`);
    return {
      id: `${idx}-${Date.now()}`,
      timestamp: isNaN(ts.getTime()) ? new Date().toISOString() : ts.toISOString(),
      level,
      source: m[3].trim(),
      message: m[4].trim(),
      raw: line,
    };
  }
  // Fallback — unstructured line
  return {
    id: `${idx}-${Date.now()}`,
    timestamp: new Date().toISOString(),
    level,
    source: "unknown",
    message: line.trim(),
    raw: line,
  };
}

// ── Simulated log generator (Windows / no-syslog fallback) ────────────────────
const SERVICES = [
  "kernel", "systemd", "sshd", "nginx", "postgres",
  "dbus", "NetworkManager", "dockerd", "cron", "avahi-daemon",
];
const ERROR_MSGS = [
  "Connection refused on port 5432",
  "Failed to authenticate user: invalid credentials",
  "Segmentation fault (core dumped)",
  "Out of memory: Kill process",
  "disk I/O error on /dev/sda1",
  "certificate verify failed: self-signed certificate",
  "too many open files — ulimit reached",
];
const WARN_MSGS = [
  "Retrying connection attempt 3/5",
  "High CPU usage detected: 91%",
  "Swap usage above 80%",
  "Deprecated config key ignored",
  "Certificate expiring in 7 days",
  "Slow query: took 4.2s",
];
const INFO_MSGS = [
  "Service started successfully",
  "New connection accepted from 192.168.1.20",
  "Scheduled backup completed",
  "Config reloaded",
  "Health check passed",
  "Session established for user admin",
];

const levelWeights: { level: LogEntry["level"]; weight: number; msgs: string[] }[] = [
  { level: "CRITICAL", weight: 2,  msgs: ERROR_MSGS },
  { level: "ERROR",    weight: 12, msgs: ERROR_MSGS },
  { level: "WARN",     weight: 20, msgs: WARN_MSGS },
  { level: "INFO",     weight: 55, msgs: INFO_MSGS },
  { level: "DEBUG",    weight: 11, msgs: INFO_MSGS },
];

function weightedRandom<T>(items: { weight: number; value: T }[]): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function simulateLogs(count = 200): LogEntry[] {
  const now = Date.now();
  const logs: LogEntry[] = [];
  for (let i = 0; i < count; i++) {
    const { level, msgs } = weightedRandom(
      levelWeights.map((l) => ({ weight: l.weight, value: l }))
    );
    const secsAgo = Math.floor(Math.random() * 3600); // up to last hour
    const ts = new Date(now - secsAgo * 1000).toISOString();
    const source = SERVICES[Math.floor(Math.random() * SERVICES.length)];
    const message = msgs[Math.floor(Math.random() * msgs.length)];
    logs.push({
      id: `sim-${i}`,
      timestamp: ts,
      level,
      source,
      message,
      raw: `${new Date(ts).toLocaleString()} ${source}: ${message}`,
    });
  }
  // Sort newest-first
  return logs.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

// ── Time-series builder: bucket logs into N-minute windows ───────────────────
function buildTimeSeries(logs: LogEntry[]): TimeSeriesPoint[] {
  const BUCKETS = 24;
  const now = Date.now();
  const windowMs = 3600_000 / BUCKETS; // 2.5-minute windows over last hour

  const points: TimeSeriesPoint[] = Array.from({ length: BUCKETS }, (_, i) => {
    const t = new Date(now - (BUCKETS - 1 - i) * windowMs);
    return {
      time: t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ERROR: 0,
      WARN: 0,
      INFO: 0,
      CRITICAL: 0,
    };
  });

  for (const log of logs) {
    const age = now - new Date(log.timestamp).getTime();
    if (age > 3_600_000) continue; // older than 1h — skip
    const bucketIdx = Math.min(
      BUCKETS - 1,
      Math.floor(((3_600_000 - age) / 3_600_000) * BUCKETS)
    );
    if (log.level === "DEBUG") continue;
    if (log.level === "ERROR" || log.level === "WARN" || log.level === "INFO" || log.level === "CRITICAL") {
      points[bucketIdx][log.level]++;
    }
  }
  return points;
}

// ── Summary builder ────────────────────────────────────────────────────────────
function buildSummary(logs: LogEntry[]): SyslogData["summary"] {
  const counts = { ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0, CRITICAL: 0 };
  const sourceMap: Record<string, number> = {};

  for (const log of logs) {
    counts[log.level] = (counts[log.level] ?? 0) + 1;
    sourceMap[log.source] = (sourceMap[log.source] ?? 0) + 1;
  }

  const total = logs.length;
  const errorRate = total
    ? Math.round(((counts.ERROR + counts.CRITICAL) / total) * 1000) / 10
    : 0;

  const topSources = Object.entries(sourceMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  return { total, ...counts, errorRate, topSources };
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function GET() {
  let logs: LogEntry[] = [];

  const SYSLOG_PATH = "/var/log/syslog";
  const isLinux = os.platform() === "linux";

  if (isLinux && fs.existsSync(SYSLOG_PATH)) {
    try {
      // Read last 500 lines from syslog
      const content = fs.readFileSync(SYSLOG_PATH, "utf-8");
      const lines = content.split("\n").filter(Boolean).slice(-500);
      logs = lines
        .map((l, i) => parseSyslogLine(l, i))
        .filter((l): l is LogEntry => l !== null)
        .slice(-200);
    } catch {
      // Fall back to simulation if permission denied
      logs = simulateLogs(200);
    }
  } else {
    // Windows or no syslog — use simulation
    logs = simulateLogs(200);
  }

  const timeSeries = buildTimeSeries(logs);
  const summary = buildSummary(logs);

  return NextResponse.json({ logs: logs.slice(0, 80), timeSeries, summary });
}
