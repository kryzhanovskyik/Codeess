from src.logic.runtime.runtime import Runtime
from src.logic.ast.base import Statement


class Program:
    def __init__(self, body: list[Statement]):
        self.body = body

    def run(self) -> Runtime:
        runtime = Runtime()
        for stmt in self.body:
            stmt.execute(runtime)
        return runtime