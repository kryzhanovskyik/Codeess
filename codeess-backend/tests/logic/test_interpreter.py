"""
End-to-end integration tests via run_from_json.
Exercises the full pipeline: JSON AST → parser → interpreter → output.
"""
import pytest
from src.logic.interpreter.runner import run_from_json


# ---------------------------------------------------------------------------
# Helper: build minimal AST dicts
# ---------------------------------------------------------------------------

def prog(*stmts):
    return {"body": list(stmts)}

def assign(name, value_node):
    return {"type": "assign", "name": name, "value": value_node}

def print_stmt(value_node):
    return {"type": "print", "value": value_node}

def lit(v):
    return {"type": "literal", "value": v}

def var(name):
    return {"type": "var", "name": name}

def add(*operands):
    return {"type": "add", "operands": list(operands)}

def sub(*operands):
    return {"type": "subtract", "operands": list(operands)}

def mul(*operands):
    return {"type": "multiply", "operands": list(operands)}

def div(*operands):
    return {"type": "divide", "operands": list(operands)}

def mod(*operands):
    return {"type": "modulo", "operands": list(operands)}

def compare(left, op, right):
    return {"type": "compare", "left": left, "op": op, "right": right}

def if_stmt(condition, body_stmts, else_stmts=None):
    node = {
        "type": "if",
        "branches": [{"condition": condition, "body": block(*body_stmts)}],
    }
    if else_stmts is not None:
        node["else"] = block(*else_stmts)
    return node

def while_stmt(condition, body_stmts):
    return {"type": "while", "condition": condition, "body": block(*body_stmts)}

def for_range(var_name, start, end, body_stmts):
    return {
        "type": "for_range",
        "var": var_name,
        "start": start,
        "end": end,
        "body": block(*body_stmts),
    }

def for_each(var_name, iterable, body_stmts):
    return {
        "type": "for_each",
        "var": var_name,
        "iterable": iterable,
        "body": block(*body_stmts),
    }

def repeat_stmt(times, body_stmts):
    return {"type": "repeat", "times": times, "body": block(*body_stmts)}

def block(*stmts):
    return {"type": "block", "body": list(stmts)}

def function_def(name, params, body_stmts):
    return {"type": "function", "name": name, "params": params, "body": block(*body_stmts)}

def call(name, *args):
    return {"type": "call", "name": name, "args": list(args)}

def call_expr(name_expr, *args):
    return {"type": "call", "name": name_expr, "args": list(args)}

def return_stmt(value_node):
    return {"type": "return", "value": value_node}

def break_stmt():
    return {"type": "break"}

def continue_stmt():
    return {"type": "continue"}

def raise_stmt(msg):
    return {"type": "raise", "message": msg}

def try_stmt(body_stmts, except_handlers=None, else_stmts=None, finally_stmts=None):
    node = {"type": "try", "body": block(*body_stmts), "except": except_handlers or []}
    if else_stmts:
        node["else"] = block(*else_stmts)
    if finally_stmts:
        node["finally"] = block(*finally_stmts)
    return node

def except_handler(body_stmts, var_name=None):
    h = {"body": block(*body_stmts)}
    if var_name:
        h["var"] = var_name
    return h

def list_lit(*elements):
    return {"type": "list", "elements": list(elements)}

def dict_lit(*items):
    return {"type": "dict", "items": [[k, v] for k, v in items]}

def index(obj, idx):
    return {"type": "index", "object": obj, "index": idx}

def getattr_expr(obj, attr):
    return {"type": "getattr", "object": obj, "attr": attr}

def class_def(name, body_stmts):
    return {"type": "class", "name": name, "body": block(*body_stmts)}

def new_instance(class_name, *args):
    return {"type": "new", "class": class_name, "args": list(args)}

def ternary(cond, then, otherwise):
    return {"type": "if_ternary", "condition": cond, "then": then, "otherwise": otherwise}

def json_parse(source, result_var):
    return {"type": "json_parse", "source": source, "result": result_var}

