from src.logic.runtime.runtime import Runtime
from src.logic.ast.base import Statement


class Program:
    def __init__(self, body: list[Statement]):
        self.body = body

    def run(
        self,
        inputs: list[str] | None = None,
        project_modules: dict | None = None,
    ) -> Runtime:
        runtime = Runtime(inputs=inputs, project_modules=project_modules)
        for stmt in self.body:
            try:
                stmt.execute(runtime)
            except Exception as e:
                if not hasattr(e, 'block_id'):
                    e.block_id = getattr(stmt, 'block_id', None)
                raise
        return runtime