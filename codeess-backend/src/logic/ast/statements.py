from src.logic.ast.base import Statement, Expression
from src.logic.ast.exceptions import BreakSignal, ContinueSignal, ReturnSignal
import re as _re

_SAFE_URL_RE = _re.compile(r'^https?://', _re.I)
_PRIVATE_URL_RE = _re.compile(
    r'^https?://(localhost|127\.|0\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)',
    _re.I,
)

class StatementBase(Statement):
    def _step(self, runtime):
        if hasattr(runtime, '_steps_executed'):
            runtime._steps_executed += 1
            if runtime._steps_executed > getattr(runtime, '_max_steps', 1_000_000):
                raise RuntimeError("Global step limit exceeded (possible infinite or too deep loop)")
from src.logic.ast.base import Statement, Expression
from src.logic.ast.exceptions import BreakSignal, ContinueSignal, ReturnSignal
import re as _re

_SAFE_URL_RE = _re.compile(r'^https?://', _re.I)
_PRIVATE_URL_RE = _re.compile(
    r'^https?://(localhost|127\.|0\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)',
    _re.I,
)


class Assign(StatementBase):
    def __init__(self, name: str, value: Expression):
        self.name = name
        self.value = value

    def execute(self, runtime):
        self._step(runtime)
        val = self.value.eval(runtime)
        if '.' in self.name:
            obj_name, attr = self.name.split('.', 1)
            obj = runtime.get(obj_name)
            if hasattr(obj, 'set_attr'):
                obj.set_attr(attr, val)
            else:
                setattr(obj, attr, val)
        else:
            runtime.set(self.name, val)

class Print(StatementBase):
    def __init__(self, value: Expression):
        self.value = value

    def execute(self, runtime):
        self._step(runtime)
        runtime.output.append(str(self.value.eval(runtime)))

class Block(StatementBase):
    def __init__(self, body):
        self.body = body

    def execute(self, runtime):
        self._step(runtime)
        runtime.push_scope()
        try:
            for stmt in self.body:
                try:
                    stmt.execute(runtime)
                except (BreakSignal, ContinueSignal, ReturnSignal):
                    raise
                except Exception as e:
                    if not hasattr(e, 'block_id'):
                        e.block_id = getattr(stmt, 'block_id', None)
                    raise
        finally:
            runtime.pop_scope()

class If(StatementBase):
    def __init__(self, branches, else_block=None):
        self.branches = branches
        self.else_block = else_block

    def execute(self, runtime):
        self._step(runtime)
        for cond, block in self.branches:
            if cond.eval(runtime):
                block.execute(runtime)
                return
        if self.else_block:
            self.else_block.execute(runtime)


class Break(StatementBase):
    def execute(self, runtime):
        self._step(runtime)
        raise BreakSignal()
    
class Continue(StatementBase):
    def execute(self, runtime):
        self._step(runtime)
        raise ContinueSignal()


# --- Expression Statement ---
class ExprStatement(StatementBase):
    def __init__(self, expr):
        self.expr = expr

    def execute(self, runtime):
        self._step(runtime)
        self.expr.eval(runtime)


class While(StatementBase):
    def __init__(self, condition, body, max_iter=None):
        self.condition = condition
        self.body = body
        self.max_iter = max_iter if max_iter is not None else 1_000_000

    def execute(self, runtime):
        self._step(runtime)
        count = 0
        while self.condition.eval(runtime):
            if getattr(runtime, '_input_exhausted', False):
                break
            if count >= self.max_iter:
                raise RuntimeError(f"Infinite loop protection: exceeded {self.max_iter} iterations")
            runtime.push_scope()
            try:
                try:
                    self.body.execute(runtime)
                except BreakSignal:
                    break
                except ContinueSignal:
                    pass
            finally:
                runtime.pop_scope()
            count += 1

class Repeat(Statement):
    def __init__(self, times, body):
        self.times = times
        self.body = body

    def execute(self, runtime):
        n = self.times.eval(runtime)
        for _ in range(n):
            runtime.push_scope()
            try:
                try:
                    self.body.execute(runtime)
                except BreakSignal:
                    break
                except ContinueSignal:
                    continue
            finally:
                runtime.pop_scope()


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
    