def json_stringify(value, result_var):
    return {"type": "json_stringify", "value": value, "result": result_var}

def csv_parse(source, result_var):
    return {"type": "csv_parse", "source": source, "result": result_var}

def not_expr(value):
    return {"type": "not", "value": value}

def and_expr(*operands):
    return {"type": "and", "operands": list(operands)}

def or_expr(*operands):
    return {"type": "or", "operands": list(operands)}


def run(ast):
    """Run a program and return its Runtime."""
    return run_from_json(ast)


def output(ast, inputs=None):
    """Return the output list of the program."""
    return run_from_json(ast, inputs=inputs).output


# ===========================================================================
# Variables & Arithmetic
# ===========================================================================

class TestVariablesAndArithmetic:
    def test_assign_and_print_int(self):
        assert output(prog(assign("x", lit(42)), print_stmt(var("x")))) == ["42"]

    def test_assign_and_print_string(self):
        assert output(prog(assign("s", lit("hello")), print_stmt(var("s")))) == ["hello"]

    def test_addition(self):
        assert output(prog(print_stmt(add(lit(3), lit(4))))) == ["7"]

    def test_subtraction(self):
        assert output(prog(print_stmt(sub(lit(10), lit(3))))) == ["7"]

    def test_multiplication(self):
        assert output(prog(print_stmt(mul(lit(3), lit(4))))) == ["12"]

    def test_division(self):
        assert output(prog(print_stmt(div(lit(10), lit(4))))) == ["2.5"]

    def test_modulo(self):
        assert output(prog(print_stmt(mod(lit(10), lit(3))))) == ["1"]

    def test_string_concatenation(self):
        ast = prog(print_stmt(add(lit("Hello"), lit(", "), lit("World!"))))
        assert output(ast) == ["Hello, World!"]

    def test_chained_arithmetic(self):
        # (2 + 3) * 4 = 20
        ast = prog(print_stmt(mul(add(lit(2), lit(3)), lit(4))))
        assert output(ast) == ["20"]

    def test_variable_reassignment(self):
        ast = prog(
            assign("x", lit(1)),
            assign("x", lit(2)),
            print_stmt(var("x")),
        )
        assert output(ast) == ["2"]


# ===========================================================================
# Conditionals
# ===========================================================================

class TestConditionals:
    def test_if_true(self):
        ast = prog(if_stmt(lit(True), [print_stmt(lit("yes"))]))
        assert output(ast) == ["yes"]

    def test_if_false_skipped(self):
        ast = prog(if_stmt(lit(False), [print_stmt(lit("no"))]))
        assert output(ast) == []

    def test_if_else(self):
        ast = prog(if_stmt(compare(lit(1), ">", lit(2)),
                           [print_stmt(lit("big"))],
                           [print_stmt(lit("small"))]))
        assert output(ast) == ["small"]

    def test_elif(self):
        ast = {
            "body": [{
                "type": "if",
                "branches": [
                    {"condition": compare(lit(1), "==", lit(2)), "body": block(print_stmt(lit("A")))},
                    {"condition": compare(lit(2), "==", lit(2)), "body": block(print_stmt(lit("B")))},
                ],
            }]
        }
        assert output(ast) == ["B"]

    def test_nested_if(self):
        ast = prog(
            assign("x", lit(5)),
            if_stmt(
                compare(var("x"), ">", lit(0)),
                [if_stmt(compare(var("x"), "<", lit(10)), [print_stmt(lit("between"))])],
            )
        )
        assert output(ast) == ["between"]

    def test_ternary_true(self):
        ast = prog(print_stmt(ternary(lit(True), lit("yes"), lit("no"))))
        assert output(ast) == ["yes"]

    def test_ternary_false(self):
        ast = prog(print_stmt(ternary(lit(False), lit("yes"), lit("no"))))
        assert output(ast) == ["no"]


# ===========================================================================
# While Loops (including the scoping fix)
# ===========================================================================

