"use client";

import { useState, useEffect } from "react";
import { X, Clock, Loader2, Trash2, ToggleLeft, ToggleRight, Plus } from "lucide-react";
import { getSchedules, createSchedule, patchSchedule, deleteSchedule } from "@/app/lib/api";
import type { ScheduledRunReadSchema } from "@/app/lib/types";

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
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New schedule form
  const [type, setType] = useState<"hourly" | "daily" | "weekly">("daily");
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const [weekday, setWeekday] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      setSchedules(await getSchedules(moduleId));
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
                <input
                  type="number" min={0} max={23} value={hour}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg text-sm outline-none mt-0.5"
                  style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
                />
              </div>
            )}
            <div className="flex-1">
              <label className="text-xs" style={{ color: "var(--text-dim)" }}>Minute (0–59)</label>
              <input
                type="number" min={0} max={59} value={minute}
                onChange={(e) => setMinute(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg text-sm outline-none mt-0.5"
                style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
              />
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
