/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║                        CODEESS  AST  GENERATOR                             ║
 * ╠══════════════════════════════════════════════════════════════════════════════╣
 * ║                                                                              ║
 * ║  What is an AST?                                                             ║
 * ║  ───────────────                                                             ║
 * ║  An Abstract Syntax Tree (AST) is a tree representation of source code.     ║
 * ║  Each node in the tree represents a programming construct (variable,         ║
 * ║  loop, function, etc.). Instead of text, we represent code as structured    ║
 * ║  JSON that the interpreter can execute directly.                             ║
 * ║                                                                              ║
 * ║  How Codeess works end-to-end:                                              ║
 * ║  ─────────────────────────────                                               ║
 * ║   1. User arranges visual BLOCKS on the canvas                               ║
 * ║   2. blocksToAST() converts blocks → AST JSON (this file)                   ║
 * ║   3. AST JSON is saved to the backend as module.ast_json                     ║
 * ║   4. POST /modules/{id}/runs triggers execution in Celery                   ║
 * ║   5. Python backend parses JSON → Python objects via factory.py             ║
 * ║   6. The interpreter walks the tree and executes each node                   ║
 * ║   7. Output is collected from runtime.output and returned in the Run record  ║
 * ║                                                                              ║
 * ║  Block → AST Mapping (visual block type → JSON "type"):                      ║
 * ║  ──────────────────────────────────────────────────────                      ║
 * ║   variable_assign  → { "type": "assign", name, value }                      ║
 * ║   variable_input   → { "type": "assign", name,                               ║
 * ║                         value: { "type": "call", name: "input", args } }    ║
 * ║   for_range        → { "type": "for_range", var, start, end, body }         ║
 * ║   for_list         → { "type": "for_each",  var, iterable, body }           ║
 * ║   while_loop       → { "type": "while",     condition, body }               ║
 * ║   if               → { "type": "if",        branches:[{condition, body}] }  ║
 * ║   elif             → merged into the previous if's branches array            ║
 * ║   else             → merged into the previous if's else field                ║
 * ║   def_function     → { "type": "function",  name, params[], body }          ║
 * ║   call_function    → { "type": "expr", value: { "type": "call", ... } }     ║
 * ║   return           → { "type": "return",    value }                          ║
 * ║   class_def        → { "type": "class",     name, body }                    ║
 * ║   method_def       → { "type": "function",  name,                           ║
 * ║                         params: ["self", ...], body } (inside class body)    ║
 * ║   init             → same as method_def but name = "__init__"               ║
 * ║   print            → { "type": "print",     value: literal }                ║
 * ║   print_f          → { "type": "print",     value: <f-string expression> }  ║
 * ║   comment          → (skipped — no AST node generated)                       ║
 * ║                                                                              ║
 * ║  Value Parsing (the parseValueToExpr() function):                           ║
 * ║  ─────────────────────────────────────────────────                           ║
 * ║  When a user types a value into a block field (e.g. "x + 1" or "True"),     ║
 * ║  we need to convert that string into a typed expression node.               ║
 * ║  The parser recognises:                                                      ║
 * ║   • None / null                 → { type: "literal", value: null }          ║
 * ║   • True / False                → { type: "literal", value: true/false }    ║
 * ║   • Numbers: 42, 3.14, -5       → { type: "literal", value: 42 }           ║
 * ║   • Quoted strings: "hi", 'hi'  → { type: "literal", value: "hi" }         ║
 * ║   • Comparisons: x > 5          → { type: "compare", left, op, right }     ║
 * ║   • Arithmetic: x + 1, a * b    → { type: "add" / "multiply", operands }   ║
 * ║   • Attribute access: obj.attr  → { type: "getattr", object, attr }        ║
 * ║   • Function calls: len(x)      → { type: "call", name, args }             ║
 * ║   • Identifiers: x, my_var      → { type: "var", name }                    ║
 * ║                                                                              ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 */

