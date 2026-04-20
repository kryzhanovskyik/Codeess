"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/app/components/UI/AppLayout";
import ModuleCard from "@/app/components/UI/ModuleCard";
import CreateModuleModal from "@/app/components/UI/CreateModuleModal";
import {
  Plus,
  ChevronRight,
  Blocks,
  PlayCircle,
  Settings,
  ArrowLeft,
  Loader2,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProject, patchModule, deleteModule } from "@/app/lib/api";
import { countASTBlocks } from "@/app/lib/blockStats";
import { fuzzyFilter } from "@/app/lib/fuzzy";
import type { ProjectReadSchema } from "@/app/lib/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<ProjectReadSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState("");
  const [renamingMod, setRenamingMod] = useState<{ id: string; name: string } | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingModId, setDeletingModId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = () => {
    if (!id) return;
    setLoading(true);
    getProject(id)
      .then(setProject)
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  async function handleRenameModule() {
    if (!renamingMod || !renameValue.trim()) return;
    await patchModule(renamingMod.id, { name: renameValue.trim() });
    setRenamingMod(null);
    load();
  }

  async function handleDeleteModule() {
    if (!deletingModId) return;
    setDeleteError(null);
    try {
      await deleteModule(deletingModId);
      setDeletingModId(null);
      load();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete module");
    }
  }

  const modules = project?.modules ?? [];
  const filteredModules = fuzzyFilter(modules, search, (m) => m.name);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Page header */}
        <div
          className="px-4 sm:px-8 py-5 sm:py-6 border-b"
          style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
        >
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm mb-4" style={{ color: "var(--text-muted)" }}>
            <Link href="/projects" className="flex items-center gap-1 hover:text-white transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              Projects
            </Link>
            <ChevronRight className="w-3.5 h-3.5" style={{ color: "var(--text-dim)" }} />
            <span style={{ color: "var(--text)" }}>
              {loading ? "Loading…" : (project?.title ?? id)}
            </span>
          </div>

          {loading ? (
            <div className="flex items-center gap-3 py-4">
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: "var(--text-dim)" }} />
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>Loading project…</span>
            </div>
          ) : (
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>
                  {project?.title ?? id}
                </h1>
                {project?.description && (
                  <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                    {project.description}
                  </p>
                )}
                <div className="flex items-center gap-4 mt-3 text-xs" style={{ color: "var(--text-dim)" }}>
                  <span className="flex items-center gap-1">
                    <Blocks className="w-3.5 h-3.5" />
                    {modules.length} module{modules.length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap mt-1 sm:mt-0">
                <button
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
                  style={{
                    background: "var(--surface-elevated)",
                    border: "1px solid var(--border)",
                    color: "var(--text-muted)",
                  }}
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all btn-primary-glow"
                  style={{ background: "var(--primary)" }}
                >
                  <Plus className="w-4 h-4" />
                  New Module
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Module search bar */}
        {!loading && modules.length > 0 && (
          <div
            className="px-4 sm:px-8 py-3 border-b"
            style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
          >
            <div
              className="flex items-center gap-2 max-w-sm px-3 py-2 rounded-lg text-sm"
              style={{
                background: "var(--surface-elevated)",
                border: "1px solid var(--border)",
                color: "var(--text-muted)",
              }}
            >
              <Search className="w-4 h-4 shrink-0" />
              <input
                type="text"
                placeholder="Search modules…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none flex-1 placeholder:text-current text-sm"
                style={{ color: "var(--text)" }}
              />
            </div>
          </div>
        )}

        {/* Modules grid */}
        {!loading && (
          <div className="p-4 sm:p-8">
            <h2 className="text-xs sm:text-sm font-medium mb-4" style={{ color: "var(--text-muted)" }}>
              MODULES
            </h2>

            {modules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: "var(--surface-elevated)" }}
                >
                  <Blocks className="w-8 h-8" style={{ color: "var(--text-dim)" }} />
                </div>
                <h3 className="font-semibold mb-2" style={{ color: "var(--text)" }}>
                  No modules yet
                </h3>
                <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
                  Create a module to start building with visual blocks
                </p>
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
                  style={{ background: "var(--primary)" }}
                >
                  <Plus className="w-4 h-4" />
                  New Module
                </button>
              </div>
            ) : filteredModules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24">
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  No modules match &ldquo;{search}&rdquo;
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredModules.map(({ item: mod, indices }) => (
                  <ModuleCard
                    key={mod.id}
                    projectId={id}
                    moduleId={mod.id}
                    name={mod.name}
                    description={mod.description ?? undefined}
                    blockStats={countASTBlocks(mod.ast_json)}
                    highlightIndices={indices}
                    onRenameClick={() => { setRenameValue(mod.name); setRenamingMod({ id: mod.id, name: mod.name }); }}
                    onDeleteClick={() => setDeletingModId(mod.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showCreate && id && (
        <CreateModuleModal
          projectId={id}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); }}
        />
      )}

      {/* Rename Module Modal */}
      {renamingMod && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setRenamingMod(null)}
        >
          <div
            className="w-96 rounded-xl p-6"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold mb-4" style={{ color: "var(--text)" }}>Rename Module</h2>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm outline-none mb-4"
              style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
              onKeyDown={(e) => { if (e.key === "Enter") handleRenameModule(); if (e.key === "Escape") setRenamingMod(null); }}
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRenamingMod(null)}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleRenameModule}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: "var(--primary)" }}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Module Confirm */}
      {deletingModId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setDeletingModId(null)}
        >
          <div
            className="w-96 rounded-xl p-6"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold mb-2" style={{ color: "var(--text)" }}>Delete Module</h2>
            <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
              This will permanently delete the module and all its blocks. This action cannot be undone.
            </p>
            {deleteError && (
              <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e", border: "1px solid rgba(244,63,94,0.2)" }}>
                {deleteError}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setDeletingModId(null); setDeleteError(null); }}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteModule}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: "var(--error)" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