class TestWhileLoop:
    def test_while_counts_to_five(self):
        ast = prog(
            assign("x", lit(0)),
            while_stmt(
                compare(var("x"), "<", lit(5)),
                [assign("x", add(var("x"), lit(1)))]
            ),
            print_stmt(var("x")),
        )
        assert output(ast) == ["5"]

    def test_while_prints_sequence(self):
        ast = prog(
            assign("i", lit(0)),
            while_stmt(
                compare(var("i"), "<", lit(3)),
                [
                    print_stmt(var("i")),
                    assign("i", add(var("i"), lit(1))),
                ]
            ),
        )
        assert output(ast) == ["0", "1", "2"]

    def test_while_break(self):
        ast = prog(
            assign("i", lit(0)),
            while_stmt(
                lit(True),
                [
                    if_stmt(compare(var("i"), "==", lit(3)), [break_stmt()]),
                    assign("i", add(var("i"), lit(1))),
                ]
            ),
            print_stmt(var("i")),
        )
        assert output(ast) == ["3"]

    def test_while_continue_skips_print(self):
        ast = prog(
            assign("i", lit(0)),
            while_stmt(
                compare(var("i"), "<", lit(5)),
                [
                    assign("i", add(var("i"), lit(1))),
                    if_stmt(compare(var("i"), "==", lit(3)), [continue_stmt()]),
                    print_stmt(var("i")),
                ]
            ),
        )
        out = output(ast)
        assert "3" not in out
        assert "1" in out

    def test_while_false_condition_never_runs(self):
        ast = prog(
            assign("x", lit(10)),
            while_stmt(compare(var("x"), "<", lit(5)), [print_stmt(lit("run"))]),
        )
        assert output(ast) == []

    def test_while_accumulate_sum(self):
        ast = prog(
            assign("total", lit(0)),
            assign("i", lit(1)),
            while_stmt(
                compare(var("i"), "<=", lit(100)),
                [
                    assign("total", add(var("total"), var("i"))),
                    assign("i", add(var("i"), lit(1))),
                ]
            ),
            print_stmt(var("total")),
        )
        assert output(ast) == ["5050"]

    def test_nested_while(self):
        ast = prog(
            assign("i", lit(0)),
            assign("count", lit(0)),
            while_stmt(
                compare(var("i"), "<", lit(3)),
                [
                    assign("j", lit(0)),
                    while_stmt(
                        compare(var("j"), "<", lit(3)),
                        [
                            assign("count", add(var("count"), lit(1))),
                            assign("j", add(var("j"), lit(1))),
                        ]
                    ),
                    assign("i", add(var("i"), lit(1))),
                ]
            ),
            print_stmt(var("count")),
        )
        assert output(ast) == ["9"]


# ===========================================================================
# For Range
# ===========================================================================

