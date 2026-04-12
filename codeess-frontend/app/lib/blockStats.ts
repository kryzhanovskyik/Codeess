import type { ASTProgram, ASTStatement } from "./types";

export interface BlockCategoryStat {
  label: string;
  color: string;
  count: number;
}

const CATEGORIES: { label: string; color: string; types: string[] }[] = [
  { label: "Variables", color: "#f59e0b", types: ["assign"] },
  { label: "Loops",     color: "#22c55e", types: ["for_range", "for_each", "while", "repeat", "break", "continue"] },
  { label: "Conditions",color: "#3b82f6", types: ["if"] },
  { label: "Functions", color: "#a855f7", types: ["function", "return", "expr"] },
  { label: "Classes",   color: "#f43f5e", types: ["class"] },
  { label: "Output",    color: "#06b6d4", types: ["print"] },
  { label: "Imports",   color: "#6366f1", types: ["import_module"] },
  { label: "Data",      color: "#0ea5e9", types: ["json_parse", "json_stringify", "csv_parse", "http_get", "http_post"] },
];

function countStatements(stmts: ASTStatement[], counts: Record<string, number>) {
  for (const stmt of stmts) {
    counts[stmt.type] = (counts[stmt.type] ?? 0) + 1;
    // recurse into children
    const children: ASTStatement[][] = [];
    if ("body" in stmt && stmt.body && typeof stmt.body === "object") {
      const body = (stmt.body as { body?: ASTStatement[] }).body;
      if (Array.isArray(body)) children.push(body);
    }
    if ("branches" in stmt && Array.isArray((stmt as { branches?: unknown }).branches)) {
      const branches = (stmt as { branches: { body: { body: ASTStatement[] } }[] }).branches;
      for (const b of branches) {
        if (b.body?.body) children.push(b.body.body);
      }
    }
    if ("else" in stmt && (stmt as { else?: { body?: ASTStatement[] } }).else?.body) {
      children.push((stmt as { else: { body: ASTStatement[] } }).else.body);
    }
    for (const child of children) {
      countStatements(child, counts);
    }
  }
}

export function countASTBlocks(ast: ASTProgram | null | undefined): BlockCategoryStat[] {
  if (!ast?.body) return [];
  const counts: Record<string, number> = {};
  countStatements(ast.body as ASTStatement[], counts);

  const result: BlockCategoryStat[] = [];
  for (const cat of CATEGORIES) {
    const count = cat.types.reduce((sum, t) => sum + (counts[t] ?? 0), 0);
    if (count > 0) result.push({ label: cat.label, color: cat.color, count });
  }
  return result;
}

export function totalBlocks(stats: BlockCategoryStat[]): number {
  return stats.reduce((s, c) => s + c.count, 0);
}
