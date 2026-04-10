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
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getProject } from "@/app/lib/api";
import type { ProjectReadSchema } from "@/app/lib/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<ProjectReadSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    getProject(id)
      .then(setProject)
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const modules = project?.modules ?? [];

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Page header */}
        <div
          className="px-8 py-6 border-b"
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

              <div className="flex items-center gap-2">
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

        {/* Modules grid */}
        {!loading && (
          <div className="p-8">
            <h2 className="text-sm font-medium mb-4" style={{ color: "var(--text-muted)" }}>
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
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {modules.map((mod) => (
                  <ModuleCard
                    key={mod.id}
                    projectId={id}
                    moduleId={mod.id}
                    name={mod.name}
                    blockCount={0}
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
    </AppLayout>
  );
}