class TestForRange:
    def test_range_0_to_5(self):
        ast = prog(for_range("i", lit(0), lit(5), [print_stmt(var("i"))]))
        assert output(ast) == ["0", "1", "2", "3", "4"]

    def test_range_sum(self):
        ast = prog(
            assign("s", lit(0)),
            for_range("i", lit(1), lit(6), [assign("s", add(var("s"), var("i")))]),
            print_stmt(var("s")),
        )
        assert output(ast) == ["15"]

    def test_range_break(self):
        ast = prog(
            for_range("i", lit(0), lit(10), [
                if_stmt(compare(var("i"), "==", lit(4)), [break_stmt()]),
                print_stmt(var("i")),
            ])
        )
        assert output(ast) == ["0", "1", "2", "3"]

    def test_range_continue(self):
        ast = prog(
            for_range("i", lit(0), lit(5), [
                if_stmt(compare(var("i"), "==", lit(2)), [continue_stmt()]),
                print_stmt(var("i")),
            ])
        )
        assert output(ast) == ["0", "1", "3", "4"]

    def test_range_empty(self):
        ast = prog(for_range("i", lit(5), lit(5), [print_stmt(var("i"))]))
        assert output(ast) == []

    def test_fizzbuzz(self):
        ast = prog(
            for_range("i", lit(1), lit(16), [
                if_stmt(
                    compare(mod(var("i"), lit(15)), "==", lit(0)),
                    [print_stmt(lit("FizzBuzz"))],
                    else_stmts=None,  # we'll use elif style
                ),
            ])
        )
        # Just check FizzBuzz at 15
        out = output(prog(
            for_range("i", lit(1), lit(16), [
                {
                    "type": "if",
                    "branches": [
                        {"condition": compare(mod(var("i"), lit(15)), "==", lit(0)),
                         "body": block(print_stmt(lit("FizzBuzz")))},
                        {"condition": compare(mod(var("i"), lit(3)), "==", lit(0)),
                         "body": block(print_stmt(lit("Fizz")))},
                        {"condition": compare(mod(var("i"), lit(5)), "==", lit(0)),
                         "body": block(print_stmt(lit("Buzz")))},
                    ],
                    "else": block(print_stmt(var("i"))),
                }
            ])
        ))
        assert out[2] == "Fizz"    # index 2 → i=3
        assert out[4] == "Buzz"    # index 4 → i=5
        assert out[14] == "FizzBuzz"  # index 14 → i=15


# ===========================================================================
# For Each
# ===========================================================================

class TestForEach:
    def test_iterate_list(self):
        ast = prog(for_each("x", list_lit(lit(1), lit(2), lit(3)), [print_stmt(var("x"))]))
        assert output(ast) == ["1", "2", "3"]

    def test_iterate_string_chars(self):
        ast = prog(for_each("c", lit("abc"), [print_stmt(var("c"))]))
        assert output(ast) == ["a", "b", "c"]

    def test_sum_list(self):
        ast = prog(
            assign("total", lit(0)),
            for_each("n", list_lit(lit(10), lit(20), lit(30)),
                     [assign("total", add(var("total"), var("n")))]),
            print_stmt(var("total")),
        )
        assert output(ast) == ["60"]


# ===========================================================================
# Repeat
# ===========================================================================

class TestRepeat:
    def test_repeat_prints_n_times(self):
        ast = prog(repeat_stmt(lit(3), [print_stmt(lit("hi"))]))
        assert output(ast) == ["hi", "hi", "hi"]

    def test_repeat_zero_times(self):
        ast = prog(repeat_stmt(lit(0), [print_stmt(lit("nope"))]))
        assert output(ast) == []


# ===========================================================================
# Functions
# ===========================================================================

class TestFunctions:
    def test_define_and_call_no_return(self):
        ast = prog(
            function_def("say_hi", [], [print_stmt(lit("hi"))]),
            {**call("say_hi"), "type": "expr", "value": call("say_hi")},
        )
        out = output(prog(
            function_def("say_hi", [], [print_stmt(lit("hi"))]),
            {"type": "expr", "value": call("say_hi")},
        ))
        assert out == ["hi"]

    def test_function_with_return(self):
        ast = prog(
            function_def("square", ["n"], [return_stmt(mul(var("n"), var("n")))]),
            assign("result", call("square", lit(5))),
            print_stmt(var("result")),
        )
        assert output(ast) == ["25"]

    def test_function_with_args(self):
        ast = prog(
            function_def("add", ["a", "b"], [return_stmt(add(var("a"), var("b")))]),
            print_stmt(call("add", lit(10), lit(7))),
        )
        assert output(ast) == ["17"]

    def test_function_does_not_leak_locals(self):
        r = run_from_json(prog(
            function_def("f", ["x"], [assign("local", lit(99))]),
            {"type": "expr", "value": call("f", lit(1))},
        ))
        with pytest.raises(NameError):
            r.get("local")

    def test_higher_order_function_call(self):
        ast = prog(
            function_def("apply", ["f", "x"], [return_stmt(call("f", var("x")))]),
            function_def("double", ["n"], [return_stmt(mul(var("n"), lit(2)))]),
            print_stmt(call("apply", var("double"), lit(6))),
        )
        assert output(ast) == ["12"]

    def test_recursive_factorial(self):
        ast = prog(
            function_def("fact", ["n"], [
                {
                    "type": "if",
                    "branches": [{"condition": compare(var("n"), "<=", lit(1)), "body": block(return_stmt(lit(1)))}],
                    "else": block(return_stmt(mul(var("n"), call("fact", sub(var("n"), lit(1)))))),
                }
            ]),
            print_stmt(call("fact", lit(6))),
        )
        assert output(ast) == ["720"]

    def test_fibonacci_iterative(self):
        ast = prog(
            assign("a", lit(0)),
            assign("b", lit(1)),
            for_range("_", lit(0), lit(10), [
                assign("tmp", var("b")),
                assign("b", add(var("a"), var("b"))),
                assign("a", var("tmp")),
            ]),
            print_stmt(var("a")),
        )
        assert output(ast) == ["55"]