class FunctionDef(Statement):
    def __init__(self, name: str, params: list[str], body):
        self.name = name
        self.params = params
        self.body = body

    def execute(self, runtime):
        runtime.set(self.name, self)

    def call(self, runtime, args):
        if len(args) != len(self.params):
            raise TypeError(
                f"Function '{self.name}' expects {len(self.params)} argument(s), got {len(args)}"
            )
        runtime.push_scope()
        try:
            for param, arg in zip(self.params, args):
                runtime.set_local(param, arg)
            try:
                self.body.execute(runtime)
            except ReturnSignal as ret:
                return ret.value
        finally:
            runtime.pop_scope()
    
    def call_with_self(self, runtime, instance, args):
        expected = len(self.params) - 1  # first param is 'self'
        if len(args) != expected:
            raise TypeError(
                f"Method '{self.name}' expects {expected} argument(s), got {len(args)}"
            )
        runtime.push_scope()
        try:
            runtime.set_local("self", instance)
            for param, arg in zip(self.params[1:], args):
                runtime.set_local(param, arg)
            try:
                self.body.execute(runtime)
            except ReturnSignal as ret:
                return ret.value
        finally:
            runtime.pop_scope()


class ExceptHandler:
    def __init__(self, exception_type, var_name, body):
        self.exception_type = exception_type  # Exception class or None (catch all)
        self.var_name = var_name
        self.body = body 

    def handle(self, runtime, exc):
        if self.var_name:
            runtime.push_scope()
            runtime.set(self.var_name, exc)
            try:
                self.body.execute(runtime)
            finally:
                runtime.pop_scope()
        else:
            self.body.execute(runtime)


class TryExcept(Statement):
    def __init__(self, try_body, except_handlers, else_body=None, finally_body=None):
        self.try_body = try_body
        self.except_handlers = except_handlers  # List[ExceptHandler]
        self.else_body = else_body
        self.finally_body = finally_body

    def execute(self, runtime):
        try:
            self.try_body.execute(runtime)
        except Exception as exc:
            handled = False
            for handler in self.except_handlers:
                if handler.exception_type is None or isinstance(exc, handler.exception_type):
                    handler.handle(runtime, exc)
                    handled = True
                    break
            if not handled:
                raise
        else:
            if self.else_body:
                self.else_body.execute(runtime)
        finally:
            if self.finally_body:
                self.finally_body.execute(runtime)


class ClassDef(Statement):
    def __init__(self, name: str, body):
        self.name = name
        self.body = body  # Block or list of statements

    def execute(self, runtime):
        runtime.set(self.name, self)

    def instantiate(self, runtime, args=None):
        instance = Instance(self)
        # Optionally, call __init__ if defined
        init_func = instance.get_method("__init__")
        if init_func and args is not None:
            init_func.call_with_self(runtime, instance, args)
        return instance


class ForRange(StatementBase):
    """
    for i in range(start, end):
    { ... }
    """
    def __init__(self, var_name: str, start, end, body, max_iter=None):
        self.var_name = var_name
        self.start = start
        self.end = end
        self.body = body
        self.max_iter = max_iter if max_iter is not None else 1_000_000

    def execute(self, runtime):
        self._step(runtime)
        start = int(self.start.eval(runtime))
        end = int(self.end.eval(runtime))
        count = 0
        for i in range(start, end):
            if count >= self.max_iter:
                raise RuntimeError(f"Infinite loop protection in for-range: exceeded {self.max_iter} iterations")
            runtime.push_scope()
            try:
                runtime.set(self.var_name, i)
                try:
                    self.body.execute(runtime)
                except BreakSignal:
                    break
                except ContinueSignal:
                    continue
            finally:
                runtime.pop_scope()
            count += 1


class ForEach(Statement):
    """Implements `for <var> in <iterable>:` iteration.
    
    Used to iterate over any iterable value (list, string, dict keys, range, etc.).
    The loop variable is scoped to each iteration block.
    
    AST JSON form:
      {"type": "for_each", "var": "item", "iterable": <expr>, "body": <block>}
    """
    def __init__(self, var_name: str, iterable, body):
        self.var_name = var_name
        self.iterable = iterable
        self.body = body

    def execute(self, runtime):
        items = self.iterable.eval(runtime)
        for item in items:
            runtime.push_scope()
            try:
                runtime.set(self.var_name, item)
                try:
                    self.body.execute(runtime)
                except BreakSignal:
                    break
                except ContinueSignal:
                    continue
            finally:
                runtime.pop_scope()


class BoundMethod:
    """Wraps a FunctionDef method bound to a specific Instance."""
    def __init__(self, method, instance):
        self.method = method
        self.instance = instance

    def call(self, runtime, args):
        return self.method.call_with_self(runtime, self.instance, args)


