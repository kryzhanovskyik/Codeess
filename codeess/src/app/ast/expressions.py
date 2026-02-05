from typing import Any, List
from math import prod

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
    
class Subtract(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        return self.operands[0].eval(runtime) - sum(op.eval(runtime) for op in self.operands[1:])
    
class Multiply(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        return prod(op.eval(runtime) for op in self.operands)
    
class Divide(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        return self.operands[0].eval(runtime) / prod(op.eval(runtime) for op in self.operands[1:])