# ===========================================================================
# Classes & OOP
# ===========================================================================

class TestClasses:
    def test_class_instantiate_set_field(self):
        ast = prog(
            class_def("Point", []),
            assign("p", new_instance("Point")),
            {"type": "assign", "name": "p.x", "value": lit(3)},
            {"type": "assign", "name": "p.y", "value": lit(4)},
            print_stmt(getattr_expr(var("p"), "x")),
            print_stmt(getattr_expr(var("p"), "y")),
        )
        assert output(ast) == ["3", "4"]

    def test_class_with_init(self):
        ast = prog(
            class_def("Counter", [
                function_def("__init__", ["self", "start"], [
                    assign("self.value", var("start")),
                ]),
            ]),
            assign("c", new_instance("Counter", lit(10))),
            print_stmt(getattr_expr(var("c"), "value")),
        )
        assert output(ast) == ["10"]

    def test_class_method_call(self):
        ast = prog(
            class_def("Greeter", [
                function_def("greet", ["self", "name"], [
                    print_stmt(add(lit("Hello, "), var("name"), lit("!"))),
                ]),
            ]),
            assign("g", new_instance("Greeter")),
            {"type": "expr", "value": call_expr(getattr_expr(var("g"), "greet"), lit("Alice"))},
        )
        assert output(ast) == ["Hello, Alice!"]

    def test_class_stateful_method(self):
        ast = prog(
            class_def("Counter", [
                function_def("__init__", ["self"], [assign("self.n", lit(0))]),
                function_def("inc", ["self"], [assign("self.n", add(getattr_expr(var("self"), "n"), lit(1)))]),
            ]),
            assign("c", new_instance("Counter")),
            {"type": "expr", "value": call_expr(getattr_expr(var("c"), "inc"))},
            {"type": "expr", "value": call_expr(getattr_expr(var("c"), "inc"))},
            {"type": "expr", "value": call_expr(getattr_expr(var("c"), "inc"))},
            print_stmt(getattr_expr(var("c"), "n")),
        )
        assert output(ast) == ["3"]


# ===========================================================================
# Try / Except
# ===========================================================================

class TestTryExcept:
    def test_no_exception(self):
        ast = prog(
            try_stmt([print_stmt(lit("ok"))], [except_handler([print_stmt(lit("err"))])])
        )
        assert output(ast) == ["ok"]

    def test_exception_caught(self):
        ast = prog(
            try_stmt([raise_stmt(lit("boom"))], [except_handler([print_stmt(lit("caught"))])])
        )
        assert output(ast) == ["caught"]

    def test_exception_var_bound(self):
        ast = prog(
            try_stmt(
                [raise_stmt(lit("oops"))],
                [except_handler([print_stmt(var("e"))], var_name="e")]
            )
        )
        out = output(ast)
        assert "oops" in out[0]

    def test_finally_runs(self):
        ast = prog(
            try_stmt(
                [print_stmt(lit("try"))],
                [],
                finally_stmts=[print_stmt(lit("finally"))],
            )
        )
        assert output(ast) == ["try", "finally"]

    def test_else_runs_when_no_exception(self):
        ast = prog(
            try_stmt(
                [print_stmt(lit("try"))],
                [],
                else_stmts=[print_stmt(lit("else"))],
            )
        )
        assert output(ast) == ["try", "else"]


