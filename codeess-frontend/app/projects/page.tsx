"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/app/components/UI/AppLayout";
import ProjectCard from "@/app/components/UI/ProjectCard";
import CreateProjectModal from "@/app/components/UI/CreateProjectModal";
import { Plus, Search, SlidersHorizontal, FolderOpen, Loader2 } from "lucide-react";
import { getProjects, updateProject, deleteProject } from "@/app/lib/api";
import { fuzzyFilter } from "@/app/lib/fuzzy";
import type { ProjectReadSchema } from "@/app/lib/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectReadSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [renamingProject, setRenamingProject] = useState<ProjectReadSchema | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  async function handleRenameProject() {
    if (!renamingProject || !renameValue.trim()) return;
    await updateProject(renamingProject.id, { title: renameValue.trim() });
    setRenamingProject(null);
    load();
  }

  async function handleDeleteProject() {
    if (!deletingProjectId) return;
    setDeleteError(null);
    try {
      await deleteProject(deletingProjectId);
      setDeletingProjectId(null);
      load();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete project");
    }
  }

  const filtered = fuzzyFilter(projects, search, (p) => p.title);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Page header */}
        <div
          className="px-4 sm:px-8 py-5 sm:py-6 border-b"
          style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold truncate" style={{ color: "var(--text)" }}>
                Projects
              </h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
                {loading ? "Loading…" : `${projects.length} project${projects.length !== 1 ? "s" : ""}`}
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all btn-primary-glow"
              style={{ background: "var(--primary)" }}
            >
              <Plus className="w-4 h-4" />
              New Project
            </button>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-3 mt-5">
            <div
              className="flex items-center gap-2 flex-1 max-w-sm px-3 py-2 rounded-lg text-sm"
              style={{
                background: "var(--surface-elevated)",
                border: "1px solid var(--border)",
                color: "var(--text-muted)",
              }}
            >
              <Search className="w-4 h-4 shrink-0" />
              <input
                type="text"
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-transparent outline-none flex-1 placeholder:text-current text-sm"
                style={{ color: "var(--text)" }}
              />
            </div>
            <button
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
              style={{
                background: "var(--surface-elevated)",
                border: "1px solid var(--border)",
                color: "var(--text-muted)",
              }}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filter
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-8">
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--text-dim)" }} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: "var(--surface-elevated)" }}
              >
                <FolderOpen className="w-8 h-8" style={{ color: "var(--text-dim)" }} />
              </div>
              <h3 className="font-semibold mb-2" style={{ color: "var(--text)" }}>
                {search ? "No matching projects" : "No projects yet"}
              </h3>
              <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
                {search ? "Try a different search term" : "Create your first project to start building with blocks"}
              </p>
              {!search && (
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
                  style={{ background: "var(--primary)" }}
                >
                  <Plus className="w-4 h-4" />
                  New Project
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(({ item: project, indices }) => (
                <ProjectCard
                  key={project.id}
                  id={project.id}
                  name={project.title}
                  description={project.description}
                  moduleCount={project.modules?.length ?? 0}
                  highlightIndices={indices}
                  onRenameClick={() => { setRenameValue(project.title); setRenamingProject(project); }}
                  onDeleteClick={() => setDeletingProjectId(project.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateProjectModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); load(); }}
        />
      )}

      {/* Rename Project Modal */}
      {renamingProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setRenamingProject(null)}
        >
          <div
            className="w-96 rounded-xl p-6"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold mb-4" style={{ color: "var(--text)" }}>Rename Project</h2>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm outline-none mb-4"
              style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
              onKeyDown={(e) => { if (e.key === "Enter") handleRenameProject(); if (e.key === "Escape") setRenamingProject(null); }}
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRenamingProject(null)}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleRenameProject}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white"
                style={{ background: "var(--primary)" }}
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Project Confirm */}
      {deletingProjectId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setDeletingProjectId(null)}
        >
          <div
            className="w-96 rounded-xl p-6"
            style={{ background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold mb-2" style={{ color: "var(--text)" }}>Delete Project</h2>
            <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
              This will permanently delete the project and all its modules. This action cannot be undone.
            </p>
            {deleteError && (
              <p className="text-xs mb-4 px-3 py-2 rounded-lg" style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e", border: "1px solid rgba(244,63,94,0.2)" }}>
                {deleteError}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setDeletingProjectId(null); setDeleteError(null); }}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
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
