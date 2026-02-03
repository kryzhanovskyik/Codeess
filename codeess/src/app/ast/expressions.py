from typing import Any, List

from .base import Expression


class Literal(Expression):
    def __init__(self, value: Any):
        self.value = value

    def eval(self, runtime) -> Any:
        return self.value
        
class Var(Expression):
    def __init__(self, name: str):
        self.name = name

    def eval(self, runtime) -> Any:
        return runtime.variables[self.name]
    
class Add(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        return sum(op.eval(runtime) for op in self.operands)