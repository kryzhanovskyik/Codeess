"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import BlockNode, { BlockData, BlockType } from "./BlockNode";
import BlockPalette from "./BlockPalette";
import PropertiesPanel from "./PropertiesPanel";
import { ZoomIn, ZoomOut, Maximize2, MousePointer2 } from "lucide-react";

const DEFAULT_BLOCKS: BlockData[] = [
  {
    id: "b1",
    type: "variable_assign",
    indent: 0,
    fields: { name: "greeting", value: '"Hello, World!"' },
  },
  {
    id: "b2",
    type: "def_function",
    indent: 0,
    fields: { name: "greet", params: "name" },
    children: [
      {
        id: "b2-1",
        type: "print_f",
        indent: 0,
        fields: { value: "Hello, {name}!" },
      },
    ],
  },
  {
    id: "b3",
    type: "for_range",
    indent: 0,
    fields: { variable: "i", start: "0", end: "5" },
    children: [
      {
        id: "b3-1",
        type: "if",
        indent: 0,
        fields: { condition: "i % 2 == 0" },
        children: [
          {
            id: "b3-1-1",
            type: "print_f",
            indent: 0,
            fields: { value: "Even: {i}" },
          },
        ],
      },
    ],
  },
  {
    id: "b4",
    type: "call_function",
    indent: 0,
    fields: { name: "greet", args: "greeting" },
  },
];

let idCounter = 100;
const genId = () => `b${++idCounter}`;

const DEFAULT_FIELDS: Record<BlockType, Record<string, string>> = {
  variable_assign: { name: "x", value: "0" },
  variable_input: { name: "user_input", prompt: "Enter a value: " },
  for_range: { variable: "i", start: "0", end: "10" },
  for_list: { item: "item", list: "my_list" },
  while_loop: { condition: "True" },
  if: { condition: "x > 0" },
  elif: { condition: "x == 0" },
  else: {},
  def_function: { name: "my_function", params: "" },
  call_function: { name: "my_function", args: "" },
  return: { value: "result" },
  class_def: { name: "MyClass", parent: "" },
  method_def: { name: "my_method", params: "" },
  init: { params: "" },
  print: { value: "Hello, World!" },
  print_f: { value: "Value: {x}" },
  print_var: { value: "my_variable" },
  comment: { text: "Your comment here" },
  instantiate: { varName: "obj", className: "MyClass", args: "" },
  call_method: { obj: "obj", method: "my_method", args: "" },
  import_module: { module: "", names: "", alias: "" },
  variable_increment: { name: "x", by: "1" },
  json_parse: { source: "json_string", result: "data" },
  json_stringify: { value: "data", result: "json_str" },
  csv_parse: { source: "csv_str", result: "rows" },
  http_get: { url: "https://api.example.com", result: "response" },
  http_post: { url: "https://api.example.com", body: "{}", result: "response" },
  break: {},
  continue: {},
};

// ─── Tree mutation utilities ──────────────────────────────────────────────────

function deleteBlockById(blocks: BlockData[], id: string): BlockData[] {
  return blocks
    .filter((b) => b.id !== id)
    .map((b) => ({
      ...b,
      children: b.children ? deleteBlockById(b.children, id) : b.children,
    }));
}

function toggleCollapseById(blocks: BlockData[], id: string): BlockData[] {
  return blocks.map((b) => {
    if (b.id === id) return { ...b, collapsed: !b.collapsed };
    if (b.children) return { ...b, children: toggleCollapseById(b.children, id) };
    return b;
  });
}

function updateFieldById(blocks: BlockData[], id: string, field: string, value: string): BlockData[] {
  return blocks.map((b) => {
    if (b.id === id) return { ...b, fields: { ...b.fields, [field]: value } };
    if (b.children) return { ...b, children: updateFieldById(b.children, id, field, value) };
    return b;
  });
}

function addChildById(blocks: BlockData[], parentId: string, newChild: BlockData): BlockData[] {
  return blocks.map((b) => {
    if (b.id === parentId) return { ...b, children: [...(b.children ?? []), newChild] };
    if (b.children) return { ...b, children: addChildById(b.children, parentId, newChild) };
    return b;
  });
}

function findBlockById(blocks: BlockData[], id: string): BlockData | null {
  for (const b of blocks) {
    if (b.id === id) return b;
    if (b.children) {
      const found = findBlockById(b.children, id);
      if (found) return found;
    }
  }
  return null;
}

function findBlockDepth(blocks: BlockData[], id: string, depth = 0): number {
  for (const b of blocks) {
    if (b.id === id) return depth;
    if (b.children) {
      const d = findBlockDepth(b.children, id, depth + 1);
      if (d !== -1) return d;
    }
  }
  return -1;
}