import type { BlockData } from "@/app/components/UI/BlockNode";
import type {
  ASTProgram,
  ASTStatement,
  ASTBlock,
  ASTExpression,
  ASTMeta,
  ASTIf,
} from "./types";

// ─── Value Expression Parser ──────────────────────────────────────────────────

/**
 * Splits a comma-separated argument string into individual argument strings,
 * respecting nested parentheses (so "f(a, b), c" -> ["f(a, b)", "c"]).
 */
function splitArgs(raw: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = "";

  for (const ch of raw) {
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;

    if (ch === "," && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) args.push(trimmed);
      current = "";
    } else {
      current += ch;
    }
  }

  const last = current.trim();
  if (last) args.push(last);
  return args;
}

/**
 * Converts a raw user-typed string into a typed AST expression node.
 *
 * The parser uses a recursive descent strategy:
 *   1. Constant values (None, True, False, numbers, quoted strings)
 *   2. Comparison operators (lowest precedence in a single expression)
 *   3. Addition / subtraction  (left-to-right, scanned right-to-left to
 *      get correct nesting without a full precedence-climbing parser)
 *   4. Multiplication / division
 *   5. Function calls:  name(arg1, arg2)
 *   6. Attribute access: obj.attr.nested
 *   7. Variable references: valid_identifier
 *   8. Fallback: treat as a string literal
 */
