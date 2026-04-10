"use client";

import Link from "next/link";
import {
  Clock,
  Cpu,
  MoreHorizontal,
  PlayCircle,
  FolderOpen,
} from "lucide-react";

interface ProjectCardProps {
  id: string;
  name: string;
  description?: string;
  moduleCount: number;
  lastRun?: string;
  status?: "idle" | "running" | "error" | "success";
}

const statusColors = {
  idle: "var(--text-dim)",
  running: "var(--success)",
  error: "var(--error)",
  success: "var(--success)",
};

const statusLabels = {
  idle: "Idle",
  running: "Running",
  error: "Error",
  success: "Success",
};

export default function ProjectCard({
  id,
  name,
  description,
  moduleCount,
  lastRun,
  status = "idle",
}: ProjectCardProps) {
  return (
    <Link
      href={`/projects/${id}`}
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
          style={{ background: "rgba(99,102,241,0.12)" }}
        >
          <FolderOpen className="w-5 h-5" style={{ color: "var(--primary)" }} />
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
            <Cpu className="w-3.5 h-3.5" />
            {moduleCount} module{moduleCount !== 1 ? "s" : ""}
          </span>
          {lastRun && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {lastRun}
            </span>
          )}
        </div>
        <span className="flex items-center gap-1.5" style={{ color: statusColors[status] }}>
          <PlayCircle className="w-3.5 h-3.5" />
          {statusLabels[status]}
        </span>
      </div>
    </Link>
  );
}
