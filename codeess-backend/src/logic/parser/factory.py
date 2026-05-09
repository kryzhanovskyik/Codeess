from src.logic.ast.expressions import (
    Literal, Var,
    Add, Subtract, Multiply, Divide, Modulo,
    And, Or, Not,
    Comparison, IfTernary,
    ListLiteral, SetLiteral, TupleLiteral, DictLiteral,
    FunctionCall, Lambda,
    NewInstance, GetAttr, SetAttr, Index,
)
from src.logic.ast.statements import (
    Assign, Print,
    If, Block, TryExcept, ExceptHandler,
    While, Repeat, ForRange, ForEach,
    Break, Continue,
    Return, Raise,
    ExprStatement, ClassDef, FunctionDef,
    Import, ImportModule,
    JsonParse, JsonStringify, CsvParse, HttpGet, HttpPost,
)
from src.logic.ast.base import Expression, Statement


def build_expression(data) -> Expression:
    node_type = data["type"]

    if node_type == "literal":
        return Literal(data["value"])
    

    if node_type == "var":
        return Var(data["name"])
    

    if node_type == "add":
        return Add([build_expression(op) for op in data["operands"]])
    
    if node_type == "subtract":
        return Subtract([build_expression(op) for op in data["operands"]])
    
    if node_type == "multiply":
        return Multiply([build_expression(op) for op in data["operands"]])
    
    if node_type == "divide":
        return Divide([build_expression(op) for op in data["operands"]])

    if node_type == "modulo":
        return Modulo([build_expression(op) for op in data["operands"]])
    

    if node_type == "and":
        return And([build_expression(op) for op in data["operands"]])

    if node_type == "or":
        return Or([build_expression(op) for op in data["operands"]])
    
    if node_type == "not":
        return Not(build_expression(data["value"]))
    

    if node_type == "compare":
        return Comparison(
            build_expression(data["left"]),
            data["op"],
            build_expression(data["right"])
        )
    
    if node_type == "if_ternary":
        return IfTernary(
            build_expression(data["condition"]),
            build_expression(data["then"]),
            build_expression(data["otherwise"])
        )

    if node_type == "call":
        name_expr = data["name"]
        if isinstance(name_expr, dict):
            name_expr = build_expression(name_expr)
        return FunctionCall(
            name_expr,
            [build_expression(arg) for arg in data.get("args", [])]
        )

    if node_type == "list":
        return ListLiteral([build_expression(el) for el in data["elements"]])

    if node_type == "dict":
        return DictLiteral([
            (build_expression(kv[0]), build_expression(kv[1]))
            for kv in data["items"]
        ])

    if node_type == "set":
        return SetLiteral([build_expression(el) for el in data["elements"]])

    if node_type == "tuple":
        return TupleLiteral([build_expression(el) for el in data["elements"]])

    if node_type == "new":
        return NewInstance(data["class"], [build_expression(arg) for arg in data.get("args", [])])

    if node_type == "getattr":
        return GetAttr(build_expression(data["object"]), data["attr"])

    if node_type == "setattr":
        return SetAttr(build_expression(data["object"]), data["attr"], build_expression(data["value"]))

    if node_type == "index":
        return Index(build_expression(data["object"]), build_expression(data["index"]))

    if node_type == "lambda":
        return Lambda(data["params"], build_expression(data["body"]))

    raise ValueError(f"Unknown expression type: {node_type}")


def build_statement(data) -> Statement:
    stmt = _build_statement_inner(data)
    _attach_block_id(stmt, data)
    return stmt


def _build_statement_inner(data) -> Statement:
    node_type = data["type"]

    if node_type == "assign":
        return Assign(data["name"], build_expression(data["value"]))

    if node_type == "print":
        return Print(build_expression(data["value"]))
    
    if node_type == "if":
        branches = [
            (build_expression(b["condition"]), build_block(b["body"]))
            for b in data["branches"]
        ]
        else_block = build_block(data["else"]) if data.get("else") else None
        return If(branches, else_block)
    
    if node_type == "while":
        return While(
            build_expression(data["condition"]),
            build_block(data["body"])
        )

    if node_type == "for_range":
        # {"type": "for_range", "var": "i", "start": <expr>, "end": <expr>, "body": <block>}
        return ForRange(
            data["var"],
            build_expression(data["start"]),
            build_expression(data["end"]),
            build_block(data["body"])
        )

    if node_type == "for_each":
        # {"type": "for_each", "var": "item", "iterable": <expr>, "body": <block>}
        return ForEach(
            data["var"],
            build_expression(data["iterable"]),
            build_block(data["body"])
        )

    if node_type == "repeat":
        return Repeat(
            build_expression(data["times"]),
            build_block(data["body"])
        )
    
    if node_type == "break":
        return Break()
    
    if node_type == "continue":
        return Continue()
    
    if node_type == "return":
        return Return(build_expression(data["value"]))
    
    if node_type == "raise":
        return Raise(build_expression(data["message"]))

    if node_type == "function":
        return FunctionDef(
            data["name"],
            data.get("params", []),
            build_block(data["body"])
        )

    if node_type == "try":
        except_handlers = []
        for h in data.get("except", []):
            exc_type = None
            var_name = h.get("var")
            handler_body = build_block(h["body"])
            except_handlers.append(ExceptHandler(exc_type, var_name, handler_body))
        else_body = build_block(data["else"]) if data.get("else") else None
        finally_body = build_block(data["finally"]) if data.get("finally") else None
        return TryExcept(
            build_block(data["body"]),
            except_handlers,
            else_body,
            finally_body
        )
    
    if node_type == "expr":
        return ExprStatement(build_expression(data["value"]))
    
    if node_type == "class":
        # {"type": "class", "name": ..., "body": ...}
        return ClassDef(data["name"], build_block(data["body"]))
    
    if node_type == "import":
        return Import(data["module"], data.get("as"))

    if node_type == "import_module":
        names = data.get("names", [])
        if isinstance(names, str):
            # Defensive: handle comma-separated string if serialised that way
            names = [n.strip() for n in names.split(",") if n.strip()]
        return ImportModule(data["module"], names, as_name=data.get("as"))

    if node_type == "json_parse":
        return JsonParse(build_expression(data["source"]), data["result"])

    if node_type == "json_stringify":
        return JsonStringify(build_expression(data["value"]), data["result"])

    if node_type == "csv_parse":
        return CsvParse(build_expression(data["source"]), data["result"])

    if node_type == "http_get":
        return HttpGet(build_expression(data["url"]), data["result"])

    if node_type == "http_post":
        return HttpPost(build_expression(data["url"]), build_expression(data["body"]), data["result"])

    raise ValueError(f"Unknown statement type: {node_type}")


def _attach_block_id(stmt: Statement, data: dict) -> Statement:
    """Copy blockId from _meta onto the statement so errors can reference it."""
    meta = data.get("_meta")
    if meta and isinstance(meta, dict):
        stmt.block_id = meta.get("blockId")
    return stmt


def build_block(data) -> Block:
    if data["type"] != "block":
        raise ValueError("Expected block")
    
    return Block([
        build_statement(stmt)
        for stmt in data["body"]
    ])
