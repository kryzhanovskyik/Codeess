"use client";

import Link from "next/link";
import {
  Blocks,
  Clock,
  MoreHorizontal,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";

interface ModuleCardProps {
  projectId: string;
  moduleId: string;
  name: string;
  description?: string;
  blockCount: number;
  lastRun?: string;
  status?: "idle" | "running" | "success" | "error";
}

const statusConfig = {
  idle: { color: "var(--text-dim)", label: "Idle", Icon: PlayCircle },
  running: { color: "var(--accent)", label: "Running", Icon: Loader2 },
  success: { color: "var(--success)", label: "Success", Icon: CheckCircle2 },
  error: { color: "var(--error)", label: "Error", Icon: XCircle },
};

export default function ModuleCard({
  projectId,
  moduleId,
  name,
  description,
  blockCount,
  lastRun,
  status = "idle",
}: ModuleCardProps) {
  const { color, label, Icon } = statusConfig[status];

  return (
    <Link
      href={`/projects/${projectId}/modules/${moduleId}`}
      className="group block p-5 rounded-xl border transition-all"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ background: "rgba(6,182,212,0.10)" }}
        >
          <Blocks className="w-5 h-5" style={{ color: "var(--accent)" }} />
        </div>
        <button
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg"
          style={{ color: "var(--text-dim)" }}
          onClick={(e) => e.preventDefault()}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Name & description */}
      <h3
        className="font-semibold text-base mb-1 transition-colors group-hover:text-white"
        style={{ color: "var(--text)" }}
      >
        {name}
      </h3>
      {description && (
        <p
          className="text-sm leading-relaxed mb-4 line-clamp-2"
          style={{ color: "var(--text-muted)" }}
        >
          {description}
        </p>
      )}

      {/* Footer stats */}
      <div
        className="flex items-center justify-between pt-3 mt-3 border-t text-xs"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-dim)" }}
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Blocks className="w-3.5 h-3.5" />
            {blockCount} block{blockCount !== 1 ? "s" : ""}
          </span>
          {lastRun && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {lastRun}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1.5" style={{ color }}>
          <Icon className="w-3.5 h-3.5" />
          {label}
        </span>
      </div>
    </Link>
  );
}
