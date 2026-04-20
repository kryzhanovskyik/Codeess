"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Clock,
  Cpu,
  MoreHorizontal,
  PlayCircle,
  FolderOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import HighlightText from "./HighlightText";

interface ProjectCardProps {
  id: string;
  name: string;
  description?: string;
  moduleCount: number;
  lastRun?: string;
  status?: "idle" | "running" | "error" | "success";
  highlightIndices?: number[];
  onRenameClick?: () => void;
  onDeleteClick?: () => void;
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
  highlightIndices = [],
  onRenameClick,
  onDeleteClick,
}: ProjectCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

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
        <div className="relative" ref={menuRef}>
          <button
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-white/5"
            style={{ color: "var(--text-dim)" }}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen((v) => !v); }}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-full mt-1 z-50 min-w-32.5 rounded-lg py-1 shadow-xl"
              style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
            >
              {onRenameClick && (
                <button
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors hover:bg-white/5"
                  style={{ color: "var(--text)" }}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(false); onRenameClick(); }}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Rename
                </button>
              )}
              {onDeleteClick && (
                <button
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors hover:bg-white/5"
                  style={{ color: "var(--error)" }}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(false); onDeleteClick(); }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Name & description */}
      <h3
        className="font-semibold text-base mb-1 transition-colors group-hover:text-white"
        style={{ color: "var(--text)" }}
      >
        <HighlightText text={name} indices={highlightIndices} />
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