export function parseValueToExpr(raw: string): ASTExpression {
  const s = raw.trim();

  // ── Constants ──────────────────────────────────────────────────────────────
  if (s === "None" || s === "null") return { type: "literal", value: null };
  if (s === "True" || s === "true") return { type: "literal", value: true };
  if (s === "False" || s === "false") return { type: "literal", value: false };

  // ── Numbers ────────────────────────────────────────────────────────────────
  const num = Number(s);
  if (s !== "" && !isNaN(num)) return { type: "literal", value: num };

  // ── Quoted string literals ─────────────────────────────────────────────────
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    return { type: "literal", value: s.slice(1, -1) };
  }

  // ── List literal: [1, 2, 3] ────────────────────────────────────────────────
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    const elements = inner ? splitArgs(inner).map(parseValueToExpr) : [];
    return { type: "list", elements };
  }

  // Helper: scan from right for a binary operator, skipping nested parens/brackets
  function findBinaryOpRight(
    src: string,
    ops: string[]
  ): { op: string; idx: number } | null {
    let depth = 0;
    for (let i = src.length - 1; i >= 0; i--) {
      const c = src[i];
      if (c === ")" || c === "]") depth++;
      if (c === "(" || c === "[") depth--;
      if (depth !== 0) continue;

      for (const op of ops) {
        if (
          src.slice(i, i + op.length) === op &&
          i > 0 // must have a left operand
        ) {
          return { op, idx: i };
        }
      }
    }
    return null;
  }

  // ── Comparison operators (handle multi-char first: >=, <=, !=, ==) ─────────
  const cmpResult = findBinaryOpRight(s, [">=", "<=", "!=", "==", ">", "<"]);
  if (cmpResult) {
    const left = s.slice(0, cmpResult.idx).trim();
    const right = s.slice(cmpResult.idx + cmpResult.op.length).trim();
    if (left && right) {
      return {
        type: "compare",
        left: parseValueToExpr(left),
        op: cmpResult.op,
        right: parseValueToExpr(right),
      };
    }
  }

  // ── Logical operators ──────────────────────────────────────────────────────
  // Simple keyword split (not inside parens)
  const andIdx = s.indexOf(" and ");
  if (andIdx > 0) {
    return {
      type: "and",
      operands: [
        parseValueToExpr(s.slice(0, andIdx)),
        parseValueToExpr(s.slice(andIdx + 5)),
      ],
    };
  }
  const orIdx = s.indexOf(" or ");
  if (orIdx > 0) {
    return {
      type: "or",
      operands: [
        parseValueToExpr(s.slice(0, orIdx)),
        parseValueToExpr(s.slice(orIdx + 4)),
      ],
    };
  }

  // ── Addition / Subtraction ─────────────────────────────────────────────────
  const addResult = findBinaryOpRight(s, ["+", "-"]);
  if (addResult && addResult.idx > 0) {
    const left = s.slice(0, addResult.idx).trim();
    const right = s.slice(addResult.idx + 1).trim();
    if (left && right) {
      if (addResult.op === "+") {
        return { type: "add", operands: [parseValueToExpr(left), parseValueToExpr(right)] };
      } else {
        return { type: "subtract", operands: [parseValueToExpr(left), parseValueToExpr(right)] };
      }
    }
  }

  // ── Multiplication / Division / Modulo ────────────────────────────────────
  const mulResult = findBinaryOpRight(s, ["*", "/", "%"]);
  if (mulResult) {
    const left = s.slice(0, mulResult.idx).trim();
    const right = s.slice(mulResult.idx + 1).trim();
    if (left && right) {
      if (mulResult.op === "*") {
        return { type: "multiply", operands: [parseValueToExpr(left), parseValueToExpr(right)] };
      } else if (mulResult.op === "/") {
        return { type: "divide", operands: [parseValueToExpr(left), parseValueToExpr(right)] };
      } else {
        return { type: "modulo", operands: [parseValueToExpr(left), parseValueToExpr(right)] };
      }
    }
  }

  // ── Index access: obj[index] ───────────────────────────────────────────────
  const indexMatch = s.match(/^(.+)\[([\s\S]+)\]$/);
  if (indexMatch) {
    const objectRaw = indexMatch[1].trim();
    const indexRaw = indexMatch[2].trim();
    if (objectRaw && indexRaw) {
      return {
        type: "index",
        object: parseValueToExpr(objectRaw),
        index: parseValueToExpr(indexRaw),
      };
    }
  }

  // ── Function call: name(args) ──────────────────────────────────────────────
  // Use [\s\S]* instead of the dotAll 's' flag (ES2017 target)
  const callMatch = s.match(/^([a-zA-Z_][a-zA-Z0-9_.]*)\(([\s\S]*)\)$/);
  if (callMatch) {
    const callee = callMatch[1];
    const argsRaw = callMatch[2].trim();
    const args = argsRaw ? splitArgs(argsRaw).map(parseValueToExpr) : [];

    // Handle dotted names as getattr chain + call
    if (callee.includes(".")) {
      const dotIdx = callee.lastIndexOf(".");
      const objStr = callee.slice(0, dotIdx);
      const methodName = callee.slice(dotIdx + 1);
      return {
        type: "call",
        name: { type: "getattr", object: parseValueToExpr(objStr), attr: methodName },
        args,
      };
    }

    // Class instantiation: starts with uppercase
    if (/^[A-Z]/.test(callee)) {
      return { type: "new", class: callee, args };
    }

    return { type: "call", name: callee, args };
  }

  // ── Attribute access: obj.attr (no parens involved) ───────────────────────
  const dotIdx = s.lastIndexOf(".");
  if (dotIdx > 0) {
    const obj = s.slice(0, dotIdx).trim();
    const attr = s.slice(dotIdx + 1).trim();
    if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(attr) && obj) {
      return { type: "getattr", object: parseValueToExpr(obj), attr };
    }
  }


  if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s)) {
    if (s.length <= 20 && (/^[A-Z]/.test(s) || s === s.toUpperCase())) {
      return { type: "literal", value: s };
    }
    return { type: "var", name: s };
  }

  // ── Fallback: treat as string literal ──────────────────────────────────────
  return { type: "literal", value: s };
}

// ─── F-String Parser ──────────────────────────────────────────────────────────

/**
 * Converts a Python f-string template into an AST `add` expression.
 *
 * Example:  "Hello, {name}! You are {age} years old."
 * Produces: { type: "add", operands: [
 *              { type: "literal", value: "Hello, " },
 *              { type: "call", name: "str", args: [{ type: "var", name: "name" }] },
 *              { type: "literal", value: "! You are " },
 *              { type: "call", name: "str", args: [{ type: "var", name: "age" }] },
 *              { type: "literal", value: " years old." }
 *            ]}
 *
 * Variables inside {} are wrapped in str(...) to ensure string concat works
 * even when the variable is a number, boolean, etc.
 */
