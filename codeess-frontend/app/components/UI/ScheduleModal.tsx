"use client";

import { useState, useEffect } from "react";
import { X, Clock, Loader2, Trash2, ToggleLeft, ToggleRight, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { getSchedules, createSchedule, patchSchedule, deleteSchedule, listRuns } from "@/app/lib/api";
import type { ScheduledRunReadSchema, RunReadSchema } from "@/app/lib/types";

interface ScheduleModalProps {
  moduleId: string;
  moduleName: string;
  onClose: () => void;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function formatNext(dt: string | null | undefined): string {
  if (!dt) return "—";
  return new Date(dt).toLocaleString();
}

export default function ScheduleModal({ moduleId, moduleName, onClose }: ScheduleModalProps) {
  const [schedules, setSchedules] = useState<ScheduledRunReadSchema[]>([]);
  const [runs, setRuns] = useState<RunReadSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRun, setExpandedRun] = useState<string | null>(null);

  // New schedule form
  const [type, setType] = useState<"hourly" | "daily" | "weekly">("daily");
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const [weekday, setWeekday] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      const [sched, runsData] = await Promise.all([
        getSchedules(moduleId),
        listRuns(moduleId),
      ]);
      setSchedules(sched);
      setRuns(runsData.sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ));
    } catch {
      setError("Failed to load schedules.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      await createSchedule({
        module_id: moduleId,
        schedule_type: type,
        schedule_hour: type !== "hourly" ? hour : undefined,
        schedule_minute: minute,
        schedule_weekday: type === "weekly" ? weekday : undefined,
      });
      await load();
    } catch {
      setError("Failed to create schedule.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (s: ScheduledRunReadSchema) => {
    try {
      await patchSchedule(s.id, { is_active: !s.is_active });
      await load();
    } catch {
      setError("Failed to update schedule.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSchedule(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Failed to delete schedule.");
    }
  };

  const typeLabel = (s: ScheduledRunReadSchema) => {
    if (s.schedule_type === "hourly") return `Every hour at :${String(s.schedule_minute ?? 0).padStart(2, "0")}`;
    if (s.schedule_type === "daily") return `Daily at ${s.schedule_hour ?? 0}:${String(s.schedule_minute ?? 0).padStart(2, "0")}`;
    if (s.schedule_type === "weekly") return `${WEEKDAYS[s.schedule_weekday ?? 0]} at ${s.schedule_hour ?? 0}:${String(s.schedule_minute ?? 0).padStart(2, "0")}`;
    return s.schedule_type;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-6"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" style={{ color: "var(--primary)" }} />
            <h2 className="text-base font-bold" style={{ color: "var(--text)" }}>
              Scheduled Runs — {moduleName}
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded" style={{ color: "var(--text-dim)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p className="text-sm mb-4 px-3 py-2 rounded-lg" style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e" }}>
            {error}
          </p>
        )}

        {/* Existing schedules */}
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--text-dim)" }} />
          </div>
        ) : schedules.length === 0 ? (
          <p className="text-sm mb-5" style={{ color: "var(--text-dim)" }}>
            No schedules yet. Create one below.
          </p>
        ) : (
          <div className="space-y-2 mb-5">
            {schedules.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between p-3 rounded-lg"
                style={{
                  background: "var(--surface-elevated)",
                  border: `1px solid ${s.is_active ? "rgba(99,102,241,0.3)" : "var(--border)"}`,
                  opacity: s.is_active ? 1 : 0.6,
                }}
              >
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--text)" }}>{typeLabel(s)}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-dim)" }}>
                    Next: {formatNext(s.next_run_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggle(s)}
                    title={s.is_active ? "Pause" : "Resume"}
                    style={{ color: s.is_active ? "var(--primary)" : "var(--text-dim)" }}
                  >
                    {s.is_active
                      ? <ToggleRight className="w-5 h-5" />
                      : <ToggleLeft className="w-5 h-5" />
                    }
                  </button>
                  <button onClick={() => handleDelete(s.id)} style={{ color: "var(--error)" }}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Run history */}
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-dim)" }}>
            Run History
          </p>
          {!loading && runs.length === 0 && (
            <p className="text-sm" style={{ color: "var(--text-dim)" }}>No runs yet.</p>
          )}
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {runs.slice(0, 20).map((r) => {
              const isExpanded = expandedRun === r.id;
              const output = r.output_json?.output as string[] | string | undefined;
              const outputText = Array.isArray(output) ? output.join("\n") : (output ?? "");
              return (
                <div
                  key={r.id}
                  className="rounded-lg overflow-hidden"
                  style={{ border: "1px solid var(--border)", background: "var(--surface-elevated)" }}
                >
                  <button
                    className="w-full flex items-center justify-between px-3 py-2 text-left"
                    onClick={() => setExpandedRun(isExpanded ? null : r.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          background: r.status === "done" ? "#22c55e" : r.status === "failed" ? "#ef4444" : "#f59e0b",
                        }}
                      />
                      <span className="text-xs font-medium" style={{ color: "var(--text)" }}>
                        {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-dim)" }}>
                        {new Date(r.created_at).toLocaleString()}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: "var(--text-dim)" }}>{isExpanded ? "▲" : "▼"}</span>
                  </button>
                  {isExpanded && (
                    <div
                      className="px-3 pb-3 text-xs font-mono whitespace-pre-wrap"
                      style={{ color: r.errors ? "#ef4444" : "#22c55e", borderTop: "1px solid var(--border)" }}
                    >
                      {r.errors
                        ? <span className="block pt-2">{r.errors}</span>
                        : outputText
                          ? <span className="block pt-2">{outputText}</span>
                          : <span className="block pt-2 italic" style={{ color: "var(--text-dim)" }}>No output</span>
                      }
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Create new */}
        <div
          className="rounded-xl p-4 space-y-3"
          style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-dim)" }}>
            New Schedule
          </p>

          {/* Type */}
          <div className="flex gap-1.5">
            {(["hourly", "daily", "weekly"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
                style={{
                  background: type === t ? "var(--primary)" : "var(--surface)",
                  color: type === t ? "#fff" : "var(--text-muted)",
                  border: type === t ? "1px solid transparent" : "1px solid var(--border)",
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Time picker */}
          <div className="flex gap-2">
            {type !== "hourly" && (
              <div className="flex-1">
                <label className="text-xs" style={{ color: "var(--text-dim)" }}>Hour (0–23)</label>
                <div className="flex items-center mt-0.5 rounded-lg overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
                  <button
                    type="button"
                    onClick={() => setHour((h) => Math.max(0, h - 1))}
                    className="flex items-center justify-center w-8 h-8 flex-shrink-0 transition-colors hover:opacity-70"
                    style={{ color: "var(--text-dim)", borderRight: "1px solid var(--border)" }}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <span className="flex-1 text-center text-sm font-mono select-none" style={{ color: "var(--text)" }}>
                    {String(hour).padStart(2, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHour((h) => Math.min(23, h + 1))}
                    className="flex items-center justify-center w-8 h-8 flex-shrink-0 transition-colors hover:opacity-70"
                    style={{ color: "var(--text-dim)", borderLeft: "1px solid var(--border)" }}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
            <div className="flex-1">
              <label className="text-xs" style={{ color: "var(--text-dim)" }}>Minute (0–59)</label>
              <div className="flex items-center mt-0.5 rounded-lg overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
                <button
                  type="button"
                  onClick={() => setMinute((m) => Math.max(0, m - 1))}
                  className="flex items-center justify-center w-8 h-8 flex-shrink-0 transition-colors hover:opacity-70"
                  style={{ color: "var(--text-dim)", borderRight: "1px solid var(--border)" }}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <span className="flex-1 text-center text-sm font-mono select-none" style={{ color: "var(--text)" }}>
                  {String(minute).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={() => setMinute((m) => Math.min(59, m + 1))}
                  className="flex items-center justify-center w-8 h-8 flex-shrink-0 transition-colors hover:opacity-70"
                  style={{ color: "var(--text-dim)", borderLeft: "1px solid var(--border)" }}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {type === "weekly" && (
              <div className="flex-1">
                <label className="text-xs" style={{ color: "var(--text-dim)" }}>Weekday</label>
                <select
                  value={weekday}
                  onChange={(e) => setWeekday(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg text-sm outline-none mt-0.5"
                  style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
                >
                  {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </div>
            )}
          </div>

          <button
            onClick={handleCreate}
            disabled={creating}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all"
            style={{ background: "var(--primary)", opacity: creating ? 0.6 : 1 }}
          >
            {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Add Schedule
          </button>
        </div>
      </div>
    </div>
  );
}
