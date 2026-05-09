// ─── Backend API Types ─────────────────────────────────────────────────────────

export interface UserReadSchema {
  id: string;
  email: string;
  username: string;
  created_at: string;
}

export interface ProjectReadSchema {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  modules: ModuleReadSchema[];
  created_at: string;
  updated_at: string;
}

export interface ModuleReadSchema {
  id: string;
  project_id: string;
  name: string;
  description?: string | null;
  ast_json?: ASTProgram | null;
  created_at: string;
  updated_at: string;
}

export interface RunReadSchema {
  id: string;
  module_id: string;
  status: "pending" | "running" | "done" | "failed";
  input_json: Record<string, unknown>;
  output_json?: { output: string[] } | null;
  errors?: string | null;
  created_at: string;
  finished_at?: string | null;
}

export interface ScheduledRunReadSchema {
  id: string;
  module_id: string;
  user_id: string;
  schedule_type: "hourly" | "daily" | "weekly";
  schedule_hour?: number | null;
  schedule_minute?: number | null;
  schedule_weekday?: number | null;
  is_active: boolean;
  last_run_at?: string | null;
  next_run_at?: string | null;
  created_at: string;
}

// ─── AST Node Types ────────────────────────────────────────────────────────────

/**
 * Every AST node MAY carry _meta so the frontend can reconstruct
 * visual blocks from a saved ast_json.
 */
export interface ASTMeta {
  blockType: string;
  fields: Record<string, string>;
  blockId?: string;
  childrenCount?: number;
}

export interface ASTProgram {
  type: "block";
  body: ASTStatement[];
}

// ── Expressions ─────────────────────────────────────────────────────────────

export type ASTExpression =
  | { type: "literal"; value: string | number | boolean | null }
  | { type: "var"; name: string }
  | { type: "add"; operands: ASTExpression[] }
  | { type: "subtract"; operands: ASTExpression[] }
  | { type: "multiply"; operands: ASTExpression[] }
  | { type: "divide"; operands: ASTExpression[] }
  | { type: "modulo"; operands: ASTExpression[] }
  | { type: "and"; operands: ASTExpression[] }
  | { type: "or"; operands: ASTExpression[] }
  | { type: "not"; value: ASTExpression }
  | { type: "compare"; left: ASTExpression; op: string; right: ASTExpression }
  | { type: "if_ternary"; condition: ASTExpression; then: ASTExpression; otherwise: ASTExpression }
  | { type: "call"; name: string | ASTExpression; args: ASTExpression[] }
  | { type: "lambda"; params: string[]; body: ASTExpression }
  | { type: "list"; elements: ASTExpression[] }
  | { type: "dict"; items: [ASTExpression, ASTExpression][] }
  | { type: "set"; elements: ASTExpression[] }
  | { type: "tuple"; elements: ASTExpression[] }
  | { type: "new"; class: string; args: ASTExpression[] }
  | { type: "getattr"; object: ASTExpression; attr: string }
  | { type: "setattr"; object: ASTExpression; attr: string; value: ASTExpression }
  | { type: "index"; object: ASTExpression; index: ASTExpression };

// ── Statements ──────────────────────────────────────────────────────────────

export type ASTStatement =
  | ASTAssign
  | ASTPrint
  | ASTBlock
  | ASTIf
  | ASTWhile
  | ASTRepeat
  | ASTForRange
  | ASTForEach
  | ASTBreak
  | ASTContinue
  | ASTReturn
  | ASTRaise
  | ASTFunctionDef
  | ASTClassDef
  | ASTExprStatement
  | ASTImport
  | ASTImportModule
  | ASTJsonParse
  | ASTJsonStringify
  | ASTCsvParse
  | ASTHttpGet
  | ASTHttpPost;

export interface ASTAssign {
  type: "assign";
  name: string;
  value: ASTExpression;
  _meta?: ASTMeta;
}

export interface ASTPrint {
  type: "print";
  value: ASTExpression;
  _meta?: ASTMeta;
}

export interface ASTBlock {
  type: "block";
  body: ASTStatement[];
  _meta?: ASTMeta;
}

export interface ASTIf {
  type: "if";
  branches: Array<{ condition: ASTExpression; body: ASTBlock }>;
  else?: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTWhile {
  type: "while";
  condition: ASTExpression;
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTRepeat {
  type: "repeat";
  times: ASTExpression;
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTForRange {
  type: "for_range";
  var: string;
  start: ASTExpression;
  end: ASTExpression;
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTForEach {
  type: "for_each";
  var: string;
  iterable: ASTExpression;
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTBreak { type: "break"; _meta?: ASTMeta }
export interface ASTContinue { type: "continue"; _meta?: ASTMeta }

export interface ASTReturn {
  type: "return";
  value: ASTExpression;
  _meta?: ASTMeta;
}

export interface ASTRaise {
  type: "raise";
  message: ASTExpression;
  _meta?: ASTMeta;
}

export interface ASTFunctionDef {
  type: "function";
  name: string;
  params: string[];
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTClassDef {
  type: "class";
  name: string;
  body: ASTBlock;
  _meta?: ASTMeta;
}

export interface ASTExprStatement {
  type: "expr";
  value: ASTExpression;
  _meta?: ASTMeta;
}

export interface ASTImport {
  type: "import";
  module: string;
  as?: string;
  _meta?: ASTMeta;
}

export interface ASTImportModule {
  type: "import_module";
  module: string;
  names: string[];
  as?: string;
  _meta?: ASTMeta;
}

export interface ASTJsonParse {
  type: "json_parse";
  source: ASTExpression;
  result: string;
  _meta?: ASTMeta;
}

export interface ASTJsonStringify {
  type: "json_stringify";
  value: ASTExpression;
  result: string;
  _meta?: ASTMeta;
}

export interface ASTCsvParse {
  type: "csv_parse";
  source: ASTExpression;
  result: string;
  _meta?: ASTMeta;
}

export interface ASTHttpGet {
  type: "http_get";
  url: ASTExpression;
  result: string;
  _meta?: ASTMeta;
}

export interface ASTHttpPost {
  type: "http_post";
  url: ASTExpression;
  body: ASTExpression;
  result: string;
  _meta?: ASTMeta;
}
