"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface Props {
  sources: { name: string; count: number }[];
}

const COLORS = ["#818cf8", "#a78bfa", "#c084fc", "#e879f9", "#f472b6", "#fb7185"];

export default function SourceBarChart({ sources }: Props) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={sources} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: "#64748b", fontSize: 10, fontFamily: "'JetBrains Mono'" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono'" }}
          axisLine={false}
          tickLine={false}
          width={100}
        />
        <Tooltip
          contentStyle={{
            background: "rgba(10,10,46,0.9)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "0.75rem",
            fontSize: "0.8rem",
            fontFamily: "'JetBrains Mono'",
            color: "#e2e8f0",
          }}
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
        />
        <Bar dataKey="count" radius={[0, 6, 6, 0]}>
          {sources.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
