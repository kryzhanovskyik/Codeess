from app.ast.expressions import Literal, Var, Add
from app.ast.statements import Assign, Print
from app.ast.base import Expression, Statement


def build_expression(data) -> Expression:
    node_type = data["type"]

    if node_type == "literal":
        return Literal(data["value"])

    if node_type == "var":
        return Var(data["name"])

    if node_type == "add":
        return Add([build_expression(x) for x in data["operands"]])

    raise ValueError(f"Unknown expression type: {node_type}")


def build_statement(data) -> Statement:
    node_type = data["type"]

    if node_type == "assign":
        return Assign(data["name"], build_expression(data["value"]))

    if node_type == "print":
        return Print(build_expression(data["value"]))

    raise ValueError(f"Unknown statement type: {node_type}")