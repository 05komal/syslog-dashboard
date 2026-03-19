"use client";

interface Props {
  value: number | string;
  label: string;
  sub?: string;
  accent?: string; // tailwind text-color class
  icon: React.ReactNode;
  glowColor?: string; // css color for box-shadow
}

export default function StatCard({ value, label, sub, accent = "text-white", icon, glowColor }: Props) {
  return (
    <div
      className="glass-card p-5 flex flex-col gap-3 hover:border-white/20 transition-colors"
      style={glowColor ? { boxShadow: `0 8px 40px ${glowColor}` } : undefined}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
          {icon}
        </div>
      </div>
      <div>
        <p className={`text-3xl font-bold tracking-tight ${accent}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          {value}
        </p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}