class Instance:
    def __init__(self, class_def):
        self.class_def = class_def
        self.fields = {}

    def get_attr(self, name):
        if name in self.fields:
            return self.fields[name]
        method = self.get_method(name)
        if method:
            # Return a bound method wrapper so FunctionCall can call it correctly
            return BoundMethod(method, self)
        raise AttributeError(f"Attribute '{name}' not found")

    def set_attr(self, name, value):
        self.fields[name] = value

    def get_method(self, name):
        # Look for a FunctionDef with this name in class body
        for stmt in self.class_def.body.body:
            if isinstance(stmt, FunctionDef) and stmt.name == name:
                return stmt
        return None


class Import(Statement):
    def __init__(self, module_name: str, as_name: str = None):
        self.module_name = module_name
        self.as_name = as_name or module_name

    def execute(self, runtime):
        module = runtime.import_module(self.module_name)
        runtime.set(self.as_name, module)


class ImportModule(Statement):
    """Import names from another module in the same Codeess project.

    Supports:
        from <module> import foo, bar as b   (names is non-empty, each may be "name as alias")
        import <module> as alias             (names is empty, as_name is set)
        import <module>                      (names empty, no alias)
    """

    def __init__(self, module: str, names: list[str], as_name: str | None = None):
        self.module = module
        self.names = names  # empty list = import whole module
        self.as_name = as_name  # whole-module alias

    def execute(self, runtime):
        exports = runtime.import_project_module(self.module)
        if self.names:
            for entry in self.names:
                if " as " in entry:
                    name, alias = entry.split(" as ", 1)
                    name = name.strip()
                    alias = alias.strip()
                else:
                    name = entry.strip()
                    alias = name
                if name not in exports:
                    raise NameError(
                f"Cannot import name '{name}' from module '{self.module}'"
                    )
                runtime.set(alias, exports[name])
        else:
            # whole-module import
            target_name = self.as_name or self.module
            runtime.set(target_name, exports)

# ─── Data Blocks ─────────────────────────────────────────────────────────────

class JsonParse(Statement):
    """Parses a JSON string into a Python object.  result = json.loads(source)"""
    def __init__(self, source, result_var: str):
        self.source = source
        self.result_var = result_var

    def execute(self, runtime):
        import json as _json
        raw = self.source.eval(runtime)
        runtime.set(self.result_var, _json.loads(str(raw)))


class JsonStringify(Statement):
    """Serialises a Python value to a JSON string.  result = json.dumps(value)"""
    def __init__(self, value, result_var: str):
        self.value = value
        self.result_var = result_var

    def execute(self, runtime):
        import json as _json
        runtime.set(self.result_var, _json.dumps(self.value.eval(runtime)))


class CsvParse(Statement):
    """Parses a CSV string into a list of dicts.  result = list(csv.DictReader(...))"""
    def __init__(self, source, result_var: str):
        self.source = source
        self.result_var = result_var

    def execute(self, runtime):
        import csv as _csv
        import io as _io
        raw = str(self.source.eval(runtime))
        rows = list(_csv.DictReader(_io.StringIO(raw)))
        runtime.set(self.result_var, rows)


class HttpGet(Statement):
    """Fires an HTTP GET and stores the parsed JSON response.  result = requests.get(url).json()"""
    def __init__(self, url_expr, result_var: str):
        self.url_expr = url_expr
        self.result_var = result_var

    def execute(self, runtime):
        import requests as _requests
        url = str(self.url_expr.eval(runtime))
        if not _SAFE_URL_RE.match(url):
            raise ValueError("URL must start with http:// or https://")
        if _PRIVATE_URL_RE.match(url):
            raise ValueError("Requests to private/internal addresses are not allowed")
        resp = _requests.get(url, timeout=10)
        resp.raise_for_status()
        try:
            runtime.set(self.result_var, resp.json())
        except Exception:
            runtime.set(self.result_var, resp.text)


class HttpPost(Statement):
    """Fires an HTTP POST with a JSON body.  result = requests.post(url, json=body).json()"""
    def __init__(self, url_expr, body_expr, result_var: str):
        self.url_expr = url_expr
        self.body_expr = body_expr
        self.result_var = result_var

    def execute(self, runtime):
        import requests as _requests
        url = str(self.url_expr.eval(runtime))
        if not _SAFE_URL_RE.match(url):
            raise ValueError("URL must start with http:// or https://")
        if _PRIVATE_URL_RE.match(url):
            raise ValueError("Requests to private/internal addresses are not allowed")
        body = self.body_expr.eval(runtime)
        resp = _requests.post(url, json=body, timeout=10)
        resp.raise_for_status()
        try:
            runtime.set(self.result_var, resp.json())
        except Exception:
            runtime.set(self.result_var, resp.text)
