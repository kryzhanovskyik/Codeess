"use client";

import { useState } from "react";
import {
  Code2,
  Repeat2,
  GitBranch,
  FunctionSquare,
  Box,
  Terminal,
  ChevronDown,
  ChevronRight,
  Trash2,
  GripVertical,
  X,
} from "lucide-react";

export type BlockType =
  | "variable_assign"
  | "variable_input"
  | "for_range"
  | "for_list"
  | "while_loop"
  | "if"
  | "elif"
  | "else"
  | "def_function"
  | "call_function"
  | "return"
  | "class_def"
  | "method_def"
  | "init"
  | "print"
  | "print_f"
  | "print_var"
  | "comment"
  | "instantiate"
  | "call_method"
  | "import_module"
  | "variable_increment"
  | "json_parse"
  | "json_stringify"
  | "csv_parse"
  | "http_get"
  | "http_post"
  | "break"
  | "continue";

export interface BlockData {
  id: string;
  type: BlockType;
  indent: number;
  collapsed?: boolean;
  fields: Record<string, string>;
  children?: BlockData[];
}

interface BlockNodeProps {
  block: BlockData;
  onSelect: (id: string) => void;
  selectedId?: string;
  onDelete: (id: string) => void;
  onToggleCollapse: (id: string) => void;
  /** Called when a block type is dropped onto this node's children zone */
  onAddChild: (parentId: string, blockType: BlockType) => void;
  // Drag-to-reorder
  draggingId?: string | null;
  dropTarget?: { id: string; pos: "before" | "after" } | null;
  onBlockDragStart: (id: string) => void;
  onBlockDragOver: (id: string, pos: "before" | "after") => void;
  onBlockDrop: () => void;
  onBlockDragEnd: () => void;
  // Palette insert
  onPaletteInsert: (targetId: string, pos: "before" | "after", blockType: BlockType) => void;
  // Error highlight
  errorBlockId?: string | null;
}

