from app.ast.expressions import (
    Literal, Var,
    Add, Subtract, Multiply, Divide,
    And, Or, Not,
    Comparison, IfTernary
)
from app.ast.statements import Assign, Print, If, Block
from app.ast.base import Expression, Statement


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
        branches = []
        for branch in data["branches"]:
            condition = build_expression(branch["condition"])
            block = build_block(branch["body"])
            branches.append((condition, block))

        else_block = None
        if "else" in data:
            else_block = build_block(data["else"])

        return If(branches, else_block)

    raise ValueError(f"Unknown statement type: {node_type}")


def build_block(data) -> Block:
    if data["type"] != "block":
        raise ValueError("Expected block")
    
    return Block([
        build_statement(stmt)
        for stmt in data["body"]
    ])