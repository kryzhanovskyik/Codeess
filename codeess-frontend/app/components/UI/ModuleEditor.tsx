"use client";

import { useState, useCallback, useEffect } from "react";
import { Save, Play, Loader2, CheckCircle, AlertCircle, X, Undo2, Redo2, Code2, Calendar } from "lucide-react";
import ScheduleModal from "./ScheduleModal";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BlockCanvas from "./BlockCanvas";
import RunOutput from "./RunOutput";
import { blocksToAST } from "@/app/lib/astGenerator";
import { astToBlocks } from "@/app/lib/astToBlocks";
import { patchModule, createRun, pollRun } from "@/app/lib/api";
import { useUndoRedo } from "@/app/lib/useUndoRedo";
import { blocksToPython } from "@/app/lib/pythonCodeGen";
import type { BlockData } from "./BlockNode";
import type { ASTProgram, RunReadSchema } from "@/app/lib/types";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface InputPrompt {
  name: string;
  prompt: string;
}

function collectInputBlocks(blocks: BlockData[]): InputPrompt[] {
  const result: InputPrompt[] = [];
  for (const b of blocks) {
    if (b.type === "variable_input") {
      result.push({ name: b.fields.name || "user_input", prompt: b.fields.prompt || "Enter a value: " });
    }
    if (b.children) result.push(...collectInputBlocks(b.children));
  }
  return result;
}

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
  const router = useRouter();
  const initialBlocks: BlockData[] = initialAstJson ? astToBlocks(initialAstJson) : [];
  const { current: blocks, push: pushHistory, undo, redo, canUndo, canRedo } = useUndoRedo<BlockData[]>(initialBlocks);

  // Wrap setBlocks: push to history so undo/redo snapshots are recorded
  const setBlocks = useCallback((updater: BlockData[] | ((prev: BlockData[]) => BlockData[])) => {
    const next = typeof updater === "function" ? updater(blocks) : updater;
    pushHistory(next);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, pushHistory]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [run, setRun] = useState<RunReadSchema | null>(null);
  const [showOutput, setShowOutput] = useState(false);
  const [showPython, setShowPython] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);

  // Error highlight
  const [errorBlockId, setErrorBlockId] = useState<string | null>(null);

  // Parse blockId from run errors whenever run changes
  useEffect(() => {
    if (!run) { setErrorBlockId(null); return; }
    if (run.status === "failed" && run.errors) {
      try {
        const parsed = JSON.parse(run.errors);
        setErrorBlockId(parsed.blockId ?? null);
      } catch {
        setErrorBlockId(null);
      }
    } else {
      setErrorBlockId(null);
    }
  }, [run]);

  // Input dialog state
  const [showInputDialog, setShowInputDialog] = useState(false);
  const [inputPrompts, setInputPrompts] = useState<InputPrompt[]>([]);
  const [inputValues, setInputValues] = useState<string[]>([]);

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
      router.refresh();
    } catch {
      setSaveStatus("error");
    }
  }, [blocks, moduleId, router]);

  const executeRun = useCallback(async (inputs: string[]) => {
    setErrorBlockId(null);
    setIsRunning(true);
    setShowOutput(true);
    setRun(null);
    try {
      const { run: newRun } = await createRun(moduleId, { inputs });
      setRun(newRun);
      const finalRun = await pollRun(moduleId, newRun.id, (partial) => setRun(partial));
      setRun(finalRun);
    } catch {
      // keep whatever partial run we have
    } finally {
      setIsRunning(false);
    }
  }, [moduleId]);

  const handleRun = useCallback(async () => {
    // Save first so the backend runs the latest code
    setSaveStatus("saving");
    try {
      const ast = blocksToAST(blocks);
      await patchModule(moduleId, { ast_json: ast });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
      return;
    }

    const prompts = collectInputBlocks(blocks);
    if (prompts.length > 0) {
      setInputPrompts(prompts);
      setInputValues(prompts.map(() => ""));
      setShowInputDialog(true);
    } else {
      await executeRun([]);
    }
  }, [blocks, moduleId, executeRun]);

  const handleInputSubmit = useCallback(async () => {
    setShowInputDialog(false);
    await executeRun(inputValues);
  }, [inputValues, executeRun]);

  // Keyboard shortcuts: Ctrl+S, Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "s") { e.preventDefault(); handleSave(); return; }
      if (e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if ((e.key === "z" && e.shiftKey) || e.key === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, undo, redo]);

  return (
    <>
    <div className="flex flex-col" style={{ height: "100%", overflow: "hidden" }}>
      {/* Input dialog */}
      {showInputDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.6)" }}
        >
          <div
            className="rounded-xl p-6 flex flex-col gap-4"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              minWidth: 360,
              maxWidth: 480,
              width: "90%",
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                Program Inputs
              </h2>
              <button
                onClick={() => setShowInputDialog(false)}
                className="p-1 rounded transition-colors"
                style={{ color: "var(--text-dim)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Your program uses <code style={{ color: "var(--primary)" }}>input()</code>. Provide values below — they will be fed in order.
            </p>
            <div className="flex flex-col gap-3">
              {inputPrompts.map((ip, i) => (
                <div key={i}>
                  <label
                    className="block text-xs font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span style={{ color: "var(--primary)" }}>{ip.name}</span>
                    {" — "}{ip.prompt}
                  </label>
                  <input
                    type="text"
                    autoFocus={i === 0}
                    value={inputValues[i] ?? ""}
                    onChange={(e) => {
                      const next = [...inputValues];
                      next[i] = e.target.value;
                      setInputValues(next);
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter") handleInputSubmit(); }}
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono outline-none"
                    style={{
                      background: "var(--surface-elevated)",
                      border: "1px solid var(--border)",
                      color: "var(--text)",
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-1">
              <button
                onClick={() => setShowInputDialog(false)}
                className="px-3 py-1.5 rounded-lg text-sm"
                style={{ color: "var(--text-muted)", background: "var(--surface-elevated)", border: "1px solid var(--border)" }}
              >
                Cancel
              </button>
              <button
                onClick={handleInputSubmit}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
                style={{ background: "var(--primary)", color: "#fff" }}
              >
                <Play className="w-3.5 h-3.5" />
                Run
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top toolbar */}
      <div
        className="flex items-center justify-between px-2 sm:px-4 py-2 shrink-0 gap-2"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          height: "52px",
          minWidth: 0,
        }}
      >
        {/* Breadcrumb — hidden on very small screens */}
        <div className="hidden sm:flex items-center gap-2 text-sm shrink-0" style={{ color: "var(--text-muted)" }}>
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

        {/* Actions — scrollable on mobile */}
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 ml-auto" style={{ scrollbarWidth: "none" }}>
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
            onClick={undo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              opacity: canUndo ? 1 : 0.35,
              cursor: canUndo ? "pointer" : "default",
            }}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={redo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              opacity: canRedo ? 1 : 0.35,
              cursor: canRedo ? "pointer" : "default",
            }}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowSchedule(true)}
            title="Scheduled runs"
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
            }}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Schedule</span>
          </button>

          <button
            onClick={() => setShowPython((v) => !v)}
            title="Toggle Python preview"
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
            style={{
              background: showPython ? "rgba(99,102,241,0.15)" : "var(--surface-elevated)",
              border: showPython ? "1px solid rgba(99,102,241,0.4)" : "1px solid var(--border)",
              color: showPython ? "var(--primary)" : "var(--text-muted)",
            }}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Python</span>
          </button>

          <button
            onClick={handleSave}
            disabled={saveStatus === "saving"}
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
            style={{
              background: "var(--surface-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-muted)",
              opacity: saveStatus === "saving" ? 0.5 : 1,
            }}
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning || saveStatus === "saving"}
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-sm font-medium transition-all shrink-0"
            style={{
              background: isRunning ? "rgba(99,102,241,0.3)" : "var(--primary)",
              color: "#fff",
              opacity: isRunning ? 0.7 : 1,
            }}
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden sm:inline">Running…</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Run</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Canvas + output + python panel */}
      <div className="flex-1 flex overflow-hidden">
        {/* Python preview panel */}
        {showPython && (
          <div
            className="flex flex-col shrink-0 border-r overflow-hidden"
            style={{
              width: "min(380px, 50vw)",
              background: "var(--surface)",
              borderColor: "var(--border)",
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-2.5 border-b shrink-0"
              style={{ borderColor: "var(--border)", background: "var(--surface-elevated)" }}
            >
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Python Preview
              </span>
              <button
                onClick={() => setShowPython(false)}
                className="p-1 rounded transition-colors"
                style={{ color: "var(--text-dim)" }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <pre
              className="flex-1 overflow-auto p-4 text-xs font-mono leading-relaxed"
              style={{ color: "var(--text)", background: "var(--surface)" }}
            >
              {blocksToPython(blocks)}
            </pre>
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-hidden">
            <BlockCanvas blocks={blocks} onBlocksChange={setBlocks} errorBlockId={errorBlockId} />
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
    </div>

    {showSchedule && (
      <ScheduleModal
        moduleId={moduleId}
        moduleName={moduleName}
        onClose={() => setShowSchedule(false)}
      />
    )}
    </>
  );
}
