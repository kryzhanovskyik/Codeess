"use client";

import { BlockData } from "./BlockNode";
import { Settings2, X } from "lucide-react";

const FIELD_LABELS: Record<string, Record<string, string>> = {
  variable_assign: { name: "Variable name", value: "Value" },
  variable_input: { name: "Variable name", prompt: "Prompt text" },
  for_range: { variable: "Loop variable", start: "Start", end: "End" },
  for_list: { item: "Item variable", list: "List name" },
  while_loop: { condition: "Condition" },
  if: { condition: "Condition" },
  elif: { condition: "Condition" },
  else: {},
  def_function: { name: "Function name", params: "Parameters (comma-separated)" },
  call_function: { name: "Function name", args: "Arguments" },
  return: { value: "Return value" },
  class_def: { name: "Class name", parent: "Parent class (optional)" },
  method_def: { name: "Method name", params: "Parameters" },
  init: { params: "Parameters" },
  print: { value: "Output value" },
  print_f: { value: "F-string content (use {variable})" },
  print_var: { value: "Variable or expression" },
  comment: { text: "Comment text" },
  instantiate: { varName: "Variable name", className: "Class name", args: "Arguments (comma-separated)" },
  call_method: { obj: "Object name", method: "Method name", args: "Arguments (comma-separated)" },
  import_module: {
    module: "Module name",
    names: "Names to import (e.g. add, PI as pi — empty = whole module)",
    alias: "Alias for whole-module import (e.g. mu → import module as mu)",
  },
  variable_increment: { name: "Variable name", by: "Increment by" },
  json_parse:      { source: "JSON string variable", result: "Result variable" },
  json_stringify:  { value: "Value or variable",    result: "Result variable" },
  csv_parse:       { source: "CSV string variable",  result: "Result variable" },
  http_get:        { url: "URL",                    result: "Result variable" },
  http_post:       { url: "URL", body: "Body variable (dict)", result: "Result variable" },
};

interface PropertiesPanelProps {
  block: BlockData | null;
  depth: number;
  onClose: () => void;
  onUpdateField: (blockId: string, field: string, value: string) => void;
}

export default function PropertiesPanel({ block, depth, onClose, onUpdateField }: PropertiesPanelProps) {
  if (!block) {
    return (
      <aside
        className="flex flex-col items-center justify-center h-full"
        style={{
          width: 260,
          background: "var(--surface)",
          borderLeft: "1px solid var(--border-subtle)",
          flexShrink: 0,
        }}
      >
        <Settings2 className="w-8 h-8 mb-3" style={{ color: "var(--text-dim)" }} />
        <p className="text-sm text-center px-6" style={{ color: "var(--text-dim)" }}>
          Select a block to edit its properties
        </p>
      </aside>
    );
  }

  const fieldLabels = FIELD_LABELS[block.type] ?? {};
  const fields = Object.entries(fieldLabels);

  return (
    <aside
      className="flex flex-col h-full overflow-y-auto"
      style={{
        width: 260,
        background: "var(--surface)",
        borderLeft: "1px solid var(--border-subtle)",
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          Properties
        </span>
        <button
          onClick={onClose}
          className="p-1 rounded transition-colors"
          style={{ color: "var(--text-dim)" }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Block type badge */}
      <div className="px-4 pt-4 pb-2">
        <div
          className="text-xs px-2.5 py-1 rounded-full inline-flex items-center font-medium"
          style={{
            background: "rgba(99,102,241,0.12)",
            color: "var(--primary)",
            border: "1px solid rgba(99,102,241,0.2)",
          }}
        >
          {block.type.replace(/_/g, " ")}
        </div>
      </div>

      {/* Fields */}
      <div className="px-4 py-2 flex flex-col gap-4">
        {fields.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-dim)" }}>
            No configurable fields for this block.
          </p>
        ) : (
          fields.map(([key, label]) => (
            <div key={key}>
              <label
                className="block text-xs font-medium mb-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                {label}
              </label>
              <input
                type="text"
                value={block.fields[key] ?? ""}
                onChange={(e) => onUpdateField(block.id, key, e.target.value)}
                placeholder={block.fields[key] ?? label}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono outline-none transition-colors"
                style={{
                  background: "var(--surface-elevated)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  caretColor: "var(--primary)",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "var(--primary)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "var(--border)";
                }}
              />
            </div>
          ))
        )}
      </div>

      {/* Block ID (debug/info) */}
      <div className="mt-auto px-4 py-4 border-t" style={{ borderColor: "var(--border-subtle)" }}>
        <p className="text-xs font-mono" style={{ color: "var(--text-dim)" }}>
          id: {block.id}
        </p>
        <p className="text-xs font-mono mt-0.5" style={{ color: "var(--text-dim)" }}>
          indent: {depth}
        </p>
      </div>
    </aside>
  );
}