function parseFString(template: string): ASTExpression {
  const parts: ASTExpression[] = [];
  const regex = /\{([^}]+)\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    // Text before the {expr}
    if (match.index > lastIndex) {
      const text = template.slice(lastIndex, match.index);
      if (text) parts.push({ type: "literal", value: text });
    }
    // The expression inside { }
    const exprText = match[1].trim();
    const innerExpr = parseValueToExpr(exprText);
    parts.push({ type: "call", name: "str", args: [innerExpr] });
    lastIndex = match.index + match[0].length;
  }

  // Trailing text after the last }
  if (lastIndex < template.length) {
    const tail = template.slice(lastIndex);
    if (tail) parts.push({ type: "literal", value: tail });
  }

  if (parts.length === 0) return { type: "literal", value: "" };
  if (parts.length === 1) return parts[0];
  return { type: "add", operands: parts };
}

// ─── Condition string parser ───────────────────────────────────────────────────

/**
 * Parses a condition string from block fields (e.g. "x > 0", "True", "i % 2 == 0").
 * Delegates to parseValueToExpr since the underlying logic is identical.
 */
function parseCondition(raw: string): ASTExpression {
  const s = raw.trim() || "True";
  return parseValueToExpr(s);
}

// ─── Parameter list parser ────────────────────────────────────────────────────

/**
 * Converts a comma-separated parameter string ("a, b, c") to a string array.
 * Empty/blank entries are filtered out.
 */
function parseParams(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

// ─── Children → ASTBlock ─────────────────────────────────────────────────────

/**
 * Recursively converts an array of child BlockData objects into an ASTBlock.
 * Container blocks (if, function, class, loops) store their children here.
 */
function childrenToBlock(children: BlockData[], loopDepth = 0, iterProduct = 1): ASTBlock {
  const MAX_LOOP_DEPTH = 3;
  const MAX_TOTAL_ITERS = 10000;
  const filtered: BlockData[] = [];
  for (const block of children) {
    if ((block.type === "for_range" || block.type === "for_list" || block.type === "while_loop") && loopDepth >= MAX_LOOP_DEPTH) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("codeess:maxLoopDepth", { detail: { block } }));
      }
      continue;
    }
    filtered.push(block);
  }
  const body = convertBlocks(filtered, loopDepth + 1, iterProduct);
  return { type: "block", body };
}

// ─── if / elif / else grouping ────────────────────────────────────────────────

/**
 * Groups consecutive if / elif / else blocks at the same level into a single
 * ASTIf node. Rules:
 *  - An `elif` or `else` that directly follows an `if` or `elif` is
 *    attached to that group.
 *  - An orphan `elif` or `else` (no preceding `if`) is silently dropped.
 *
 * Example (flat block list):
 *   [if_block, elif_block, elif_block, else_block, assign_block]
 * Result:
 *   [ASTIf{branches:[...], else:...}, ASTAssign{...}]
 */
interface IfGroup {
  kind: "if_group";
  ifBlock: BlockData;
  elifBlocks: BlockData[];
  elseBlock: BlockData | null;
}
interface OtherBlock {
  kind: "other";
  block: BlockData;
}
type GroupedItem = IfGroup | OtherBlock;

function groupIfBlocks(blocks: BlockData[]): GroupedItem[] {
  const result: GroupedItem[] = [];

  for (const block of blocks) {
    if (block.type === "elif") {
      const last = result[result.length - 1];
      if (last?.kind === "if_group" && !last.elseBlock) {
        last.elifBlocks.push(block);
        continue;
      }
      // Orphan elif — drop silently
      continue;
    }

    if (block.type === "else") {
      const last = result[result.length - 1];
      if (last?.kind === "if_group" && !last.elseBlock) {
        last.elseBlock = block;
        continue;
      }
      continue;
    }

    if (block.type === "if") {
      result.push({ kind: "if_group", ifBlock: block, elifBlocks: [], elseBlock: null });
      continue;
    }

    result.push({ kind: "other", block });
  }

  return result;
}

