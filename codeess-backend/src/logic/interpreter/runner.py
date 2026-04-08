import json

from src.logic.ast.program import Program
from src.logic.parser.factory import build_statement


def run_from_json(ast_json: dict):
    body = [build_statement(stmt) for stmt in ast_json["body"]]
    program = Program(body)
    return program.run()

with open("codeess-backend/test_ast.json", "r", encoding="utf-8") as f:
    ast_json = json.load(f)

output = run_from_json(ast_json)
print(output.output)
