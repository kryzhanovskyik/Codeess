"use client";

import { useState } from "react";
import { Blocks, ArrowRight, ChevronRight, Loader2 } from "lucide-react";
import { blocksToPython } from "@/app/lib/pythonCodeGen";
import type { Template } from "@/app/lib/templates";

const CATEGORY_COLORS: Record<string, { color: string; bg: string; border: string; label: string }> = {
  beginner:   { color: "#10b981", bg: "rgba(16,185,129,0.10)", border: "rgba(16,185,129,0.25)", label: "Beginner" },
  data:       { color: "#0ea5e9", bg: "rgba(14,165,233,0.10)", border: "rgba(14,165,233,0.25)", label: "Data" },
  automation: { color: "#f59e0b", bg: "rgba(245,158,11,0.10)", border: "rgba(245,158,11,0.25)", label: "Automation" },
  intermediate:{ color: "#a855f7", bg: "rgba(168,85,247,0.10)", border: "rgba(168,85,247,0.25)", label: "Intermediate" },
};

interface TemplateCardProps {
  template: Template;
  onUse: (template: Template) => void;
  loading?: boolean;
}

export default function TemplateCard({ template, onUse, loading }: TemplateCardProps) {
  const [showCode, setShowCode] = useState(false);
  const catStyle = CATEGORY_COLORS[template.category] ?? CATEGORY_COLORS["beginner"];
  const diffStyle = CATEGORY_COLORS[template.difficulty] ?? CATEGORY_COLORS["beginner"];
  const python = blocksToPython(template.blocks);

  return (
    <div
      className="rounded-xl border flex flex-col transition-all"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      {/* Header */}
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: catStyle.bg }}
          >
            <Blocks className="w-4.5 h-4.5" style={{ color: catStyle.color }} />
          </div>
          <div className="flex gap-1.5">
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: catStyle.bg, color: catStyle.color, border: `1px solid ${catStyle.border}` }}
            >
              {catStyle.label}
            </span>
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: diffStyle.bg, color: diffStyle.color, border: `1px solid ${diffStyle.border}` }}
            >
              {template.difficulty}
            </span>
          </div>
        </div>

        <h3 className="font-semibold text-sm mb-1" style={{ color: "var(--text)" }}>
          {template.title}
        </h3>
        <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
          {template.description}
        </p>
      </div>

      {/* Python preview toggle */}
      <button
        onClick={() => setShowCode((v) => !v)}
        className="flex items-center gap-1.5 mx-5 mb-3 text-xs transition-colors"
        style={{ color: "var(--text-dim)" }}
      >
        <ChevronRight
          className="w-3 h-3 transition-transform"
          style={{ transform: showCode ? "rotate(90deg)" : "rotate(0deg)" }}
        />
        {showCode ? "Hide" : "Show"} Python
      </button>

      {showCode && (
        <pre
          className="mx-4 mb-3 p-3 rounded-lg text-xs font-mono leading-relaxed overflow-x-auto max-h-48"
          style={{
            background: "var(--surface-elevated)",
            border: "1px solid var(--border)",
            color: "var(--text-muted)",
          }}
        >
          {python}
        </pre>
      )}

      {/* Footer */}
      <div className="mt-auto px-5 pb-5">
        <button
          onClick={() => onUse(template)}
          disabled={loading}
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-sm font-medium transition-all"
          style={{
            background: "var(--primary)",
            color: "#fff",
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <>
              Use Template
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
