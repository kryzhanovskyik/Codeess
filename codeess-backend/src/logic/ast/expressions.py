from typing import Any, List
from math import prod

from src.logic.ast.base import Expression
from src.logic.ast.statements import FunctionDef


class Literal(Expression):
    def __init__(self, value: Any):
        self.value = value

    def eval(self, runtime) -> Any:
        return self.value
        

class Var(Expression):
    def __init__(self, name: str):
        self.name = name

    def eval(self, runtime) -> Any:
        return runtime.get(self.name)
    

class Add(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        vals = [op.eval(runtime) for op in self.operands]
        result = vals[0]
        for v in vals[1:]:
            result = result + v
        return result
    
class Subtract(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        if len(self.operands) == 1:
            return self.operands[0].eval(runtime)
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
            return self.operands[0].eval(runtime)
        elif len(self.operands) > 1:
            return self.operands[0].eval(runtime) / prod(op.eval(runtime) for op in self.operands[1:])
        
        return self.operands


class Modulo(Expression):
    def __init__(self, operands: List[Expression]):
        self.operands = operands

    def eval(self, runtime) -> Any:
        if len(self.operands) == 1:
            return self.operands[0].eval(runtime)
        if len(self.operands) > 1:
            result = self.operands[0].eval(runtime)
            for op in self.operands[1:]:
                result = result % op.eval(runtime)
            return result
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
    

class FunctionCall(Expression):
    def __init__(self, name, args: list[Expression]):
        self.name = name  # str or Expression
        self.args = args

    def eval(self, runtime):
        # Support both string and Expression as name
        if isinstance(self.name, str):
            func = runtime.get(self.name)
        else:
            func = self.name.eval(runtime)
        arg_values = [arg.eval(runtime) for arg in self.args]
        from src.logic.ast.statements import FunctionDef, BoundMethod
        # Patch: Safe int conversion for user input
        if func is int and len(arg_values) == 1:
            val = arg_values[0]
            # Try to convert safely
            if isinstance(val, str):
                val = val.strip()
                if val == "":
                    return 0  # or raise ValueError("Empty string for int()")
                try:
                    return int(val)
                except ValueError:
                    raise ValueError(f"Invalid input for int(): '{arg_values[0]}'")
            return int(val)
        # User-defined function
        if isinstance(func, FunctionDef):
            return func.call(runtime, arg_values)
        # Bound instance method
        if isinstance(func, BoundMethod):
            return func.call(runtime, arg_values)
        # Built-in or lambda (no runtime argument)
        if callable(func):
            return func(*arg_values)
        raise TypeError(f"'{self.name}' is not a function")
    

# --- Collection literals ---
class ListLiteral(Expression):
    def __init__(self, elements: list[Expression]):
        self.elements = elements

    def eval(self, runtime):
        return [el.eval(runtime) for el in self.elements]


class DictLiteral(Expression):
    def __init__(self, items: list[tuple[Expression, Expression]]):
        self.items = items

    def eval(self, runtime):
        return {k.eval(runtime): v.eval(runtime) for k, v in self.items}


class SetLiteral(Expression):
    def __init__(self, elements: list[Expression]):
        self.elements = elements

    def eval(self, runtime):
        return set(el.eval(runtime) for el in self.elements)


class TupleLiteral(Expression):
    def __init__(self, elements: list[Expression]):
        self.elements = elements

    def eval(self, runtime):
        return tuple(el.eval(runtime) for el in self.elements)


# --- OOP ---
class NewInstance(Expression):
    def __init__(self, class_name: str, args: list[Expression] = None):
        self.class_name = class_name
        self.args = args or []

    def eval(self, runtime):
        class_def = runtime.get(self.class_name)
        if not hasattr(class_def, "instantiate"):
            raise TypeError(f"'{self.class_name}' is not a class")
        arg_values = [arg.eval(runtime) for arg in self.args]
        return class_def.instantiate(runtime, arg_values)


class GetAttr(Expression):
    def __init__(self, obj: Expression, attr: str):
        self.obj = obj
        self.attr = attr

    def eval(self, runtime):
        obj_val = self.obj.eval(runtime)
        if hasattr(obj_val, 'get_attr'):
            return obj_val.get_attr(self.attr)
        return getattr(obj_val, self.attr)


class SetAttr(Expression):
    def __init__(self, obj: Expression, attr: str, value: Expression):
        self.obj = obj
        self.attr = attr
        self.value = value

    def eval(self, runtime):
        obj_val = self.obj.eval(runtime)
        val = self.value.eval(runtime)
        if hasattr(obj_val, 'set_attr'):
            obj_val.set_attr(self.attr, val)
        else:
            setattr(obj_val, self.attr, val)
        return val


class Index(Expression):
    def __init__(self, obj: Expression, index: Expression):
        self.obj = obj
        self.index = index

    def eval(self, runtime):
        return self.obj.eval(runtime)[self.index.eval(runtime)]


class Lambda(Expression):
    def __init__(self, params: list[str], body: Expression):
        self.params = params
        self.body = body

    def eval(self, runtime):
        # Return a callable capturing the current runtime (closure)
        def _lambda_func(*args):
            runtime.push_scope()
            try:
                for param, arg in zip(self.params, args):
                    runtime.set(param, arg)
                return self.body.eval(runtime)
            finally:
                runtime.pop_scope()
        return _lambda_func
