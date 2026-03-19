"use client";

import type { LogEntry } from "@/app/api/syslog/route";
import { useEffect, useRef } from "react";

interface Props {
  logs: LogEntry[];
}

const LEVEL_STYLES: Record<LogEntry["level"], { bg: string; text: string; dot: string }> = {
  CRITICAL: { bg: "bg-orange-500/15", text: "text-orange-400", dot: "bg-orange-400" },
  ERROR:    { bg: "bg-rose-500/15",   text: "text-rose-400",   dot: "bg-rose-400"   },
  WARN:     { bg: "bg-amber-500/15",  text: "text-amber-400",  dot: "bg-amber-400"  },
  INFO:     { bg: "bg-blue-500/10",   text: "text-blue-400",   dot: "bg-blue-400"   },
  DEBUG:    { bg: "bg-slate-500/10",  text: "text-slate-400",  dot: "bg-slate-500"  },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function LogStream({ logs }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the newest log
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="flex flex-col gap-1.5 h-full overflow-y-auto pr-1" style={{ maxHeight: "340px" }}>
      {logs.map((log, i) => {
        const style = LEVEL_STYLES[log.level];
        return (
          <div
            key={log.id}
            className={`log-line-new flex items-start gap-3 px-3 py-2 rounded-lg border border-white/5 hover:border-white/10 transition-colors cursor-default`}
            style={{
              background: "rgba(255,255,255,0.03)",
              animationDelay: `${Math.min(i * 15, 200)}ms`,
            }}
          >
            {/* Level badge */}
            <div className="flex-shrink-0 flex items-center gap-1.5 mt-0.5">
              <div className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${style.bg} ${style.text}`}
                style={{ minWidth: "52px", textAlign: "center", letterSpacing: "0.06em" }}
              >
                {log.level}
              </span>
            </div>
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[10px] font-mono text-slate-500">{formatTime(log.timestamp)}</span>
                <span className="text-[10px] font-mono text-indigo-400 truncate">{log.source}</span>
              </div>
              <p className="text-xs text-slate-300 truncate font-mono">{log.message}</p>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
