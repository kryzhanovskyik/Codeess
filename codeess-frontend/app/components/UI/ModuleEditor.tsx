"use client";

import { useState, useCallback, useEffect } from "react";
import { Save, Play, ChevronLeft, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import BlockCanvas from "./BlockCanvas";
import RunOutput from "./RunOutput";
import { blocksToAST } from "@/app/lib/astGenerator";
import { astToBlocks } from "@/app/lib/astToBlocks";
import { patchModule, createRun, pollRun } from "@/app/lib/api";
import type { BlockData } from "./BlockNode";
import type { ASTProgram, RunReadSchema } from "@/app/lib/types";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface ModuleEditorProps {
  moduleId: string;
  projectId: string;
  moduleName: string;
  projectName: string;
  initialAstJson: ASTProgram | null;
}

export default function ModuleEditor({
  moduleId,
  projectId,
  moduleName,
  projectName,
  initialAstJson,
}: ModuleEditorProps) {
  const [blocks, setBlocks] = useState<BlockData[]>(() =>
    initialAstJson ? astToBlocks(initialAstJson) : []
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [run, setRun] = useState<RunReadSchema | null>(null);
  const [showOutput, setShowOutput] = useState(false);

  // Reset save status badge after 3 s
  useEffect(() => {
    if (saveStatus === "saved" || saveStatus === "error") {
      const t = setTimeout(() => setSaveStatus("idle"), 3000);
      return () => clearTimeout(t);
    }
  }, [saveStatus]);

  const handleSave = useCallback(async () => {
    setSaveStatus("saving");
    try {
      const ast = blocksToAST(blocks);
      await patchModule(moduleId, { ast_json: ast });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [blocks, moduleId]);

  const handleRun = useCallback(async () => {
    // Save first so the backend runs the latest code
    setSaveStatus("saving");
    let ast: ASTProgram;
    try {
      ast = blocksToAST(blocks);
      await patchModule(moduleId, { ast_json: ast });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
      return;
    }

    setIsRunning(true);
    setShowOutput(true);
    setRun(null);

    try {
      const { run: newRun } = await createRun(moduleId, {});
      setRun(newRun);

      const finalRun = await pollRun(moduleId, newRun.id, (partial) => {
        setRun(partial);
      });
      setRun(finalRun);
    } catch {
      // poll or createRun failed — keep whatever partial run we have
    } finally {
      setIsRunning(false);
    }
  }, [blocks, moduleId]);

  // Keyboard shortcut: Ctrl/Cmd+S to save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

  return (
    <div className="flex flex-col" style={{ height: "100%", overflow: "hidden" }}>
      {/* Top toolbar */}
      <div
        className="flex items-center justify-between px-4 py-2 shrink-0"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          height: "52px",
        }}
      >
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
          <Link
            href="/projects"
            className="hover:text-white transition-colors"
          >
            Projects
          </Link>
          <span>/</span>
          <Link
            href={`/projects/${projectId}`}
            className="hover:text-white transition-colors"
          >
            {projectName}
          </Link>
          <span>/</span>
          <span style={{ color: "var(--text)" }}>{moduleName}</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Save status indicator */}
          {saveStatus === "saving" && (
            <span className="flex items-center gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="w-3 h-3 animate-spin" />
              Saving…
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="flex items-center gap-1 text-xs" style={{ color: "#10b981" }}>
              <CheckCircle className="w-3 h-3" />
              Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span className="flex items-center gap-1 text-xs" style={{ color: "#f43f5e" }}>
              <AlertCircle className="w-3 h-3" />
              Save failed
            </span>
          )}

          <button
            onClick={handleSave}
            disabled={saveStatus === "saving"}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              opacity: saveStatus === "saving" ? 0.5 : 1,
            }}
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning || saveStatus === "saving"}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{
              background: isRunning ? "rgba(99,102,241,0.3)" : "var(--primary)",
              color: "#fff",
              opacity: isRunning ? 0.7 : 1,
            }}
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running…
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Run
              </>
            )}
          </button>
        </div>
      </div>

      {/* Canvas + output */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <BlockCanvas blocks={blocks} onBlocksChange={setBlocks} />
        </div>

        {showOutput && (
          <RunOutput
            run={run}
            isRunning={isRunning}
            onClose={() => setShowOutput(false)}
          />
        )}
      </div>
    </div>
  );
}
