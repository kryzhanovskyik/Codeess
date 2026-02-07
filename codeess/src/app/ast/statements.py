from .base import Statement, Expression


class Assign(Statement):
    def __init__(self, name: str, value: Expression):
        self.name = name
        self.value = value

    def execute(self, runtime):
        runtime.variables[self.name] = self.value.eval(runtime)

class Print(Statement):
    def __init__(self, value: Expression):
        self.value = value

    def execute(self, runtime):
        runtime.output.append(str(self.value.eval(runtime)))

class Block:
    def __init__(self, body):
        self.body = body

    def execute(self, runtime):
        for stmt in self.body:
            stmt.execute(runtime)

class If(Statement):
    def __init__(self, branches, else_block=None):
        self.branches = branches
        self.else_block = else_block

    def execute(self, runtime):
        for cond, block in self.branches:
            if cond.eval(runtime):
                block.execute(runtime)
                return
            
        if self.else_block:
            self.else_block.execute(runtime)