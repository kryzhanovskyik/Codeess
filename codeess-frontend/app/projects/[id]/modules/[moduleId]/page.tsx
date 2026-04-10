"use client";

import { useState, useEffect } from "react";
import Sidebar from "@/app/components/UI/Sidebar";
import ModuleEditor from "@/app/components/UI/ModuleEditor";
import { useParams } from "next/navigation";
import { getProject, getModule } from "@/app/lib/api";
import type { ASTProgram, ModuleReadSchema, ProjectReadSchema } from "@/app/lib/types";
import { Loader2, AlertCircle } from "lucide-react";

export default function ModuleEditorPage() {
  const { id, moduleId } = useParams<{ id: string; moduleId: string }>();
  const [module, setModule] = useState<ModuleReadSchema | null>(null);
  const [project, setProject] = useState<ProjectReadSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !moduleId) return;
    setLoading(true);
    Promise.all([getProject(id), getModule(id, moduleId)])
      .then(([proj, mod]) => {
        setProject(proj);
        setModule(mod);
      })
      .catch((err) => setError(err.message ?? "Failed to load module"))
      .finally(() => setLoading(false));
  }, [id, moduleId]);

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ background: "var(--bg)" }}
    >
      <Sidebar />

      <div
        className="flex flex-col flex-1 overflow-hidden"
        style={{ marginLeft: "var(--sidebar-width)" }}
      >
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--text-dim)" }} />
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <AlertCircle className="w-8 h-8" style={{ color: "var(--error)" }} />
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>{error}</p>
          </div>
        ) : module && project ? (
          <ModuleEditor
            moduleId={module.id}
            projectId={project.id}
            moduleName={module.name}
            projectName={project.title}
            initialAstJson={(module.ast_json as ASTProgram) ?? null}
          />
        ) : null}
      </div>
    </div>
  );
}
