"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/app/components/UI/AppLayout";
import ProjectCard from "@/app/components/UI/ProjectCard";
import CreateProjectModal from "@/app/components/UI/CreateProjectModal";
import { Plus, Search, SlidersHorizontal, FolderOpen, Loader2 } from "lucide-react";
import { getProjects } from "@/app/lib/api";
import type { ProjectReadSchema } from "@/app/lib/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectReadSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const load = () => {
    setLoading(true);
    getProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Page header */}
        <div
          className="px-8 py-6 border-b"
          style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>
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
        <div className="p-8">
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
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  id={project.id}
                  name={project.title}
                  description={project.description}
                  moduleCount={project.modules?.length ?? 0}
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
    </AppLayout>
  );
}
