"use client";

import { useEffect, useRef } from "react";
import { Terminal, X, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import type { RunReadSchema } from "@/app/lib/types";

interface RunOutputProps {
  run: RunReadSchema | null;
  isRunning: boolean;
  onClose: () => void;
}

export default function RunOutput({ run, isRunning, onClose }: RunOutputProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever new output arrives
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [run?.output_json]);

  const lines: string[] = run?.output_json?.output ?? [];
  const status = run?.status;

  // errors may be JSON {"message": "...", "blockId": "..."} or plain string
  const errorMessage = (() => {
    if (!run?.errors) return null;
    try {
      const parsed = JSON.parse(run.errors);
      return parsed.message ?? run.errors;
    } catch {
      return run.errors;
    }
  })();

  return (
    <div
      className="flex flex-col"
      style={{
        height: "220px",
        background: "#0a0a0c",
        borderTop: "1px solid var(--border)",
        fontFamily: "'JetBrains Mono', 'Fira Code', ui-monospace, monospace",
      }}
    >
      {/* Header bar */}
      <div
        className="flex items-center justify-between px-4 py-2 shrink-0"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
          <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
            OUTPUT
          </span>
          {isRunning && (
            <span
              className="flex items-center gap-1 text-xs"
              style={{ color: "var(--accent)" }}
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              Running…
            </span>
          )}
          {status === "done" && !isRunning && (
            <span
              className="flex items-center gap-1 text-xs"
              style={{ color: "#10b981" }}
            >
              <CheckCircle className="w-3 h-3" />
              Done
            </span>
          )}
          {status === "failed" && (
            <span
              className="flex items-center gap-1 text-xs"
              style={{ color: "#f43f5e" }}
            >
              <AlertCircle className="w-3 h-3" />
              Failed
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded transition-colors"
          style={{ color: "var(--text-dim)" }}
          title="Close output"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Output body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 text-xs leading-relaxed">
        {isRunning && lines.length === 0 && (
          <span style={{ color: "var(--text-dim)" }}>Waiting for output…</span>
        )}

        {lines.map((line, i) => (
          <div key={i} style={{ color: "#e2e8f0" }}>
            {line}
          </div>
        ))}

        {errorMessage && (
          <div className="mt-2 p-2 rounded" style={{ background: "rgba(244,63,94,0.08)", color: "#f43f5e" }}>
            {errorMessage}
          </div>
        )}

        <div ref={endRef} />
      </div>
    </div>
  );
}
