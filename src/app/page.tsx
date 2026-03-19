"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import StatCard from "@/components/StatCard";
import LogStream from "@/components/LogStream";
import type { SyslogData } from "@/app/api/syslog/route";

// Recharts doesn't support SSR — dynamically import
const ErrorRateChart = dynamic(() => import("@/components/ErrorRateChart"), { ssr: false });
const SourceBarChart  = dynamic(() => import("@/components/SourceBarChart"),  { ssr: false });

// ── Icons (inline SVG to avoid extra deps) ────────────────────────────────────
const IconAlert = () => (
  <svg className="w-4 h-4 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
  </svg>
);
const IconWarn = () => (
  <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12A9 9 0 113 12a9 9 0 0118 0z" />
  </svg>
);
const IconLog = () => (
  <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);
const IconRate = () => (
  <svg className="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);
const IconRefresh = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

// ── Level pill ────────────────────────────────────────────────────────────────
const LEVEL_PILL: Record<string, string> = {
  CRITICAL: "bg-orange-500/20 text-orange-400 border border-orange-500/30",
  ERROR:    "bg-rose-500/20   text-rose-400   border border-rose-500/30",
  WARN:     "bg-amber-500/20  text-amber-400  border border-amber-500/30",
  INFO:     "bg-blue-500/15   text-blue-400   border border-blue-500/20",
  DEBUG:    "bg-slate-500/15  text-slate-400  border border-slate-500/20",
};

// ── Filter levels ─────────────────────────────────────────────────────────────
const FILTER_LEVELS = ["ALL", "CRITICAL", "ERROR", "WARN", "INFO"] as const;
type FilterLevel = (typeof FILTER_LEVELS)[number];

// ── Main Component ─────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [data, setData]           = useState<SyslogData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [spinning, setSpinning]   = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [filter, setFilter]       = useState<FilterLevel>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setSpinning(true);
    try {
      const res  = await fetch("/api/syslog", { cache: "no-store" });
      const json = await res.json();
      setData(json);
      setLastRefresh(new Date());
    } catch (e) {
      console.error("Failed to fetch syslog data:", e);
    } finally {
      setLoading(false);
      setTimeout(() => setSpinning(false), 600);
    }
  }, []);

  // Initial load
  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchData(true), 10_000);
    return () => clearInterval(id);
  }, [autoRefresh, fetchData]);

  // Filtered logs
  const filteredLogs = data?.logs.filter((log) => {
    const matchFilter = filter === "ALL" || log.level === filter;
    const matchSearch =
      !searchQuery ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.source.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  }) ?? [];

  return (
    <div className="relative min-h-screen" style={{ background: "#03001e" }}>

      {/* ── Aurora background ── */}
      <div className="aurora-bg">
        <div className="aurora-blob" style={{ width: "60%", height: "60%", top: "-20%", left: "-15%", background: "radial-gradient(ellipse, rgba(99,60,200,0.35) 0%, transparent 70%)" }} />
        <div className="aurora-blob" style={{ width: "50%", height: "50%", top: "20%", right: "-15%", background: "radial-gradient(ellipse, rgba(20,80,220,0.3) 0%, transparent 70%)" }} />
        <div className="aurora-blob" style={{ width: "40%", height: "40%", bottom: "-10%", left: "30%", background: "radial-gradient(ellipse, rgba(220,38,100,0.15) 0%, transparent 70%)" }} />
      </div>

      {/* ── Header ── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(3,0,30,0.7)",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        backdropFilter: "blur(20px)",
      }}>
        <div className="max-w-screen-xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #6366f1, #a855f7)", boxShadow: "0 4px 20px rgba(99,102,241,0.4)" }}>
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-none" style={{ fontFamily: "'Space Grotesk'" }}>
                Syslog Monitor
              </h1>
              <p className="text-[10px] font-mono text-slate-500 mt-0.5">/var/log/syslog · Live Analysis</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live indicator */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.2)" }}>
              <div className="w-2 h-2 rounded-full bg-emerald-400 pulse-dot" />
              <span className="text-[11px] font-semibold text-emerald-400">LIVE</span>
            </div>

            {/* Auto-refresh toggle */}
            <button
              onClick={() => setAutoRefresh((v) => !v)}
              className="text-xs font-mono px-3 py-1.5 rounded-lg transition-all"
              style={{
                background: autoRefresh ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.05)",
                border: autoRefresh ? "1px solid rgba(99,102,241,0.4)" : "1px solid rgba(255,255,255,0.1)",
                color: autoRefresh ? "#818cf8" : "#64748b",
              }}
            >
              {autoRefresh ? "Auto-refresh ON" : "Auto-refresh OFF"}
            </button>

            {/* Manual refresh */}
            <button
              onClick={() => fetchData(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-80"
              style={{ background: "linear-gradient(135deg, #6366f1, #a855f7)", boxShadow: "0 4px 14px rgba(99,102,241,0.3)" }}
            >
              <span className={spinning ? "animate-spin" : ""}><IconRefresh /></span>
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="max-w-screen-xl mx-auto px-6 py-8 relative z-10">

        {loading ? (
          /* ── Skeleton ── */
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}
            </div>
            <div className="skeleton h-72 rounded-2xl" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="skeleton h-64 rounded-2xl" />
              <div className="skeleton h-64 rounded-2xl" />
            </div>
          </div>
        ) : data ? (
          <div className="space-y-6">

            {/* Last refresh & source mode pill */}
            <div className="flex items-center justify-between">
              <p className="text-xs font-mono text-slate-600">
                Last updated: <span className="text-slate-400">{lastRefresh?.toLocaleTimeString() ?? "—"}</span>
              </p>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-full"
                style={{ background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#818cf8" }}>
                {typeof window !== "undefined" && navigator.platform.startsWith("W")
                  ? "⚡ Simulated Data (Windows)"
                  : "📁 /var/log/syslog"}
              </span>
            </div>

            {/* ── Stat cards ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Total Logs"
                value={data.summary.total.toLocaleString()}
                sub="Last 60 minutes"
                accent="text-white"
                glowColor="rgba(99,102,241,0.15)"
                icon={<IconLog />}
              />
              <StatCard
                label="Errors"
                value={data.summary.ERROR + data.summary.CRITICAL}
                sub={`${data.summary.CRITICAL} critical`}
                accent="text-rose-400"
                glowColor="rgba(244,63,94,0.2)"
                icon={<IconAlert />}
              />
              <StatCard
                label="Warnings"
                value={data.summary.WARN.toLocaleString()}
                sub="Non-critical alerts"
                accent="text-amber-400"
                glowColor="rgba(251,191,36,0.12)"
                icon={<IconWarn />}
              />
              <StatCard
                label="Error Rate"
                value={`${data.summary.errorRate}%`}
                sub={data.summary.errorRate > 10 ? "⚠  Above threshold" : "✓ Normal"}
                accent={data.summary.errorRate > 10 ? "text-rose-400" : "text-emerald-400"}
                glowColor={data.summary.errorRate > 10 ? "rgba(244,63,94,0.2)" : "rgba(52,211,153,0.12)"}
                icon={<IconRate />}
              />
            </div>

            {/* ── Error Rate Chart ── */}
            <div className="glass-card p-6" style={{ boxShadow: "0 8px 50px rgba(99,102,241,0.12)" }}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">Error Rate Over Time</p>
                  <h2 className="text-base font-semibold text-white mt-0.5">Log Volume · Last 60 min</h2>
                </div>
                <div className="flex gap-3">
                  {(["CRITICAL","ERROR","WARN","INFO"] as const).map((l) => (
                    <div key={l} className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${
                        l === "CRITICAL" ? "bg-orange-400" :
                        l === "ERROR"    ? "bg-rose-400"   :
                        l === "WARN"     ? "bg-amber-400"  : "bg-blue-400"
                      }`} />
                      <span className="text-[10px] font-mono text-slate-500">{l}</span>
                    </div>
                  ))}
                </div>
              </div>
              <ErrorRateChart data={data.timeSeries} />
            </div>

            {/* ── Bottom row: Sources + Live Stream ── */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

              {/* Top sources bar chart */}
              <div className="lg:col-span-2 glass-card p-6" style={{ boxShadow: "0 8px 40px rgba(167,139,250,0.12)" }}>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Top Sources</p>
                <h2 className="text-base font-semibold text-white mb-5">Log Sources Breakdown</h2>
                <SourceBarChart sources={data.summary.topSources} />
              </div>

              {/* Live log stream */}
              <div className="lg:col-span-3 glass-card p-6 flex flex-col gap-4" style={{ boxShadow: "0 8px 40px rgba(244,63,94,0.08)" }}>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-0.5">Live Feed</p>
                    <h2 className="text-base font-semibold text-white">Log Stream</h2>
                  </div>

                  {/* Search */}
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="text-xs font-mono px-3 py-2 rounded-lg outline-none w-44"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#e2e8f0",
                    }}
                  />
                </div>

                {/* Level filters */}
                <div className="flex flex-wrap gap-2">
                  {FILTER_LEVELS.map((lvl) => {
                    const levelCounts: Record<string, number> = {
                      CRITICAL: data.summary.CRITICAL,
                      ERROR:    data.summary.ERROR,
                      WARN:     data.summary.WARN,
                      INFO:     data.summary.INFO,
                    };
                    return (
                      <button
                        key={lvl}
                        onClick={() => setFilter(lvl)}
                        className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border transition-all ${
                          filter === lvl
                            ? lvl === "ALL"
                              ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/40"
                              : LEVEL_PILL[lvl]
                            : "bg-white/5 text-slate-500 border-white/10 hover:border-white/20"
                        }`}
                      >
                        {lvl}
                        {lvl !== "ALL" && levelCounts[lvl] !== undefined && (
                          <span className="ml-1 opacity-70">
                            ({levelCounts[lvl]})
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <span className="ml-auto text-[10px] font-mono text-slate-600 self-center">
                    {filteredLogs.length} entries
                  </span>
                </div>

                {/* Log list */}
                <LogStream logs={filteredLogs} />
              </div>
            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <p className="text-slate-400 font-mono text-sm">Failed to load syslog data.</p>
            <button onClick={() => fetchData()} className="text-xs text-indigo-400 underline">Retry</button>
          </div>
        )}
      </main>
    </div>
  );
}