# ===========================================================================
# Collections (list/dict)
# ===========================================================================

class TestCollections:
    def test_list_literal(self):
        ast = prog(
            assign("lst", list_lit(lit(1), lit(2), lit(3))),
            print_stmt({"type": "call", "name": "len", "args": [var("lst")]}),
        )
        assert output(ast) == ["3"]

    def test_list_index_access(self):
        ast = prog(
            assign("lst", list_lit(lit("a"), lit("b"), lit("c"))),
            print_stmt(index(var("lst"), lit(1))),
        )
        assert output(ast) == ["b"]

    def test_dict_literal_access(self):
        ast = prog(
            assign("d", dict_lit((lit("key"), lit("value")))),
            print_stmt(index(var("d"), lit("key"))),
        )
        assert output(ast) == ["value"]

    def test_list_append_via_builtin(self):
        ast = prog(
            assign("lst", list_lit(lit(1), lit(2))),
            {"type": "expr", "value": call_expr(getattr_expr(var("lst"), "append"), lit(3))},
            print_stmt({"type": "call", "name": "len", "args": [var("lst")]}),
        )
        assert output(ast) == ["3"]


# ===========================================================================
# Boolean / Logic
# ===========================================================================

class TestBooleanLogic:
    def test_and_true(self):
        ast = prog(print_stmt(and_expr(lit(True), lit(True))))
        assert output(ast) == ["True"]

    def test_and_false(self):
        ast = prog(print_stmt(and_expr(lit(True), lit(False))))
        assert output(ast) == ["False"]

    def test_or_true(self):
        ast = prog(print_stmt(or_expr(lit(False), lit(True))))
        assert output(ast) == ["True"]

    def test_not_true(self):
        ast = prog(print_stmt(not_expr(lit(True))))
        assert output(ast) == ["False"]


# ===========================================================================
# Input
# ===========================================================================

class TestInput:
    def test_read_input(self):
        ast = prog(
            assign("name", {"type": "call", "name": "input", "args": []}),
            print_stmt(var("name")),
        )
        # _builtin_input echoes the value to output, then print adds it again
        assert output(ast, inputs=["Alice"]) == ["Alice", "Alice"]

    def test_int_from_input(self):
        ast = prog(
            assign("n", {"type": "call", "name": "int", "args": [
                {"type": "call", "name": "input", "args": []}
            ]}),
            print_stmt(var("n")),
        )
        # input() echoes "42" to output, then print(n) prints "42" again
        assert output(ast, inputs=["42"]) == ["42", "42"]

    def test_input_exhausted_stops_while(self):
        ast = prog(
            while_stmt(
                lit(True),
                [
                    assign("x", {"type": "call", "name": "input", "args": []}),
                    print_stmt(var("x")),
                ]
            )
        )
        # Should not run forever; exhausted input flag stops the loop
        result = run_from_json(ast, inputs=["a", "b"])
        # Output may contain "a" and "b" but loop stopped cleanly
        assert result._input_exhausted is True


# ===========================================================================
# JSON / CSV Data
# ===========================================================================

class TestDataBlocks:
    def test_json_parse_and_access(self):
        ast = prog(
            json_parse(lit('{"score": 100}'), "data"),
            print_stmt(index(var("data"), lit("score"))),
        )
        assert output(ast) == ["100"]

    def test_json_stringify(self):
        ast = prog(
            assign("val", list_lit(lit(1), lit(2))),
            json_stringify(var("val"), "s"),
            print_stmt(var("s")),
        )
        import json
        out = output(ast)
        assert json.loads(out[0]) == [1, 2]

    def test_csv_parse(self):
        ast = prog(
            csv_parse(lit("name,age\nalice,30"), "rows"),
            print_stmt(index(index(var("rows"), lit(0)), lit("name"))),
        )
        assert output(ast) == ["alice"]