// ─── Single Block → ASTStatement[] ───────────────────────────────────────────

function meta(block: BlockData): ASTMeta {
  return { blockType: block.type, fields: { ...block.fields }, blockId: block.id };
}

/**
 * Converts a single BlockData (or IfGroup) into one or more ASTStatement nodes.
 *
 * Returns an array because some blocks generate multiple statements (rare but
 * needed for forward-compatibility with imperative sugar blocks in the future).
 * For most blocks the array has exactly one element.
 */
function blockGroupToStatements(item: GroupedItem, loopDepth = 0, iterProduct = 1): ASTStatement[] {
  if (item.kind === "other") return blockToStatements(item.block, loopDepth, iterProduct);

  // ── if / elif / else group ────────────────────────────────────────────────
  const { ifBlock, elifBlocks, elseBlock } = item;

  const branches: ASTIf["branches"] = [
    {
      condition: parseCondition(ifBlock.fields.condition ?? "True"),
      body: childrenToBlock(ifBlock.children ?? [], loopDepth, iterProduct),
    },
    ...elifBlocks.map((eb) => ({
      condition: parseCondition(eb.fields.condition ?? "True"),
      body: childrenToBlock(eb.children ?? [], loopDepth, iterProduct),
    })),
  ];

  const ifNode: ASTIf = {
    type: "if",
    branches,
    _meta: meta(ifBlock),
  };

  if (elseBlock) {
    ifNode.else = childrenToBlock(elseBlock.children ?? []);
  }

  return [ifNode];
}