function extractBlock(blocks: BlockData[], id: string): [BlockData[], BlockData | null] {
  const remaining: BlockData[] = [];
  let extracted: BlockData | null = null;
  for (const b of blocks) {
    if (b.id === id) {
      extracted = b;
    } else if (b.children) {
      const [newChildren, found] = extractBlock(b.children, id);
      if (found) {
        extracted = found;
        remaining.push({ ...b, children: newChildren });
      } else {
        remaining.push(b);
      }
    } else {
      remaining.push(b);
    }
  }
  return [remaining, extracted];
}

function insertBlock(
  blocks: BlockData[],
  targetId: string,
  block: BlockData,
  position: "before" | "after"
): [BlockData[], boolean] {
  const result: BlockData[] = [];
  let inserted = false;
  for (const b of blocks) {
    if (b.id === targetId) {
      if (position === "before") result.push(block);
      result.push(b);
      if (position === "after") result.push(block);
      inserted = true;
    } else if (b.children) {
      const [newChildren, found] = insertBlock(b.children, targetId, block, position);
      result.push({ ...b, children: newChildren });
      if (found) inserted = true;
    } else {
      result.push(b);
    }
  }
  return [result, inserted];
}

function moveBlock(
  blocks: BlockData[],
  fromId: string,
  toId: string,
  position: "before" | "after"
): BlockData[] {
  if (fromId === toId) return blocks;
  const [remaining, extracted] = extractBlock(blocks, fromId);
  if (!extracted) return blocks;
  const [result] = insertBlock(remaining, toId, extracted, position);
  return result;
}

interface BlockCanvasProps {
  /** When provided, the canvas is controlled — caller owns blocks state. */
  blocks?: BlockData[];
  onBlocksChange?: (blocks: BlockData[]) => void;
  /** Block ID to highlight with an error ring. */
  errorBlockId?: string | null;
}

