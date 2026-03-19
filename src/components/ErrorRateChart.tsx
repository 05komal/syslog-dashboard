"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { TimeSeriesPoint } from "@/app/api/syslog/route";

interface Props {
  data: TimeSeriesPoint[];
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "rgba(10,10,46,0.9)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: "0.75rem",
        padding: "0.75rem 1rem",
        fontSize: "0.8rem",
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      <p style={{ color: "#94a3b8", marginBottom: "0.4rem" }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color, margin: "2px 0" }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export default function ErrorRateChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="gradError" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradCritical" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#fb923c" stopOpacity={0.5} />
            <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradWarn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#fbbf24" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gradInfo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#60a5fa" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="time"
          tick={{ fill: "#64748b", fontSize: 10, fontFamily: "'JetBrains Mono'" }}
          axisLine={false}
          tickLine={false}
          interval={3}
        />
        <YAxis
          tick={{ fill: "#64748b", fontSize: 10, fontFamily: "'JetBrains Mono'" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: "0.75rem", paddingTop: "0.5rem", color: "#94a3b8" }}
        />
        <Area type="monotone" dataKey="CRITICAL" stroke="#fb923c" strokeWidth={2} fill="url(#gradCritical)" />
        <Area type="monotone" dataKey="ERROR"    stroke="#f43f5e" strokeWidth={2} fill="url(#gradError)" />
        <Area type="monotone" dataKey="WARN"     stroke="#fbbf24" strokeWidth={1.5} fill="url(#gradWarn)" />
        <Area type="monotone" dataKey="INFO"     stroke="#60a5fa" strokeWidth={1.5} fill="url(#gradInfo)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
