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