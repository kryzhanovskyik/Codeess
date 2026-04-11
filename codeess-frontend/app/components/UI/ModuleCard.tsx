"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Blocks,
  Clock,
  MoreHorizontal,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import type { BlockCategoryStat } from "@/app/lib/blockStats";
import { totalBlocks } from "@/app/lib/blockStats";
import HighlightText from "./HighlightText";

interface ModuleCardProps {
  projectId: string;
  moduleId: string;
  name: string;
  description?: string;
  blockStats: BlockCategoryStat[];
  lastRun?: string;
  status?: "idle" | "running" | "success" | "error";
  highlightIndices?: number[];
  onRenameClick?: () => void;
  onDeleteClick?: () => void;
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
  blockStats,
  lastRun,
  status = "idle",
  highlightIndices = [],
  onRenameClick,
  onDeleteClick,
}: ModuleCardProps) {
  const { color, label, Icon } = statusConfig[status];
  const total = totalBlocks(blockStats);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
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
        className="flex items-center justify-between pt-3 mt-4 border-t text-xs"
        style={{ borderColor: "var(--border-subtle)", color: "var(--text-dim)" }}
      >
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1">
            <Blocks className="w-3.5 h-3.5" />
            {total} block{total !== 1 ? "s" : ""}
          </span>
          {/* Compact bar next to block count */}
          {total > 0 && (
            <div className="flex items-center gap-0.5 h-1.5 w-36">
              {blockStats.map((cat) => (
                <div
                  key={cat.label}
                  className="relative"
                  style={{ flexGrow: cat.count, height: "100%" }}
                  onMouseEnter={() => setHoveredCat(cat.label)}
                  onMouseLeave={() => setHoveredCat(null)}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: cat.color,
                      borderRadius: "9999px",
                      opacity: hoveredCat && hoveredCat !== cat.label ? 0.3 : 1,
                      transition: "opacity 0.15s",
                    }}
                  />
                  {/* Tooltip */}
                  {hoveredCat === cat.label && (
                    <div
                      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 rounded text-xs whitespace-nowrap pointer-events-none z-10"
                      style={{
                        background: "var(--surface-elevated)",
                        border: "1px solid var(--border)",
                        color: "var(--text)",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                      }}
                    >
                      <span style={{ color: cat.color }}>●</span>{" "}
                      {cat.label}{" "}
                      <span style={{ color: "var(--text-muted)" }}>{cat.count}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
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
