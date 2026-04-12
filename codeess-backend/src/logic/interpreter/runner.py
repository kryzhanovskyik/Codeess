import json

from src.logic.ast.program import Program
from src.logic.parser.factory import build_statement


def run_from_json(
    ast_json: dict,
    inputs: list[str] | None = None,
    project_modules: dict | None = None,
):
    body = [build_statement(stmt) for stmt in ast_json["body"]]
    program = Program(body)
    return program.run(inputs=inputs, project_modules=project_modules)