function blockToStatements(block: BlockData, loopDepth = 0, iterProduct = 1): ASTStatement[] {
  const f = block.fields;
  const children = block.children ?? [];

  switch (block.type) {
    // ── Variables ────────────────────────────────────────────────────────────
    case "variable_assign": {
      return [
        {
          type: "assign",
          name: f.name || "x",
          value: parseValueToExpr(f.value ?? "0"),
          _meta: meta(block),
        },
      ];
    }

    case "variable_input": {
      return [
        {
          type: "assign",
          name: f.name || "user_input",
          value: {
            type: "call",
            name: "input",
            args: [{ type: "literal", value: f.prompt ?? "Enter a value: " }],
          },
          _meta: meta(block),
        },
      ];
    }

    // ── Loops ─────────────────────────────────────────────────────────────────
    case "for_range": {
      // Ограничение общего количества итераций
      let start = Number(f.start ?? "0");
      let end = Number(f.end ?? "10");
      if (isNaN(start)) start = 0;
      if (isNaN(end)) end = 10;
      let count = Math.max(0, end - start);
      const allowed = Math.floor(10000 / Math.max(1, iterProduct));
      if (count > allowed) {
        end = start + allowed;
        count = allowed;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("codeess:maxTotalIterations", { detail: { block, allowed } }));
        }
      }
      return [
        {
          type: "for_range",
          var: f.variable || "i",
          start: { type: "literal", value: start },
          end: { type: "literal", value: end },
          body: childrenToBlock(children, loopDepth + 1, iterProduct * count),
          _meta: meta(block),
        },
      ];
    }

    case "for_list": {
      // Ограничение общего количества итераций
      let listRaw = f.list || "[]";
      let listLen = 1;
      try {
        const parsed = JSON.parse(listRaw);
        if (Array.isArray(parsed)) listLen = parsed.length;
      } catch { listLen = 1; }
      const allowed = Math.floor(10000 / Math.max(1, iterProduct));
      if (listLen > allowed) {
        // Обрезаем список
        listRaw = JSON.stringify((JSON.parse(listRaw) || []).slice(0, allowed));
        listLen = allowed;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("codeess:maxTotalIterations", { detail: { block, allowed } }));
        }
      }
      return [
        {
          type: "for_each",
          var: f.item || "item",
          iterable: parseValueToExpr(listRaw),
          body: childrenToBlock(children, loopDepth + 1, iterProduct * listLen),
          _meta: meta(block),
        },
      ];
    }

    case "while_loop": {
      // Для while запрещаем, если product уже превышает лимит
      if (iterProduct >= 10000) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("codeess:maxTotalIterations", { detail: { block, allowed: 0 } }));
        }
        return [];
      }
      return [
        {
          type: "while",
          condition: parseCondition(f.condition ?? "True"),
          body: childrenToBlock(children, loopDepth + 1, iterProduct * 10000), // worst case
          _meta: meta(block),
        },
      ];
    }

    // ── Control flow ──────────────────────────────────────────────────────────
    // Note: if / elif / else are handled by groupIfBlocks() and
    // blockGroupToStatements(). An if block arriving here means it was standalone
    // (no elif/else following), and that is handled by convertBlocks() grouping.

    case "def_function": {
      /*
       * User typing "name, age" in params → ["name", "age"]
       */
      const params = parseParams(f.params ?? "");
      return [
        {
          type: "function",
          name: f.name || "my_function",
          params,
          body: childrenToBlock(children),
          _meta: meta(block),
        },
      ];
    }

    case "call_function": {
      const callArgs = (f.args?.trim())
        ? splitArgs(f.args).map(parseValueToExpr)
        : [];
      return [
        {
          type: "expr",
          value: {
            type: "call",
            name: f.name || "my_function",
            args: callArgs,
          },
          _meta: meta(block),
        },
      ];
    }

    case "call_method": {
      // obj.method(args)  →  expr { call { getattr(obj, method), args } }
      const methodArgs = (f.args?.trim())
        ? splitArgs(f.args).map(parseValueToExpr)
        : [];
      return [
        {
          type: "expr",
          value: {
            type: "call",
            name: { type: "getattr", object: { type: "var", name: f.obj || "obj" }, attr: f.method || "my_method" },
            args: methodArgs,
          },
          _meta: meta(block),
        },
      ];
    }

    case "return": {
      return [
        {
          type: "return",
          value: parseValueToExpr(f.value ?? "None"),
          _meta: meta(block),
        },
      ];
    }

    // ── Classes ───────────────────────────────────────────────────────────────
    case "class_def": {
      /*
       * Children are method blocks (method_def, init) converted into
       * FunctionDef statements inside the class body.
       */
      return [
        {
          type: "class",
          name: f.name || "MyClass",
          body: childrenToBlock(children),
          _meta: meta(block),
        },
      ];
    }

    case "method_def": {
      /*
       * Method always has "self" as the first parameter.
       * User-supplied params are appended after "self".
       */
      const extraParams = parseParams(f.params ?? "");
      return [
        {
          type: "function",
          name: f.name || "my_method",
          params: ["self", ...extraParams],
          body: childrenToBlock(children),
          _meta: meta(block),
        },
      ];
    }

    case "init": {
      const extraParams = parseParams(f.params ?? "");
      return [
        {
          type: "function",
          name: "__init__",
          params: ["self", ...extraParams],
          body: childrenToBlock(children),
          _meta: meta(block),
        },
      ];
    }

    // ── Output ────────────────────────────────────────────────────────────────
    case "print": {
      return [
        {
          type: "print",
          value: { type: "literal", value: f.value ?? "" },
          _meta: meta(block),
        },
      ];
    }

    case "print_f": {
      /*
       * Converts the template string into an `add` expression of parts.
       * Example: "Hello, {name}!" →
       *   add(["Hello, ", str(var("name")), "!"])
       */
      return [
        {
          type: "print",
          value: parseFString(f.value ?? ""),
          _meta: meta(block),
        },
      ];
    }

    case "print_var": {
      return [
        {
          type: "print",
          value: parseValueToExpr(f.value ?? "None"),
          _meta: meta(block),
        },
      ];
    }

    case "comment": {
      // Comments have no runtime effect — they are simply skipped.
      return [];
    }

    // ── Classes ────────────────────────────────────────────────────────────────
    case "instantiate": {
      // obj = MyClass(arg1, arg2)
      const rawArgs = f.args?.trim() ?? "";
      const argNodes = rawArgs
        ? splitArgs(rawArgs).map((a) => parseValueToExpr(a.trim()))
        : [];
      return [
        {
          type: "assign",
          name: f.varName ?? "obj",
          value: {
            type: "new",
            class: f.className ?? "MyClass",
            args: argNodes,
          },
          _meta: meta(block),
        },
      ];
    }

    // ── Module imports ────────────────────────────────────────────────────────
    case "import_module": {
      const moduleName = f.module?.trim() ?? "";
      const rawNames = f.names?.trim() ?? "";
      const names = rawNames
        ? rawNames.split(",").map((n) => n.trim()).filter(Boolean)
        : [];
      const alias = f.alias?.trim() || undefined;
      return [{ type: "import_module", module: moduleName, names, ...(alias ? { as: alias } : {}), _meta: meta(block) }];
    }

    // ── Data blocks ───────────────────────────────────────────────────────────
    case "variable_increment": {
      const varName = f.name || "x";
      const by = f.by?.trim() || "1";
      return [{
        type: "assign",
        name: varName,
        value: { type: "add", operands: [{ type: "var", name: varName }, parseValueToExpr(by)] },
        _meta: meta(block),
      }];
    }

    case "json_parse": {
      return [{ type: "json_parse", source: parseValueToExpr(f.source || "json_string"), result: f.result || "data", _meta: meta(block) }];
    }

    case "json_stringify": {
      return [{ type: "json_stringify", value: parseValueToExpr(f.value || "data"), result: f.result || "json_str", _meta: meta(block) }];
    }

    case "csv_parse": {
      return [{ type: "csv_parse", source: parseValueToExpr(f.source || "csv_str"), result: f.result || "rows", _meta: meta(block) }];
    }

    case "http_get": {
      return [{ type: "http_get", url: parseValueToExpr(`"${f.url || "https://api.example.com"}"`), result: f.result || "response", _meta: meta(block) }];
    }

    case "http_post": {
      return [{ type: "http_post", url: parseValueToExpr(`"${f.url || "https://api.example.com"}"`), body: parseValueToExpr(f.body || "data"), result: f.result || "response", _meta: meta(block) }];
    }

    case "break": {
      return [{ type: "break", _meta: meta(block) }];
    }

    case "continue": {
      return [{ type: "continue", _meta: meta(block) }];
    }

    // ── Fallback ──────────────────────────────────────────────────────────────
    default:
      return [];
  }
}

// ─── Main Conversion ──────────────────────────────────────────────────────────

/**
 * Converts a flat list of BlockData (as rendered in the canvas) into a flat
 * list of ASTStatement nodes, after grouping if/elif/else chains.
 */
function convertBlocks(blocks: BlockData[], loopDepth = 0, iterProduct = 1): ASTStatement[] {
  const grouped = groupIfBlocks(blocks);
  return grouped.flatMap((item) => blockGroupToStatements(item, loopDepth, iterProduct));
}

/**
 * Entry point.
 *
 * Takes the full list of top-level BlockData objects from the visual canvas
 * and returns a complete ASTProgram (a root "block" node containing all
 * generated statements).
 *
 * The resulting JSON is sent to the backend as `module.ast_json`, and the
 * backend's `run_from_json()` function parses and executes it.
 *
 * @example
 * const ast = blocksToAST(canvasBlocks);
 * await patchModule(moduleId, { ast_json: ast });
 * const { run } = await createRun(moduleId, {});
 * const result = await pollRun(moduleId, run.id);
 */
export function blocksToAST(blocks: BlockData[]): ASTProgram {
  return {
    type: "block",
    body: convertBlocks(blocks, 0, 1),
  };
}
