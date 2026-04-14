/**
 * Converts the visual block tree into readable Python source code.
 * Used by the "Show Python" panel in the editor.
 */

import type { BlockData } from "@/app/components/UI/BlockNode";

function ind(depth: number): string {
  return "    ".repeat(depth);
}

function childLines(children: BlockData[] | undefined, depth: number): string[] {
  if (!children?.length) return [`${ind(depth + 1)}pass`];
  return blocksToPythonLines(children, depth + 1);
}

function joinParams(raw: string | undefined): string {
  return (raw ?? "").split(",").map((p) => p.trim()).filter(Boolean).join(", ");
}

function blocksToPythonLines(blocks: BlockData[], depth: number): string[] {
  const lines: string[] = [];

  for (const block of blocks) {
    const d = ind(depth);
    const f = block.fields;

    switch (block.type) {
      // ── Variables ────────────────────────────────────────────────────────────
      case "variable_assign":
        lines.push(`${d}${f.name || "x"} = ${f.value || "0"}`);
        break;

      case "variable_input":
        lines.push(`${d}${f.name || "value"} = input("${f.prompt || "Enter: "}")`);
        break;

      case "variable_increment":
        lines.push(`${d}${f.name || "x"} += ${f.by || "1"}`);
        break;

      // ── Loops ────────────────────────────────────────────────────────────────
      case "for_range":
        lines.push(`${d}for ${f.variable || "i"} in range(${f.start || "0"}, ${f.end || "10"}):`);
        lines.push(...childLines(block.children, depth));
        break;

      case "for_list":
        lines.push(`${d}for ${f.item || "item"} in ${f.list || "my_list"}:`);
        lines.push(...childLines(block.children, depth));
        break;

      case "while_loop":
        lines.push(`${d}while ${f.condition || "True"}:`);
        lines.push(...childLines(block.children, depth));
        break;

      // ── Conditions ───────────────────────────────────────────────────────────
      case "if":
        lines.push(`${d}if ${f.condition || "x > 0"}:`);
        lines.push(...childLines(block.children, depth));
        break;

      case "elif":
        lines.push(`${d}elif ${f.condition || "x == 0"}:`);
        lines.push(...childLines(block.children, depth));
        break;

      case "else":
        lines.push(`${d}else:`);
        lines.push(...childLines(block.children, depth));
        break;

      // ── Functions ────────────────────────────────────────────────────────────
      case "def_function":
        lines.push(`${d}def ${f.name || "my_function"}(${joinParams(f.params)}):`);
        lines.push(...childLines(block.children, depth));
        break;

      case "call_function":
        lines.push(`${d}${f.name || "my_function"}(${f.args || ""})`);
        break;

      case "call_method":
        lines.push(`${d}${f.obj || "obj"}.${f.method || "method"}(${f.args || ""})`);
        break;

      case "return":
        lines.push(`${d}return ${f.value || "None"}`);
        break;

      // ── Classes ──────────────────────────────────────────────────────────────
      case "class_def": {
        const parent = f.parent ? `(${f.parent})` : "";
        lines.push(`${d}class ${f.name || "MyClass"}${parent}:`);
        lines.push(...childLines(block.children, depth));
        break;
      }

      case "method_def": {
        const params = f.params ? `self, ${joinParams(f.params)}` : "self";
        lines.push(`${d}def ${f.name || "my_method"}(${params}):`);
        lines.push(...childLines(block.children, depth));
        break;
      }

      case "init": {
        const params = f.params ? `self, ${joinParams(f.params)}` : "self";
        lines.push(`${d}def __init__(${params}):`);
        lines.push(...childLines(block.children, depth));
        break;
      }

      case "instantiate":
        lines.push(`${d}${f.varName || "obj"} = ${f.className || "MyClass"}(${f.args || ""})`);
        break;

      // ── Output ───────────────────────────────────────────────────────────────
      case "print":
        lines.push(`${d}print("${f.value || "Hello, World!"}")`);
        break;

      case "print_f":
        lines.push(`${d}print(f"${f.value || "Value: {x}"}")`);
        break;

      case "print_var":
        lines.push(`${d}print(${f.value || "my_variable"})`);
        break;

      case "comment":
        lines.push(`${d}# ${f.text || "comment"}`);
        break;

      // ── Imports ──────────────────────────────────────────────────────────────
      case "import_module":
        if (f.names?.trim()) {
          lines.push(`${d}from ${f.module || "module"} import ${f.names.trim()}`);
        } else if (f.alias?.trim()) {
          lines.push(`${d}import ${f.module || "module"} as ${f.alias.trim()}`);
        } else {
          lines.push(`${d}import ${f.module || "module"}`);
        }
        break;

      // ── Data blocks ──────────────────────────────────────────────────────────
      case "json_parse":
        lines.push(`${d}${f.result || "data"} = json.loads(${f.source || "json_string"})`);
        break;

      case "json_stringify":
        lines.push(`${d}${f.result || "json_str"} = json.dumps(${f.value || "data"})`);
        break;

      case "csv_parse":
        lines.push(`${d}${f.result || "rows"} = list(csv.DictReader(io.StringIO(${f.source || "csv_str"})))`);
        break;

      case "http_get":
        lines.push(`${d}${f.result || "response"} = requests.get("${f.url || "https://api.example.com"}", timeout=10).json()`);
        break;

      case "http_post":
        lines.push(`${d}${f.result || "response"} = requests.post("${f.url || "https://api.example.com"}", json=${f.body || "data"}, timeout=10).json()`);
        break;

      case "break":
        lines.push(`${d}break`);
        break;

      case "continue":
        lines.push(`${d}continue`);
        break;

      default:
        break;
    }
  }

  return lines;
}

export function blocksToPython(blocks: BlockData[]): string {
  if (blocks.length === 0) return "# Empty module — drag blocks to get started\n";
  return blocksToPythonLines(blocks, 0).join("\n") + "\n";
}
