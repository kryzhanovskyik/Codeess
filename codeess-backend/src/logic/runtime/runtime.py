import importlib
import json
import os


ALLOWED_MODULES = {
    "math", "random", "statistics", "itertools", "functools",
    "collections", "string", "re", "datetime", "json",
    "numpy", "pandas",
}


class Runtime:
    def __init__(self, inputs: list[str] | None = None):
        self.scopes: list[dict[str, object]] = [{}]
        self.output: list[str] = []
        self._inputs: list[str] = list(inputs) if inputs else []
        self.builtins = {
            "len": len,
            "range": range,
            "str": str,
            "int": int,
            "float": float,
            "bool": bool,
            "list": list,
            "dict": dict,
            "sum": sum,
            "min": min,
            "max": max,
            "abs": abs,
            "print": self._builtin_print,
            "input": self._builtin_input,
            "type": type,
        }
        self._module_cache = {}

    def _builtin_print(self, *args):
        s = " ".join(str(a) for a in args)
        self.output.append(s)
        return None

    def _builtin_input(self, prompt: str = "") -> str:
        if prompt:
            self.output.append(str(prompt))
        if self._inputs:
            value = self._inputs.pop(0)
            self.output.append(str(value))
            return value
        return ""

    def import_module(self, module_name: str):
        """Load and execute a module by name, cache and return its exports."""
        if module_name in self._module_cache:
            return self._module_cache[module_name]

        # Real Python module (whitelist)
        if module_name in ALLOWED_MODULES:
            try:
                mod = importlib.import_module(module_name)
                self._module_cache[module_name] = mod
                return mod
            except ImportError:
                raise ImportError(f"Module '{module_name}' is allowed but not installed")

        # Validate module name has no path traversal
        if '..' in module_name or os.sep in module_name or '/' in module_name:
            raise ImportError(f"Invalid module name: '{module_name}'")

        # Find module file (e.g., math_utils.json in current dir or modules/)
        filename = module_name
        if not filename.endswith('.json'):
            filename += '.json'
        search_paths = [os.getcwd(), os.path.join(os.getcwd(), 'modules')]
        module_path = None
        for path in search_paths:
            safe_base = os.path.normpath(os.path.realpath(path))
            candidate = os.path.normpath(os.path.realpath(os.path.join(path, filename)))
            if candidate.startswith(safe_base + os.sep) and os.path.isfile(candidate):
                module_path = candidate
                break
        if not module_path:
            raise ImportError(f"Module '{module_name}' not found")

        _MAX_MODULE_SIZE = 1 * 1024 * 1024  # 1 MB
        if os.path.getsize(module_path) > _MAX_MODULE_SIZE:
            raise ImportError(f"Module '{module_name}' exceeds maximum allowed size")

        # Load and parse JSON
        with open(module_path, 'r', encoding='utf-8') as f:
            module_json = json.load(f)

        # Import here to avoid circular import
        from src.logic.parser.factory import build_statement
        from src.logic.ast.statements import Block

        # Parse as block if needed
        if isinstance(module_json, dict) and module_json.get('type') == 'block':
            block = build_statement(module_json)
        elif isinstance(module_json, list):
            block = Block([build_statement(stmt) for stmt in module_json])
        else:
            block = build_statement(module_json)

        # New scope for module
        self.push_scope()
        try:
            block.execute(self)
            exports = dict(self.scopes[-1])
            exports['__name__'] = module_name
        finally:
            self.pop_scope()

        self._module_cache[module_name] = exports
        return exports

    def get(self, name: str):
        """Get the value of a variable from the nearest scope or built-ins."""
        for scope in reversed(self.scopes):
            if name in scope:
                return scope[name]
        if name in self.builtins:
            return self.builtins[name]
        raise NameError(f"Variable '{name}' not found")

    def set(self, name: str, value: object):
        """Set a variable in the current (top) scope."""
        self.scopes[-1][name] = value

    def push_scope(self):
        """Enter a new variable scope."""
        self.scopes.append({})

    def pop_scope(self):
        """Exit the current variable scope."""
        if len(self.scopes) == 1:
            raise RuntimeError("Cannot pop global scope")
        self.scopes.pop()
