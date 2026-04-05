from typing import Any, List
from math import prod

from temp.ast.base import Expression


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
        if len(self.operands) == 1:
            return self.operands[0]
        elif len(self.operands) > 1:
            return self.operands[0].eval(runtime) - sum(op.eval(runtime) for op in self.operands[1:])

        return self.operands

class Multiply(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        return prod(op.eval(runtime) for op in self.operands)
    
class Divide(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        if len(self.operands) == 1:
            return self.operands[0]
        elif len(self.operands) > 1:
            return self.operands[0].eval(runtime) / prod(op.eval(runtime) for op in self.operands[1:])
        
        return self.operands
    

class And(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> bool:
        for op in self.operands:
            if not op.eval(runtime):
                return False
        return True
    
class Or(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> bool:
        for op in self.operands:
            if op.eval(runtime):
                return True
        return False
    
class Not(Expression):
    def __init__(self, value: Expression):
        self.value = value

    def eval(self, runtime) -> bool:
        return not self.value.eval(runtime)
    

class Comparison(Expression):
    OPS = {
        ">": lambda l, r: l > r,
        "<": lambda l, r: l < r,
        "==": lambda l, r: l == r,
        "!=": lambda l, r: l != r,
        ">=": lambda l, r: l >= r,
        "<=": lambda l, r: l <= r,
    }

    def __init__(self, left: Expression, op: str, right: Expression):
        self.left = left
        self.op = op
        self.right = right

    def eval(self, runtime) -> bool:
        left = self.left.eval(runtime)
        right = self.right.eval(runtime)

        try:
            return self.OPS[self.op](left, right)
        except KeyError:
            raise ValueError(f"Unknown comparison operator: {self.op}")

class IfTernary(Expression):
    def __init__(self, condition, then, otherwise):
        self.condition = condition
        self.then = then
        self.otherwise = otherwise

    def eval(self, runtime):
        if self.condition.eval(runtime):
            return self.then.eval(runtime)
        return self.otherwise.eval(runtime)