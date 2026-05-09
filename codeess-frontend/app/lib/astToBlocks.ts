/**
 * AST → Blocks reverse converter.
 *
 * Converts an ASTProgram (saved as module.ast_json) back into BlockData[]
 * so the editor can display the existing program visually.
 *
 * Strategy:
 *  • Nodes that carry a `_meta` field (written by astGenerator.ts) are
 *    reconstructed exactly using the stored block type and fields.
 *  • Nodes without `_meta` are matched by their AST type — a best-effort
 *    mapping used for AST imported from outside the Codeess editor.
 */

import type { BlockData, BlockType } from "@/app/components/UI/BlockNode";
import type { ASTStatement, ASTExpression, ASTProgram, ASTMeta } from "./types";

let _idCounter = 500;
const genId = () => `restored_${++_idCounter}`;

// ─── Expression → readable string ─────────────────────────────────────────────

/**
 * Serialises an ASTExpression back into a human-readable string that the
 * block field inputs can display and edit.
 */
export function exprToString(expr: ASTExpression): string {
  if (!expr) return "";

  switch (expr.type) {
    case "literal":
      if (expr.value === null) return "None";
      if (typeof expr.value === "boolean") return expr.value ? "True" : "False";
      if (typeof expr.value === "string") return `"${expr.value}"`;
      return String(expr.value);

    case "var":
      return expr.name;

    case "add":
      return expr.operands.map(exprToString).join(" + ");
    case "subtract":
      return expr.operands.map(exprToString).join(" - ");
    case "multiply":
      return expr.operands.map(exprToString).join(" * ");
    case "divide":
      return expr.operands.map(exprToString).join(" / ");
    case "modulo":
      return expr.operands.map(exprToString).join(" % ");
    case "and":
      return expr.operands.map(exprToString).join(" and ");
    case "or":
      return expr.operands.map(exprToString).join(" or ");
    case "not":
      return `not ${exprToString(expr.value)}`;

    case "compare":
      return `${exprToString(expr.left)} ${expr.op} ${exprToString(expr.right)}`;

    case "call": {
      const callee =
        typeof expr.name === "string" ? expr.name : exprToString(expr.name);
      const args = expr.args.map(exprToString).join(", ");
      return `${callee}(${args})`;
    }

    case "getattr":
      return `${exprToString(expr.object)}.${expr.attr}`;

    case "index":
      return `${exprToString(expr.object)}[${exprToString(expr.index)}]`;

    case "setattr":
      return `${exprToString(expr.object)}.${expr.attr} = ${exprToString(expr.value)}`;

    case "new": {
      const args = expr.args.map(exprToString).join(", ");
      return `${expr.class}(${args})`;
    }

    case "list":
      return `[${expr.elements.map(exprToString).join(", ")}]`;

    case "tuple":
      return `(${expr.elements.map(exprToString).join(", ")})`;

    case "set":
      return `{${expr.elements.map(exprToString).join(", ")}}`;

    case "dict": {
      const pairs = expr.items
        .map(([k, v]) => `${exprToString(k)}: ${exprToString(v)}`)
        .join(", ");
      return `{${pairs}}`;
    }

    case "lambda": {
      const params = expr.params.join(", ");
      return `lambda ${params}: ${exprToString(expr.body)}`;
    }

    case "if_ternary":
      return `${exprToString(expr.then)} if ${exprToString(expr.condition)} else ${exprToString(expr.otherwise)}`;

    default:
      return "";
  }
}

// ─── Statement → BlockData ────────────────────────────────────────────────────

function blockFromMeta(
  meta: ASTMeta,
  childrenBlocks: BlockData[]
): BlockData {
  const type = meta.blockType as BlockType;
  const hasChildren = ["for_range", "for_list", "while_loop", "if", "elif", "else",
    "def_function", "class_def", "method_def", "init"].includes(type);
  return {
    id: genId(),
    type,
    indent: 0,
    fields: meta.fields ?? {},
    children: hasChildren ? childrenBlocks : undefined,
  };
}

/**
 * Converts a single ASTStatement into one or more BlockData entries.
 * Returns an array because `if` statements can expand to if + elif* + else blocks.
 */
