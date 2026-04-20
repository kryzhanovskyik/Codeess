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
  GripVertical,
  PackageOpen,
} from "lucide-react";

const PALETTE_CATEGORIES = [
  {
    label: "Variables",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.10)",
    border: "rgba(245,158,11,0.20)",
    icon: Code2,
    blocks: [
      { type: "variable_assign", label: "Assign Variable", hint: "name = value" },
      { type: "variable_increment", label: "Increment", hint: "name += 1" },
      { type: "variable_input", label: "User Input", hint: "name = input(...)" },
    ],
  },
  {
    label: "Loops",
    color: "#10b981",
    bg: "rgba(16,185,129,0.10)",
    border: "rgba(16,185,129,0.20)",
    icon: Repeat2,
    blocks: [
      { type: "for_range", label: "For (Range)", hint: "for i in range(...)" },
      { type: "for_list", label: "For (List)", hint: "for item in list" },
      { type: "while_loop", label: "While Loop", hint: "while condition:" },
      { type: "break", label: "Break", hint: "break" },
      { type: "continue", label: "Continue", hint: "continue" },
    ],
  },
  {
    label: "Conditions",
    color: "#3b82f6",
    bg: "rgba(59,130,246,0.10)",
    border: "rgba(59,130,246,0.20)",
    icon: GitBranch,
    blocks: [
      { type: "if", label: "If", hint: "if condition:" },
      { type: "elif", label: "Elif", hint: "elif condition:" },
      { type: "else", label: "Else", hint: "else:" },
    ],
  },
  {
    label: "Functions",
    color: "#a855f7",
    bg: "rgba(168,85,247,0.10)",
    border: "rgba(168,85,247,0.20)",
    icon: FunctionSquare,
    blocks: [
      { type: "def_function", label: "Define Function", hint: "def name(params):" },
      { type: "return", label: "Return", hint: "return value" },
      { type: "call_function", label: "Call Function", hint: "name(args)" },
      { type: "call_method", label: "Call Method", hint: "obj.method(args)" },
      { type: "lambda", label: "Lambda", hint: "lambda x: expr" },
    ],
  },
  {
    label: "Classes",
    color: "#f43f5e",
    bg: "rgba(244,63,94,0.10)",
    border: "rgba(244,63,94,0.20)",
    icon: Box,
    blocks: [
      { type: "class_def", label: "Define Class", hint: "class Name:" },
      { type: "method_def", label: "Method", hint: "def method(self):" },
      { type: "init", label: "Constructor", hint: "def __init__(self):" },
      { type: "instantiate", label: "Create Instance", hint: "obj = Class()" },
    ],
  },
  {
    label: "Output",
    color: "#06b6d4",
    bg: "rgba(6,182,212,0.10)",
    border: "rgba(6,182,212,0.20)",
    icon: Terminal,
    blocks: [
      { type: "print", label: "Print", hint: "print(value)" },
      { type: "print_var", label: "Print Variable", hint: "print(variable)" },
      { type: "print_f", label: "Print (f-string)", hint: 'print(f"...")' },
      { type: "comment", label: "Comment", hint: "# comment" },
    ],
  },
  {
    label: "Modules",
    color: "#6366f1",
    bg: "rgba(99,102,241,0.10)",
    border: "rgba(99,102,241,0.20)",
    icon: PackageOpen,
    blocks: [
      { type: "import_module", label: "Import Module", hint: "from module import ..." },
    ],
  },
  {
    label: "Data",
    color: "#0ea5e9",
    bg: "rgba(14,165,233,0.10)",
    border: "rgba(14,165,233,0.20)",
    icon: Code2,
    blocks: [
      { type: "json_parse",     label: "Parse JSON",  hint: "data = json.loads(str)" },
      { type: "json_stringify", label: "To JSON",     hint: "s = json.dumps(data)" },
      { type: "csv_parse",      label: "Parse CSV",   hint: "rows = csv.parse(str)" },
      { type: "http_get",       label: "HTTP GET",    hint: "res = GET url" },
      { type: "http_post",      label: "HTTP POST",   hint: "res = POST url body" },
    ],
  },
];

export default function BlockPalette() {
  const [openCategories, setOpenCategories] = useState<string[]>(["Variables", "Loops"]);

  const toggle = (label: string) => {
    setOpenCategories((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  return (
    <aside
      className="flex flex-col h-full overflow-y-auto"
      style={{
        width: 220,
        background: "var(--surface)",
        borderRight: "1px solid var(--border-subtle)",
        flexShrink: 0,
      }}
    >
      <div
        className="px-4 py-3 text-xs font-semibold uppercase tracking-wider border-b"
        style={{ color: "var(--text-dim)", borderColor: "var(--border-subtle)" }}
      >
        Block Palette
      </div>

      <div className="py-2">
        {PALETTE_CATEGORIES.map((cat) => {
          const isOpen = openCategories.includes(cat.label);
          const CatIcon = cat.icon;
          return (
            <div key={cat.label}>
              {/* Category header */}
              <button
                onClick={() => toggle(cat.label)}
                className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium transition-colors"
                style={{ color: "var(--text)" }}
              >
                <div className="flex items-center gap-2">
                  <CatIcon className="w-3.5 h-3.5" style={{ color: cat.color }} />
                  {cat.label}
                </div>
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5" style={{ color: "var(--text-dim)" }} />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" style={{ color: "var(--text-dim)" }} />
                )}
              </button>

              {/* Blocks */}
              {isOpen && (
                <div className="pb-1">
                  {cat.blocks.map((block) => (
                    <div
                      key={block.type}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("blockType", block.type);
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      className="mx-2 mb-1 flex items-center gap-2 px-2 py-2 rounded-lg cursor-grab active:cursor-grabbing transition-colors group"
                      style={{
                        background: cat.bg,
                        border: `1px solid ${cat.border}`,
                      }}
                      data-block-type={block.type}
                    >
                      <GripVertical
                        className="w-3 h-3 shrink-0"
                        style={{ color: cat.color, opacity: 0.6 }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate" style={{ color: "var(--text)" }}>
                          {block.label}
                        </div>
                        <div
                          className="text-xs font-mono truncate mt-0.5"
                          style={{ color: cat.color, opacity: 0.7 }}
                        >
                          {block.hint}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
