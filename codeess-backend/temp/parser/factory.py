from temp.ast.expressions import (
    Literal, Var,
    Add, Subtract, Multiply, Divide,
    And, Or, Not,
    Comparison, IfTernary,
)
from temp.ast.statements import (
    Assign, Print, If, Block,
    While, Repeat,
    Break, Continue,
    Return, Raise,
)
from temp.ast.base import Expression, Statement


def build_expression(data) -> Expression:
    node_type = data["type"]

    if node_type == "literal":
        return Literal(data["value"])
    

    if node_type == "var":
        return Var(data["name"])
    

    if node_type == "add":
        return Add([build_expression(op) for op in data["operands"]])
    
    if node_type == "subtrack":
        return Subtract([build_expression(op) for op in data["operands"]])
    
    if node_type == "multiply":
        return Multiply([build_expression(op) for op in data["operands"]])
    
    if node_type == "divide":
        return Divide([build_expression(op) for op in data["operands"]])
    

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

    raise ValueError(f"Unknown expression type: {node_type}")


def build_statement(data) -> Statement:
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

    raise ValueError(f"Unknown statement type: {node_type}")


def build_block(data) -> Block:
    if data["type"] != "block":
        raise ValueError("Expected block")
    
    return Block([
        build_statement(stmt)
        for stmt in data["body"]
    ])