export default function BlockCanvas({ blocks: propBlocks, onBlocksChange, errorBlockId }: BlockCanvasProps = {}) {
  const [localBlocks, setLocalBlocks] = useState<BlockData[]>(DEFAULT_BLOCKS);

  const blocks = propBlocks ?? localBlocks;

  // Always-current reference so callbacks never close over stale blocks
  const blocksRef = useRef<BlockData[]>(blocks);
  blocksRef.current = blocks;

  // Stable setter: in uncontrolled mode passes the updater fn directly to React
  // (which receives the real current state); in controlled mode reads blocksRef.
  const setBlocks = useCallback(
    (updater: BlockData[] | ((prev: BlockData[]) => BlockData[])) => {
      if (propBlocks !== undefined) {
        const next =
          typeof updater === "function" ? updater(blocksRef.current) : updater;
        onBlocksChange?.(next);
      } else {
        setLocalBlocks(updater as Parameters<typeof setLocalBlocks>[0]);
      }
    },
    [propBlocks, onBlocksChange]
  );
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [zoom, setZoom] = useState(100);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; pos: "before" | "after" } | null>(null);

  // Refs written directly (NOT derived from state) so drag callbacks always
  // read the current value even if React hasn't re-rendered since the last dragover.
  const draggingIdRef = useRef<string | null>(null);
  const dropTargetRef = useRef<{ id: string; pos: "before" | "after" } | null>(null);

  const selectedBlock = selectedId ? findBlockById(blocks, selectedId) : null;
  const selectedDepth = selectedId ? findBlockDepth(blocks, selectedId) : 0;

  const handleDelete = useCallback((id: string) => {
    setBlocks((prev) => deleteBlockById(prev, id));
    if (selectedId === id) setSelectedId(undefined);
  }, [setBlocks, selectedId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement).isContentEditable) return;
      if (selectedId) handleDelete(selectedId);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, handleDelete]);

  const handleToggleCollapse = useCallback((id: string) => {
    setBlocks((prev) => toggleCollapseById(prev, id));
  }, [setBlocks]);

  const handleUpdateField = useCallback((blockId: string, field: string, value: string) => {
    setBlocks((prev) => updateFieldById(prev, blockId, field, value));
  }, [setBlocks]);

  const handleAddChild = useCallback((parentId: string, blockType: BlockType) => {
    const newBlock: BlockData = {
      id: genId(),
      type: blockType,
      indent: 0,
      fields: { ...DEFAULT_FIELDS[blockType] },
    };
    setBlocks((prev) => addChildById(prev, parentId, newBlock));
  }, [setBlocks]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const blockType = e.dataTransfer.getData("blockType") as BlockType;
    if (blockType) {
      const newBlock: BlockData = {
        id: genId(),
        type: blockType,
        indent: 0,
        fields: { ...DEFAULT_FIELDS[blockType] },
      };
      const target = dropTargetRef.current;
      if (target) {
        setBlocks((prev) => {
          const [result, inserted] = insertBlock(prev, target.id, newBlock, target.pos);
          return inserted ? result : [...prev, newBlock];
        });
      } else {
        setBlocks((prev) => [...prev, newBlock]);
      }
    } else {
      // Block reorder dropped on canvas background (between blocks)
      const fromId = draggingIdRef.current;
      const target = dropTargetRef.current;
      if (fromId && target && fromId !== target.id) {
        setBlocks((prev) => moveBlock(prev, fromId, target.id, target.pos));
      }
    }
    draggingIdRef.current = null;
    dropTargetRef.current = null;
    setDraggingId(null);
    setDropTarget(null);
  }, [setBlocks]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleBlockDragStart = useCallback((id: string) => {
    draggingIdRef.current = id;
    setDraggingId(id);
  }, []);

  const handleBlockDragOver = useCallback((id: string, pos: "before" | "after") => {
    dropTargetRef.current = { id, pos };
    setDropTarget({ id, pos });
  }, []);

  const handleBlockDrop = useCallback(() => {
    const fromId = draggingIdRef.current;
    const target = dropTargetRef.current;
    if (fromId && target && fromId !== target.id) {
      setBlocks((prev) => moveBlock(prev, fromId, target.id, target.pos));
    }
    draggingIdRef.current = null;
    dropTargetRef.current = null;
    setDraggingId(null);
    setDropTarget(null);
  }, [setBlocks]);

  const handleBlockDragEnd = useCallback(() => {
    draggingIdRef.current = null;
    dropTargetRef.current = null;
    setDraggingId(null);
    setDropTarget(null);
  }, []);

  const handlePaletteInsert = useCallback((targetId: string, pos: "before" | "after", blockType: BlockType) => {
    const newBlock: BlockData = {
      id: genId(),
      type: blockType,
      indent: 0,
      fields: { ...DEFAULT_FIELDS[blockType] },
    };
    setBlocks((prev) => {
      const [result, inserted] = insertBlock(prev, targetId, newBlock, pos);
      return inserted ? result : [...prev, newBlock];
    });
    // Clear indicator immediately — palette drags never trigger handleBlockDragEnd
    dropTargetRef.current = null;
    setDropTarget(null);
  }, [setBlocks]);

  const zoomIn = () => setZoom((z) => Math.min(z + 10, 200));
  const zoomOut = () => setZoom((z) => Math.max(z - 10, 50));
  const resetZoom = () => setZoom(100);

  return (
    <div className="flex flex-1 overflow-hidden" style={{ height: "100%" }}>
      {/* Block palette */}
      <BlockPalette />

      {/* Canvas */}
      <div
        className="flex-1 relative overflow-hidden"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={(e) => {
          // Only clear when leaving the canvas entirely (not moving between children)
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            dropTargetRef.current = null;
            setDropTarget(null);
          }
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedId(undefined);
        }}
      >
        {/* Canvas header toolbar */}
        <div
          className="absolute top-3 right-4 flex items-center gap-1 z-10 rounded-xl px-2 py-1.5"
          style={{
            background: "var(--surface-elevated)",
            border: "1px solid var(--border)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          <button
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
            title="Pointer"
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 mx-1" style={{ background: "var(--border)" }} />
          <button
            onClick={zoomOut}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={resetZoom}
            className="px-2 py-0.5 rounded text-xs font-mono transition-colors min-w-11 text-center"
            style={{ color: "var(--text-muted)" }}
            title="Reset zoom"
          >
            {zoom}%
          </button>
          <button
            onClick={zoomIn}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 mx-1" style={{ background: "var(--border)" }} />
          <button
            onClick={resetZoom}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
            title="Fit to screen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable canvas content */}
        <div
          className="canvas-grid w-full h-full overflow-auto"
          style={{ cursor: "default" }}
        >
          <div
            className="p-8 min-h-full"
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "top left",
              minWidth: `${10000 / zoom}px`,
            }}
          >
            {blocks.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center py-32"
                style={{ color: "var(--text-dim)" }}
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border-2 border-dashed"
                  style={{ borderColor: "var(--border)" }}
                >
                  <MousePointer2 className="w-6 h-6" />
                </div>
                <p className="text-sm">Drag blocks from the palette to get started</p>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 max-w-2xl">
                {blocks.map((block) => (
                  <BlockNode
                    key={block.id}
                    block={block}
                    onSelect={setSelectedId}
                    selectedId={selectedId}
                    onDelete={handleDelete}
                    onToggleCollapse={handleToggleCollapse}
                    onAddChild={handleAddChild}
                    draggingId={draggingId}
                    dropTarget={dropTarget}
                    onBlockDragStart={handleBlockDragStart}
                    onBlockDragOver={handleBlockDragOver}
                    onBlockDrop={handleBlockDrop}
                    onBlockDragEnd={handleBlockDragEnd}
                    onPaletteInsert={handlePaletteInsert}
                    errorBlockId={errorBlockId}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Properties panel */}
      <PropertiesPanel
        block={selectedBlock}
        depth={selectedDepth}
        onClose={() => setSelectedId(undefined)}
        onUpdateField={handleUpdateField}
      />
    </div>
  );
}
