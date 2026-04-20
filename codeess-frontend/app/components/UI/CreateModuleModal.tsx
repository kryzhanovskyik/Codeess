"use client";

import { useState, FormEvent } from "react";
import { X, Loader2 } from "lucide-react";
import { createModule } from "@/app/lib/api";

interface CreateModuleModalProps {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateModuleModal({ projectId, onClose, onCreated }: CreateModuleModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await createModule(projectId, { name, description: description.trim() || undefined });
      onCreated();
    } catch {
      setError("Failed to create module. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold" style={{ color: "var(--text)" }}>
            New module
          </h2>
          <button onClick={onClose} className="p-1 rounded transition-colors" style={{ color: "var(--text-dim)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p className="text-sm mb-4 px-3 py-2 rounded-lg" style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e" }}>
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>
              Module name <span style={{ color: "var(--error)" }}>*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              placeholder="main"
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none font-mono"
              style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)", color: "var(--text)" }}
            />
            <p className="text-xs mt-1.5" style={{ color: "var(--text-dim)" }}>
              Module names are used as Python identifiers. Use lowercase with underscores.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text-muted)" }}>
              Description <span style={{ color: "var(--text-dim)" }}>(optional)</span>
            </label>
            <textarea
              value={description}
              maxLength={500}
              rows={3}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this module do?"
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none resize-none"
              style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)", color: "var(--text)" }}
            />
            <p className="text-xs mt-1 text-right" style={{ color: "var(--text-dim)" }}>
              {description.length}/500
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm transition-colors"
              style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all"
              style={{ background: "var(--primary)", opacity: loading || !name.trim() ? 0.6 : 1 }}
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create module
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