function statementToBlocks(stmt: ASTStatement): BlockData[] {
  // ── Use _meta if available (written by astGenerator.ts) ──────────────────
  if ("_meta" in stmt && stmt._meta) {
    const blockType = stmt._meta.blockType as BlockType;
    let childrenAst: ASTStatement[] = [];

    if (stmt.type === "for_range") childrenAst = stmt.body.body;
    else if (stmt.type === "for_each") childrenAst = stmt.body.body;
    else if (stmt.type === "while") childrenAst = stmt.body.body;
    else if (stmt.type === "function") childrenAst = stmt.body.body;
    else if (stmt.type === "class") childrenAst = stmt.body.body;
    else if (stmt.type === "if") {
      // Reconstruct the flat if/elif/else sequence
      const blocks: BlockData[] = [];

      blocks.push({
        id: genId(),
        type: "if",
        indent: 0,
        fields: stmt._meta.fields ?? {},
        children: statementsToBlocks(stmt.branches[0]?.body.body ?? []),
      });

      for (let i = 1; i < stmt.branches.length; i++) {
        const branch = stmt.branches[i];
        blocks.push({
          id: genId(),
          type: "elif",
          indent: 0,
          fields: { condition: exprToString(branch.condition) },
          children: statementsToBlocks(branch.body.body),
        });
      }

      if (stmt.else) {
        blocks.push({
          id: genId(),
          type: "else",
          indent: 0,
          fields: {},
          children: statementsToBlocks(stmt.else.body),
        });
      }

      return blocks;
    }

    const children = statementsToBlocks(childrenAst);

    // For method_def / init, strip the leading "self" from displayed params
    if (blockType === "method_def" || blockType === "init") {
      const rawParams = stmt._meta.fields.params ?? "";
      return [blockFromMeta(
        { ...stmt._meta, fields: { ...stmt._meta.fields, params: rawParams } },
        children
      )];
    }

    return [blockFromMeta(stmt._meta, children)];
  }

  // ── Best-effort: no _meta, infer from AST type ───────────────────────────

  switch (stmt.type) {
    case "assign": {
      // Detect input() calls
      const v = stmt.value;
      if (v.type === "call" && v.name === "input") {
        const prompt = v.args[0]?.type === "literal" ? String(v.args[0].value) : "";
        return [{
          id: genId(), type: "variable_input", indent: 0,
          fields: { name: stmt.name, prompt },
        }];
      }
      // Detect class instantiation: x = MyClass(...)
      if (v.type === "new") {
        const args = (v.args ?? []).map(exprToString).join(", ");
        return [{
          id: genId(), type: "instantiate", indent: 0,
          fields: { varName: stmt.name, className: v.class, args },
        }];
      }
      return [{
        id: genId(), type: "variable_assign", indent: 0,
        fields: { name: stmt.name, value: exprToString(stmt.value) },
      }];
    }

    case "print": {
      const val = exprToString(stmt.value);
      // Heuristic: if the expression contains a str() call it came from an f-string
      const isFString = val.includes("str(");
      return [{
        id: genId(), type: isFString ? "print_f" : "print", indent: 0,
        fields: { value: val },
      }];
    }

    case "for_range":
      return [{
        id: genId(), type: "for_range", indent: 0,
        fields: {
          variable: stmt.var,
          start: exprToString(stmt.start),
          end: exprToString(stmt.end),
        },
        children: statementsToBlocks(stmt.body.body),
      }];

    case "for_each":
      return [{
        id: genId(), type: "for_list", indent: 0,
        fields: { item: stmt.var, list: exprToString(stmt.iterable) },
        children: statementsToBlocks(stmt.body.body),
      }];

    case "while":
      return [{
        id: genId(), type: "while_loop", indent: 0,
        fields: { condition: exprToString(stmt.condition) },
        children: statementsToBlocks(stmt.body.body),
      }];

    case "if": {
      const blocks: BlockData[] = [];
      blocks.push({
        id: genId(), type: "if", indent: 0,
        fields: { condition: exprToString(stmt.branches[0]?.condition) },
        children: statementsToBlocks(stmt.branches[0]?.body.body ?? []),
      });
      for (let i = 1; i < stmt.branches.length; i++) {
        blocks.push({
          id: genId(), type: "elif", indent: 0,
          fields: { condition: exprToString(stmt.branches[i].condition) },
          children: statementsToBlocks(stmt.branches[i].body.body),
        });
      }
      if (stmt.else) {
        blocks.push({
          id: genId(), type: "else", indent: 0,
          fields: {},
          children: statementsToBlocks(stmt.else.body),
        });
      }
      return blocks;
    }

    case "function": {
      const params = stmt.params.filter((p) => p !== "self");
      const blockType: BlockType =
        stmt.name === "__init__" ? "init"
        : stmt.params[0] === "self" ? "method_def"
        : "def_function";
      return [{
        id: genId(), type: blockType, indent: 0,
        fields: { name: stmt.name, params: params.join(", ") },
        children: statementsToBlocks(stmt.body.body),
      }];
    }

    case "class":
      return [{
        id: genId(), type: "class_def", indent: 0,
        fields: { name: stmt.name },
        children: statementsToBlocks(stmt.body.body),
      }];

    case "return":
      return [{
        id: genId(), type: "return", indent: 0,
        fields: { value: exprToString(stmt.value) },
      }];

    case "expr": {
      const v = stmt.value;
      if (v.type === "call") {
        // Detect obj.method(args) — name is a getattr expression
        if (typeof v.name === "object" && v.name?.type === "getattr") {
          const obj = exprToString(v.name.object);
          const method = v.name.attr;
          const args = v.args.map(exprToString).join(", ");
          return [{
            id: genId(), type: "call_method", indent: 0,
            fields: { obj, method, args },
          }];
        }
        const name = typeof v.name === "string" ? v.name : exprToString(v.name);
        const args = v.args.map(exprToString).join(", ");
        return [{
          id: genId(), type: "call_function", indent: 0,
          fields: { name, args },
        }];
      }
      return [];
    }

    case "import_module":
      return [{
        id: genId(), type: "import_module", indent: 0,
        fields: {
          module: (stmt as { module: string }).module ?? "",
          names: Array.isArray((stmt as { names: string[] }).names)
            ? (stmt as { names: string[] }).names.join(", ")
            : "",
          alias: (stmt as { as?: string }).as ?? "",
        },
      }];

    default:
      return [];
  }
}

function statementsToBlocks(stmts: ASTStatement[]): BlockData[] {
  return stmts.flatMap(statementToBlocks);
}

/**
 * Entry point. Converts an ASTProgram back into a flat BlockData[] array
 * suitable for the canvas.
 *
 * @param ast The ast_json from the backend (module.ast_json)
 */
export function astToBlocks(ast: ASTProgram | null | undefined): BlockData[] {
  if (!ast?.body) return [];
  return statementsToBlocks(ast.body);
}
