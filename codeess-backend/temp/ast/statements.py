from temp.ast.base import Statement, Expression
from temp.ast.exceptions import BreakSignal, ContinueSignal, ReturnSignal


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


class Break(Statement):
    def execute(self, runtime):
        raise BreakSignal()
    
class Continue(Statement):
    def execute(self, runtime):
        raise ContinueSignal()


class While(Statement):
    def __init__(self, condition, body, max_iter=10_000):
        self.condition = condition
        self.body = body
        self.max_iter = max_iter

    def execute(self, runtime):
        count = 0
        while self.condition.eval(runtime):
            if count >= self.max_iter:
                raise RuntimeError("Infinite loop protection")
            
            try:
                self.body.execute(runtime)
            except BreakSignal:
                break
            except ContinueSignal:
                pass

            count += 1

class Repeat(Statement):
    def __init__(self, times, body):
        self.times = times
        self.body = body

    def execute(self, runtime):
        n = self.times.eval(runtime)

        for _ in range(n):
            try:
                self.body.execute(runtime)
            except BreakSignal:
                break
            except ContinueSignal:
                continue


class Return(Statement):
    def __init__(self, value):
        self.value = value

    def execute(self, runtime):
        raise ReturnSignal(self.value.eval(runtime))
    

class Raise(Statement):
    def __init__(self, message):
        self.message = message

    def execute(self, runtime):
        raise RuntimeError(self.message.eval(runtime))