# ===========================================================================
# Scoping (regression tests for the while-loop scoping fix)
# ===========================================================================

class TestScoping:
    def test_while_updates_outer_counter(self):
        ast = prog(
            assign("x", lit(0)),
            while_stmt(compare(var("x"), "<", lit(5)),
                       [assign("x", add(var("x"), lit(1)))]),
            print_stmt(var("x")),
        )
        assert output(ast) == ["5"]

    def test_for_range_does_not_leak_loop_var(self):
        r = run_from_json(prog(for_range("i", lit(0), lit(3), [])))
        with pytest.raises(NameError):
            r.get("i")

    def test_for_each_does_not_leak_loop_var(self):
        r = run_from_json(prog(for_each("item", list_lit(lit(1)), [])))
        with pytest.raises(NameError):
            r.get("item")

    def test_function_does_not_leak_params_to_caller(self):
        r = run_from_json(prog(
            function_def("f", ["secret"], []),
            {"type": "expr", "value": call("f", lit(42))},
        ))
        with pytest.raises(NameError):
            r.get("secret")

    def test_nested_while_updates_shared_outer_var(self):
        ast = prog(
            assign("total", lit(0)),
            assign("i", lit(0)),
            while_stmt(
                compare(var("i"), "<", lit(3)),
                [
                    assign("j", lit(0)),
                    while_stmt(
                        compare(var("j"), "<", lit(3)),
                        [
                            assign("total", add(var("total"), lit(1))),
                            assign("j", add(var("j"), lit(1))),
                        ]
                    ),
                    assign("i", add(var("i"), lit(1))),
                ]
            ),
            print_stmt(var("total")),
        )
        assert output(ast) == ["9"]

    def test_while_modifying_two_outer_vars(self):
        ast = prog(
            assign("a", lit(0)),
            assign("b", lit(100)),
            while_stmt(
                compare(var("a"), "<", lit(5)),
                [
                    assign("a", add(var("a"), lit(1))),
                    assign("b", sub(var("b"), lit(10))),
                ]
            ),
            print_stmt(var("a")),
            print_stmt(var("b")),
        )
        assert output(ast) == ["5", "50"]


# ===========================================================================
# Error handling edge cases
# ===========================================================================

class TestErrors:
    def test_undefined_variable_raises(self):
        with pytest.raises(NameError):
            run_from_json(prog(print_stmt(var("undefined"))))

    def test_divide_by_zero_raises(self):
        with pytest.raises(ZeroDivisionError):
            run_from_json(prog(print_stmt(div(lit(1), lit(0)))))

    def test_type_error_on_wrong_arity(self):
        with pytest.raises(TypeError):
            run_from_json(prog(
                function_def("f", ["a", "b"], [return_stmt(var("a"))]),
                {"type": "expr", "value": call("f", lit(1))},
            ))

    def test_unknown_statement_type_raises(self):
        with pytest.raises(ValueError, match="Unknown statement type"):
            run_from_json(prog({"type": "nonexistent_block_type"}))

    def test_unknown_expression_type_raises(self):
        with pytest.raises(ValueError, match="Unknown expression type"):
            run_from_json(prog(print_stmt({"type": "alien_expr"})))

    def test_index_out_of_range(self):
        with pytest.raises(IndexError):
            run_from_json(prog(print_stmt(index(list_lit(lit(1)), lit(99)))))

    def test_attribute_not_found_on_instance(self):
        with pytest.raises(AttributeError):
            run_from_json(prog(
                class_def("Empty", []),
                assign("e", new_instance("Empty")),
                print_stmt(getattr_expr(var("e"), "missing")),
            ))