const BLOCK_META: Record<string, {
  color: string;
  bg: string;
  border: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  renderContent: (fields: Record<string, string>) => React.ReactNode;
}> = {
  variable_assign: {
    color: "#f59e0b", bg: "rgba(245,158,11,0.06)", border: "rgba(245,158,11,0.2)",
    icon: Code2, label: "Variable",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.name || "x"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#22c55e" }}>{f.value || "0"}</span>
      </span>
    ),
  },
  variable_input: {
    color: "#f59e0b", bg: "rgba(245,158,11,0.06)", border: "rgba(245,158,11,0.2)",
    icon: Code2, label: "Input",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.name || "value"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#a855f7" }}>input</span>
        <span>(</span>
        <span style={{ color: "#22c55e" }}>&quot;{f.prompt || "Enter: "}&quot;</span>
        <span>)</span>
      </span>
    ),
  },
  for_range: {
    color: "#10b981", bg: "rgba(16,185,129,0.06)", border: "rgba(16,185,129,0.2)",
    icon: Repeat2, label: "For Loop",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>for </span>
        <span style={{ color: "#06b6d4" }}>{f.variable || "i"}</span>
        <span style={{ color: "#3b82f6" }}> in </span>
        <span>range(</span>
        <span style={{ color: "#f59e0b" }}>{f.start || "0"}</span>
        <span>, </span>
        <span style={{ color: "#f59e0b" }}>{f.end || "10"}</span>
        <span>):</span>
      </span>
    ),
  },
  for_list: {
    color: "#10b981", bg: "rgba(16,185,129,0.06)", border: "rgba(16,185,129,0.2)",
    icon: Repeat2, label: "For (List)",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>for </span>
        <span style={{ color: "#06b6d4" }}>{f.item || "item"}</span>
        <span style={{ color: "#3b82f6" }}> in </span>
        <span style={{ color: "#f59e0b" }}>{f.list || "my_list"}</span>
        <span>:</span>
      </span>
    ),
  },
  while_loop: {
    color: "#10b981", bg: "rgba(16,185,129,0.06)", border: "rgba(16,185,129,0.2)",
    icon: Repeat2, label: "While",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>while </span>
        <span style={{ color: "#f59e0b" }}>{f.condition || "True"}</span>
        <span>:</span>
      </span>
    ),
  },
  if: {
    color: "#3b82f6", bg: "rgba(59,130,246,0.06)", border: "rgba(59,130,246,0.2)",
    icon: GitBranch, label: "If",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>if </span>
        <span style={{ color: "#f59e0b" }}>{f.condition || "x > 0"}</span>
        <span>:</span>
      </span>
    ),
  },
  elif: {
    color: "#3b82f6", bg: "rgba(59,130,246,0.06)", border: "rgba(59,130,246,0.2)",
    icon: GitBranch, label: "Elif",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>elif </span>
        <span style={{ color: "#f59e0b" }}>{f.condition || "x == 0"}</span>
        <span>:</span>
      </span>
    ),
  },
  else: {
    color: "#3b82f6", bg: "rgba(59,130,246,0.06)", border: "rgba(59,130,246,0.2)",
    icon: GitBranch, label: "Else",
    renderContent: () => (
      <span style={{ color: "#3b82f6" }}>else:</span>
    ),
  },
  def_function: {
    color: "#a855f7", bg: "rgba(168,85,247,0.06)", border: "rgba(168,85,247,0.2)",
    icon: FunctionSquare, label: "Function",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>def </span>
        <span style={{ color: "#a855f7" }}>{f.name || "my_function"}</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.params || ""}</span>
        <span>):</span>
      </span>
    ),
  },
  call_function: {
    color: "#a855f7", bg: "rgba(168,85,247,0.06)", border: "rgba(168,85,247,0.2)",
    icon: FunctionSquare, label: "Call",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#a855f7" }}>{f.name || "my_function"}</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.args || ""}</span>
        <span>)</span>
      </span>
    ),
  },
  call_method: {
    color: "#a855f7", bg: "rgba(168,85,247,0.06)", border: "rgba(168,85,247,0.2)",
    icon: FunctionSquare, label: "Call Method",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.obj || "obj"}</span>
        <span style={{ color: "#71717a" }}>.</span>
        <span style={{ color: "#a855f7" }}>{f.method || "my_method"}</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.args || ""}</span>
        <span>)</span>
      </span>
    ),
  },
  return: {
    color: "#a855f7", bg: "rgba(168,85,247,0.06)", border: "rgba(168,85,247,0.2)",
    icon: FunctionSquare, label: "Return",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>return </span>
        <span style={{ color: "#f59e0b" }}>{f.value || "result"}</span>
      </span>
    ),
  },
  class_def: {
    color: "#f43f5e", bg: "rgba(244,63,94,0.06)", border: "rgba(244,63,94,0.2)",
    icon: Box, label: "Class",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>class </span>
        <span style={{ color: "#f43f5e" }}>{f.name || "MyClass"}</span>
        {f.parent ? <span>({f.parent})</span> : null}
        <span>:</span>
      </span>
    ),
  },
  method_def: {
    color: "#f43f5e", bg: "rgba(244,63,94,0.06)", border: "rgba(244,63,94,0.2)",
    icon: Box, label: "Method",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>def </span>
        <span style={{ color: "#f43f5e" }}>{f.name || "my_method"}</span>
        <span>(</span>
        <span style={{ color: "#71717a" }}>self</span>
        {f.params ? <span>, <span style={{ color: "#f59e0b" }}>{f.params}</span></span> : null}
        <span>):</span>
      </span>
    ),
  },
  init: {
    color: "#f43f5e", bg: "rgba(244,63,94,0.06)", border: "rgba(244,63,94,0.2)",
    icon: Box, label: "__init__",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#3b82f6" }}>def </span>
        <span style={{ color: "#f43f5e" }}>__init__</span>
        <span>(</span>
        <span style={{ color: "#71717a" }}>self</span>
        {f.params ? <span>, <span style={{ color: "#f59e0b" }}>{f.params}</span></span> : null}
        <span>):</span>
      </span>
    ),
  },
  print: {
    color: "#06b6d4", bg: "rgba(6,182,212,0.06)", border: "rgba(6,182,212,0.2)",
    icon: Terminal, label: "Print",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#a855f7" }}>print</span>
        <span>(</span>
        <span style={{ color: "#22c55e" }}>&quot;{f.value || "Hello, World!"}&quot;</span>
        <span>)</span>
      </span>
    ),
  },
  print_f: {
    color: "#06b6d4", bg: "rgba(6,182,212,0.06)", border: "rgba(6,182,212,0.2)",
    icon: Terminal, label: "Print (f-str)",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#a855f7" }}>print</span>
        <span>(f</span>
        <span style={{ color: "#22c55e" }}>&quot;{f.value || "Value: {x}"}&quot;</span>
        <span>)</span>
      </span>
    ),
  },
  print_var: {
    color: "#06b6d4", bg: "rgba(6,182,212,0.06)", border: "rgba(6,182,212,0.2)",
    icon: Terminal, label: "Print (var)",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#a855f7" }}>print</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.value || "my_variable"}</span>
        <span>)</span>
      </span>
    ),
  },
  comment: {
    color: "#6b7280", bg: "rgba(107,114,128,0.06)", border: "rgba(107,114,128,0.2)",
    icon: X, label: "Comment",
    renderContent: (f) => (
      <span style={{ color: "#6b7280" }}>
        # {f.text || "Your comment here"}
      </span>
    ),
  },
  instantiate: {
    color: "#f43f5e", bg: "rgba(244,63,94,0.06)", border: "rgba(244,63,94,0.2)",
    icon: Box, label: "Create Instance",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.varName || "obj"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#f43f5e" }}>{f.className || "MyClass"}</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.args || ""}</span>
        <span>)</span>
      </span>
    ),
  },
  import_module: {
    color: "#6366f1", bg: "rgba(99,102,241,0.06)", border: "rgba(99,102,241,0.2)",
    icon: Code2, label: "Import Module",
    renderContent: (f) => (
      <span>
        {f.names?.trim() ? (
          <>
            <span style={{ color: "#3b82f6" }}>from </span>
            <span style={{ color: "#6366f1" }}>{f.module || "module"}</span>
            <span style={{ color: "#3b82f6" }}> import </span>
            <span style={{ color: "#f59e0b" }}>{f.names}</span>
          </>
        ) : (
          <>
            <span style={{ color: "#3b82f6" }}>import </span>
            <span style={{ color: "#6366f1" }}>{f.module || "module"}</span>
            {f.alias?.trim() && (
              <>
                <span style={{ color: "#3b82f6" }}> as </span>
                <span style={{ color: "#f59e0b" }}>{f.alias}</span>
              </>
            )}
          </>
        )}
      </span>
    ),
  },
  variable_increment: {
    color: "#f59e0b", bg: "rgba(245,158,11,0.06)", border: "rgba(245,158,11,0.2)",
    icon: Code2, label: "Increment",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.name || "x"}</span>
        <span style={{ color: "#71717a" }}> += </span>
        <span style={{ color: "#22c55e" }}>{f.by || "1"}</span>
      </span>
    ),
  },
  json_parse: {
    color: "#0ea5e9", bg: "rgba(14,165,233,0.06)", border: "rgba(14,165,233,0.2)",
    icon: Code2, label: "Parse JSON",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.result || "data"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#0ea5e9" }}>json.loads</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.source || "json_string"}</span>
        <span>)</span>
      </span>
    ),
  },
  json_stringify: {
    color: "#0ea5e9", bg: "rgba(14,165,233,0.06)", border: "rgba(14,165,233,0.2)",
    icon: Code2, label: "To JSON",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.result || "json_str"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#0ea5e9" }}>json.dumps</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.value || "data"}</span>
        <span>)</span>
      </span>
    ),
  },
  csv_parse: {
    color: "#0ea5e9", bg: "rgba(14,165,233,0.06)", border: "rgba(14,165,233,0.2)",
    icon: Code2, label: "Parse CSV",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.result || "rows"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#0ea5e9" }}>csv.parse</span>
        <span>(</span>
        <span style={{ color: "#f59e0b" }}>{f.source || "csv_str"}</span>
        <span>)</span>
      </span>
    ),
  },
  http_get: {
    color: "#22c55e", bg: "rgba(34,197,94,0.06)", border: "rgba(34,197,94,0.2)",
    icon: Code2, label: "HTTP GET",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.result || "response"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#22c55e" }}>GET </span>
        <span style={{ color: "#06b6d4" }}>{f.url || "https://api.example.com"}</span>
      </span>
    ),
  },
  http_post: {
    color: "#22c55e", bg: "rgba(34,197,94,0.06)", border: "rgba(34,197,94,0.2)",
    icon: Code2, label: "HTTP POST",
    renderContent: (f) => (
      <span>
        <span style={{ color: "#f59e0b" }}>{f.result || "response"}</span>
        <span style={{ color: "#71717a" }}> = </span>
        <span style={{ color: "#22c55e" }}>POST </span>
        <span style={{ color: "#06b6d4" }}>{f.url || "https://api.example.com"}</span>
      </span>
    ),
  },
  break: {
    color: "#ef4444", bg: "rgba(239,68,68,0.06)", border: "rgba(239,68,68,0.2)",
    icon: X, label: "Break",
    renderContent: () => (
      <span style={{ color: "#ef4444" }}>break</span>
    ),
  },
  continue: {
    color: "#10b981", bg: "rgba(16,185,129,0.06)", border: "rgba(16,185,129,0.2)",
    icon: Repeat2, label: "Continue",
    renderContent: () => (
      <span style={{ color: "#10b981" }}>continue</span>
    ),
  },
};

