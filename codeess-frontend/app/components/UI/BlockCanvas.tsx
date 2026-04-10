"use client";

import { useState, useCallback, useRef } from "react";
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
  comment: { text: "Your comment here" },
  instantiate: { varName: "obj", className: "MyClass", args: "" },
  call_method: { obj: "obj", method: "my_method", args: "" },
};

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

interface BlockCanvasProps {
  /** When provided, the canvas is controlled — caller owns blocks state. */
  blocks?: BlockData[];
  onBlocksChange?: (blocks: BlockData[]) => void;
}

export default function BlockCanvas({ blocks: propBlocks, onBlocksChange }: BlockCanvasProps = {}) {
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

  const selectedBlock = selectedId ? findBlockById(blocks, selectedId) : null;

  const handleDelete = useCallback((id: string) => {
    setBlocks((prev) => deleteBlockById(prev, id));
    if (selectedId === id) setSelectedId(undefined);
  }, [setBlocks, selectedId]);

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
    if (!blockType) return;
    const newBlock: BlockData = {
      id: genId(),
      type: blockType,
      indent: 0,
      fields: { ...DEFAULT_FIELDS[blockType] },
    };
    setBlocks((prev) => [...prev, newBlock]);
  }, [setBlocks]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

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
            className="px-2 py-0.5 rounded text-xs font-mono transition-colors min-w-[44px] text-center"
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
        onClose={() => setSelectedId(undefined)}
        onUpdateField={handleUpdateField}
      />
    </div>
  );
}