const CONTAINER_TYPES: BlockType[] = ["for_range", "for_list", "while_loop", "if", "elif", "else", "def_function", "class_def", "method_def", "init"];

export default function BlockNode({ block, onSelect, selectedId, onDelete, onToggleCollapse, onAddChild, draggingId, dropTarget, onBlockDragStart, onBlockDragOver, onBlockDrop, onBlockDragEnd, onPaletteInsert, errorBlockId }: BlockNodeProps) {
  const [childDragOver, setChildDragOver] = useState(false);
  const meta = BLOCK_META[block.type];
  if (!meta) return null;

  const Icon = meta.icon;
  const isContainer = CONTAINER_TYPES.includes(block.type);
  const isSelected = selectedId === block.id;
  const isError = errorBlockId === block.id;
  const hasChildren = isContainer && block.children && block.children.length > 0;
  const indentPx = block.indent * 24;

  const isDraggingThis = draggingId === block.id;

  return (
    <div style={{ paddingLeft: indentPx }}>
      {/* Drop indicator — before */}
      {dropTarget?.id === block.id && dropTarget.pos === "before" && (
        <div className="h-0.5 rounded-full mb-1" style={{ background: meta.color }} />
      )}

      {/* Block card */}
      <div
        className="flex items-stretch rounded-lg overflow-hidden mb-1.5 transition-all block-shadow"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("move-block-id", block.id);
          e.dataTransfer.effectAllowed = "move";
          e.stopPropagation();
          onBlockDragStart(block.id);
        }}
        onDragEnd={(e) => {
          e.stopPropagation();
          onBlockDragEnd();
        }}
        onDragOver={(e) => {
          const isMoveBlock = e.dataTransfer.types.includes("move-block-id");
          const isPalette = e.dataTransfer.types.includes("blocktype");
          if (!isMoveBlock && !isPalette) return;
          e.preventDefault();
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const pos: "before" | "after" = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
          onBlockDragOver(block.id, pos);
        }}
        onDrop={(e) => {
          e.stopPropagation();
          if (e.dataTransfer.types.includes("move-block-id")) {
            e.preventDefault();
            onBlockDrop();
          } else {
            const blockType = e.dataTransfer.getData("blockType") as BlockType;
            if (blockType) {
              e.preventDefault();
              const rect = e.currentTarget.getBoundingClientRect();
              const pos: "before" | "after" = e.clientY < rect.top + rect.height / 2 ? "before" : "after";
              onPaletteInsert(block.id, pos, blockType);
            }
          }
        }}
        style={{
          background: meta.bg,
          border: isError ? "1px solid #f43f5e" : `1px solid ${isSelected ? meta.color : meta.border}`,
          outline: isError ? "2px solid rgba(244,63,94,0.35)" : isSelected ? `2px solid ${meta.color}33` : "none",
          outlineOffset: 2,
          userSelect: "none",
          opacity: isDraggingThis ? 0.4 : 1,
          cursor: isDraggingThis ? "grabbing" : "pointer",
          transition: "opacity 0.15s",
        }}
        onClick={() => onSelect(block.id)}
      >
        {/* Left accent bar */}
        <div className="w-1 shrink-0 rounded-l-lg" style={{ background: meta.color }} />

        {/* Drag handle */}
        <div
          className="flex items-center px-1.5 cursor-grab"
          style={{ color: meta.color, opacity: 0.4 }}
        >
          <GripVertical className="w-3.5 h-3.5" />
        </div>

        {/* Content */}
        <div className="flex-1 py-2 pr-2">
          {/* Block type chip */}
          <div className="flex items-center gap-1.5 mb-1">
            <Icon className="w-3.5 h-3.5" style={{ color: meta.color }} />
            <span className="text-xs font-medium" style={{ color: meta.color }}>
              {meta.label}
            </span>
          </div>
          {/* Code preview */}
          <div className="font-mono text-sm" style={{ color: "var(--text)" }}>
            {meta.renderContent(block.fields)}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5 pr-2">
          {isContainer && (
            <button
              className="p-1 rounded transition-colors"
              style={{ color: "var(--text-dim)" }}
              onClick={(e) => { e.stopPropagation(); onToggleCollapse(block.id); }}
              title={block.collapsed ? "Expand" : "Collapse"}
            >
              {block.collapsed ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          <button
            className="p-1 rounded transition-colors"
            style={{ color: "var(--text-dim)" }}
            onClick={(e) => { e.stopPropagation(); onDelete(block.id); }}
            title="Delete block"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Children */}
      {isContainer && !block.collapsed && hasChildren && (
        <div
          className="ml-4 pl-3 mb-1.5"
          style={{ borderLeft: `1px dashed ${meta.color}40` }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("move-block-id")) return; // child block cards handle this
            e.preventDefault(); e.stopPropagation(); setChildDragOver(true);
          }}
          onDragLeave={(e) => { e.stopPropagation(); setChildDragOver(false); }}
          onDrop={(e) => {
            if (e.dataTransfer.types.includes("move-block-id")) return;
            e.preventDefault();
            e.stopPropagation();
            setChildDragOver(false);
            const blockType = e.dataTransfer.getData("blockType") as BlockType;
            if (blockType) onAddChild(block.id, blockType);
          }}
        >
          {block.children!.map((child) => (
          <BlockNode
              key={child.id}
              block={child}
              onSelect={onSelect}
              selectedId={selectedId}
              onDelete={onDelete}
              onToggleCollapse={onToggleCollapse}
              onAddChild={onAddChild}
              draggingId={draggingId}
              dropTarget={dropTarget}
              onBlockDragStart={onBlockDragStart}
              onBlockDragOver={onBlockDragOver}
              onBlockDrop={onBlockDrop}
              onBlockDragEnd={onBlockDragEnd}
              onPaletteInsert={onPaletteInsert}
              errorBlockId={errorBlockId}
            />
          ))}
          {/* Drop indicator at bottom of children list */}
          <div
            className="h-6 rounded flex items-center justify-center text-xs transition-all"
            style={{
              border: childDragOver ? `1px dashed ${meta.color}` : "1px dashed transparent",
              color: childDragOver ? meta.color : "transparent",
              marginTop: 2,
            }}
          >
            Drop here
          </div>
        </div>
      )}

      {/* Empty container drop zone */}
      {isContainer && !block.collapsed && !hasChildren && (
        <div
          className="ml-4 pl-3 mb-1.5 py-2 flex items-center gap-2 rounded-md text-xs transition-all"
          style={{
            marginLeft: 16,
            borderLeft: `1px dashed ${meta.color}40`,
            color: childDragOver ? meta.color : "var(--text-dim)",
            background: childDragOver ? `${meta.color}0d` : "transparent",
          }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("move-block-id")) return;
            e.preventDefault(); e.stopPropagation(); setChildDragOver(true);
          }}
          onDragLeave={(e) => { e.stopPropagation(); setChildDragOver(false); }}
          onDrop={(e) => {
            if (e.dataTransfer.types.includes("move-block-id")) return;
            e.preventDefault();
            e.stopPropagation();
            setChildDragOver(false);
            const blockType = e.dataTransfer.getData("blockType") as BlockType;
            if (blockType) onAddChild(block.id, blockType);
          }}
        >
          <span className="pl-2">{childDragOver ? "Drop to add" : "Drop blocks here…"}</span>
        </div>
      )}
      {/* Drop indicator — after: always at the very end, below all children */}
      {dropTarget?.id === block.id && dropTarget.pos === "after" && (
        <div className="h-0.5 rounded-full mt-0.5 mb-1" style={{ background: meta.color }} />
      )}
    </div>
  );
}
