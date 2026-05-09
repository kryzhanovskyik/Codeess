"""
Tests for src/logic/ast/statements.py
Each statement class is exercised directly (no JSON parsing).
"""
import pytest
from src.logic.runtime.runtime import Runtime
from src.logic.ast.expressions import Literal as L, Var, Add, Comparison, Multiply
from src.logic.ast.exceptions import BreakSignal, ContinueSignal, ReturnSignal
from src.logic.ast.statements import (
    Assign, Print, Block,
    If, While, ForRange, ForEach, Repeat,
    Break, Continue, Return, Raise, ExprStatement,
    FunctionDef, ClassDef,
    TryExcept, ExceptHandler,
    JsonParse, JsonStringify, CsvParse,
)


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def rt(**vars):
    r = Runtime()
    for k, v in vars.items():
        r.set(k, v)
    return r


def block(*stmts):
    return Block(list(stmts))


# ---------------------------------------------------------------------------
# Assign
# ---------------------------------------------------------------------------

class TestAssign:
    def test_simple_assign(self):
        r = rt()
        Assign("x", L(10)).execute(r)
        assert r.get("x") == 10

    def test_overwrite(self):
        r = rt(x=5)
        Assign("x", L(99)).execute(r)
        assert r.get("x") == 99

    def test_assign_string(self):
        r = rt()
        Assign("name", L("alice")).execute(r)
        assert r.get("name") == "alice"

    def test_assign_to_object_attr(self):
        r = Runtime()
        ClassDef("Box", Block([])).execute(r)
        from src.logic.ast.expressions import NewInstance
        inst = r.get("Box").instantiate(r, [])
        r.set("b", inst)
        Assign("b.value", L(42)).execute(r)
        assert r.get("b").get_attr("value") == 42

    def test_assign_increments_step(self):
        r = rt()
        Assign("x", L(1)).execute(r)
        assert r._steps_executed == 1


# ---------------------------------------------------------------------------
# Print
# ---------------------------------------------------------------------------

class TestPrint:
    def test_print_string(self):
        r = rt()
        Print(L("hi")).execute(r)
        assert r.output == ["hi"]

    def test_print_number(self):
        r = rt()
        Print(L(42)).execute(r)
        assert r.output == ["42"]

    def test_print_multiple(self):
        r = rt()
        Print(L("a")).execute(r)
        Print(L("b")).execute(r)
        assert r.output == ["a", "b"]


# ---------------------------------------------------------------------------
# Block
# ---------------------------------------------------------------------------

class TestBlock:
    def test_executes_all_statements(self):
        r = rt()
        # Variables declared in a Block live in its local scope and are not
        # accessible after the block (similar to how while/if body scopes work).
        # Verify both statements ran by checking output side-effects.
        block(Print(L("a")), Print(L("b"))).execute(r)
        assert r.output == ["a", "b"]

    def test_creates_and_destroys_scope(self):
        r = rt()
        # After block, locally-introduced variables vanish
        block(Assign("local", L("gone"))).execute(r)
        with pytest.raises(NameError):
            r.get("local")

    def test_outer_variable_survives_block(self):
        r = rt(x=0)
        block(Assign("x", L(5))).execute(r)
        assert r.get("x") == 5  # updated in outer scope via scoping fix

    def test_reraises_exceptions(self):
        r = rt()
        with pytest.raises(RuntimeError, match="boom"):
            block(Raise(L("boom"))).execute(r)


# ---------------------------------------------------------------------------
# If
# ---------------------------------------------------------------------------

class TestIf:
    def test_true_branch_taken(self):
        r = rt()
        If([(L(True), block(Print(L("yes"))))]).execute(r)
        assert r.output == ["yes"]

    def test_false_branch_skipped(self):
        r = rt()
        If([(L(False), block(Print(L("no"))))]).execute(r)
        assert r.output == []

    def test_else_taken_when_all_conditions_false(self):
        r = rt()
        If([(L(False), block(Print(L("no"))))], else_block=block(Print(L("else")))).execute(r)
        assert r.output == ["else"]

    def test_elif_second_branch(self):
        r = rt()
        If([
            (L(False), block(Print(L("first")))),
            (L(True),  block(Print(L("second")))),
        ]).execute(r)
        assert r.output == ["second"]

    def test_only_first_true_branch_runs(self):
        r = rt()
        If([
            (L(True), block(Print(L("A")))),
            (L(True), block(Print(L("B")))),
        ]).execute(r)
        assert r.output == ["A"]

    def test_if_with_comparison(self):
        r = rt(x=3)
        If([(Comparison(Var("x"), ">", L(2)), block(Print(L("big"))))]).execute(r)
        assert r.output == ["big"]


# ---------------------------------------------------------------------------
# Break / Continue / Return / Raise
# ---------------------------------------------------------------------------

class TestSignals:
    def test_break_raises_break_signal(self):
        r = rt()
        with pytest.raises(BreakSignal):
            Break().execute(r)

    def test_continue_raises_continue_signal(self):
        r = rt()
        with pytest.raises(ContinueSignal):
            Continue().execute(r)

    def test_return_raises_return_signal_with_value(self):
        r = rt()
        with pytest.raises(ReturnSignal) as exc_info:
            Return(L(42)).execute(r)
        assert exc_info.value.value == 42

    def test_raise_raises_runtime_error(self):
        r = rt()
        with pytest.raises(RuntimeError, match="oops"):
            Raise(L("oops")).execute(r)


# ---------------------------------------------------------------------------
# While
# ---------------------------------------------------------------------------

class TestWhile:
    def test_runs_zero_times_when_condition_false(self):
        r = rt()
        While(L(False), block(Print(L("x")))).execute(r)
        assert r.output == []

    def test_runs_n_times(self):
        r = rt(i=0)
        While(
            Comparison(Var("i"), "<", L(3)),
            block(
                Print(Var("i")),
                Assign("i", Add([Var("i"), L(1)])),
            )
        ).execute(r)
        assert r.output == ["0", "1", "2"]

    def test_updates_outer_variable(self):
        """Core scoping fix: x must be updated in the enclosing scope."""
        r = rt(x=0)
        While(
            Comparison(Var("x"), "<", L(5)),
            block(Assign("x", Add([Var("x"), L(1)])))
        ).execute(r)
        assert r.get("x") == 5

    def test_break_exits_loop(self):
        r = rt(i=0)
        While(
            L(True),
            block(
                If([(Comparison(Var("i"), "==", L(3)), block(Break()))]),
                Assign("i", Add([Var("i"), L(1)])),
            )
        ).execute(r)
        assert r.get("i") == 3

    def test_continue_skips_rest_of_body(self):
        r = rt(i=0)
        While(
            Comparison(Var("i"), "<", L(5)),
            block(
                Assign("i", Add([Var("i"), L(1)])),
                If([(Comparison(Var("i"), "==", L(3)), block(Continue()))]),
                Print(Var("i")),
            )
        ).execute(r)
        # 3 should be skipped
        assert "3" not in r.output
        assert "1" in r.output

    def test_exceeds_max_iter_raises(self):
        r = rt()
        w = While(L(True), block(), max_iter=5)
        with pytest.raises(RuntimeError, match="Infinite loop"):
            w.execute(r)

    def test_global_step_limit_triggers(self):
        r = Runtime(max_steps=10)
        r.set("i", 0)
        w = While(
            Comparison(Var("i"), "<", L(1_000_000)),
            block(Assign("i", Add([Var("i"), L(1)])))
        )
        with pytest.raises(RuntimeError, match="Global step limit"):
            w.execute(r)


# ---------------------------------------------------------------------------
# ForRange
# ---------------------------------------------------------------------------

class TestForRange:
    def test_basic_range(self):
        r = rt()
        ForRange("i", L(0), L(5), block(Print(Var("i")))).execute(r)
        assert r.output == ["0", "1", "2", "3", "4"]

    def test_empty_range(self):
        r = rt()
        ForRange("i", L(5), L(5), block(Print(Var("i")))).execute(r)
        assert r.output == []

    def test_accumulation(self):
        r = rt(total=0)
        ForRange("i", L(1), L(6), block(
            Assign("total", Add([Var("total"), Var("i")]))
        )).execute(r)
        assert r.get("total") == 15  # 1+2+3+4+5

    def test_break(self):
        r = rt()
        ForRange("i", L(0), L(10), block(
            If([(Comparison(Var("i"), "==", L(3)), block(Break()))]),
            Print(Var("i")),
        )).execute(r)
        assert r.output == ["0", "1", "2"]

    def test_continue(self):
        r = rt()
        ForRange("i", L(0), L(5), block(
            If([(Comparison(Var("i"), "==", L(2)), block(Continue()))]),
            Print(Var("i")),
        )).execute(r)
        assert "2" not in r.output
        assert r.output == ["0", "1", "3", "4"]

    def test_loop_var_not_in_outer_scope_after_loop(self):
        r = rt()
        ForRange("i", L(0), L(3), block()).execute(r)
        with pytest.raises(NameError):
            r.get("i")


# ---------------------------------------------------------------------------
# ForEach
# ---------------------------------------------------------------------------

class TestForEach:
    def test_iterate_list(self):
        r = rt()
        ForEach("item", L([10, 20, 30]), block(Print(Var("item")))).execute(r)
        assert r.output == ["10", "20", "30"]

    def test_iterate_string(self):
        r = rt()
        ForEach("ch", L("abc"), block(Print(Var("ch")))).execute(r)
        assert r.output == ["a", "b", "c"]

    def test_iterate_empty(self):
        r = rt()
        ForEach("item", L([]), block(Print(Var("item")))).execute(r)
        assert r.output == []

    def test_break(self):
        r = rt()
        ForEach("x", L([1, 2, 3, 4, 5]), block(
            If([(Comparison(Var("x"), "==", L(3)), block(Break()))]),
            Print(Var("x")),
        )).execute(r)
        assert r.output == ["1", "2"]

    def test_continue(self):
        r = rt()
        ForEach("x", L([1, 2, 3, 4]), block(
            If([(Comparison(Var("x"), "==", L(2)), block(Continue()))]),
            Print(Var("x")),
        )).execute(r)
        assert r.output == ["1", "3", "4"]


# ---------------------------------------------------------------------------
# Repeat
# ---------------------------------------------------------------------------

class TestRepeat:
    def test_runs_n_times(self):
        r = rt(count=0)
        Repeat(L(4), block(Assign("count", Add([Var("count"), L(1)])))).execute(r)
        assert r.get("count") == 4

    def test_zero_times(self):
        r = rt()
        Repeat(L(0), block(Print(L("x")))).execute(r)
        assert r.output == []

    def test_break(self):
        r = rt(count=0)
        Repeat(L(10), block(
            Assign("count", Add([Var("count"), L(1)])),
            If([(Comparison(Var("count"), "==", L(3)), block(Break()))]),
        )).execute(r)
        assert r.get("count") == 3


# ---------------------------------------------------------------------------
# ExprStatement
# ---------------------------------------------------------------------------

class TestExprStatement:
    def test_evaluates_expression(self):
        r = rt()
        # Just make sure it doesn't raise and increments step
        ExprStatement(L(42)).execute(r)
        assert r._steps_executed == 1


# ---------------------------------------------------------------------------
# FunctionDef
# ---------------------------------------------------------------------------

class TestFunctionDef:
    def test_define_and_call(self):
        r = rt()
        func = FunctionDef("square", ["n"], block(Return(Multiply([Var("n"), Var("n")]))))
        func.execute(r)
        result = r.get("square").call(r, [7])
        assert result == 49

    def test_wrong_arity_raises(self):
        r = rt()
        func = FunctionDef("f", ["a", "b"], block())
        func.execute(r)
        with pytest.raises(TypeError, match="expects 2"):
            r.get("f").call(r, [1])

    def test_function_does_not_leak_params(self):
        r = rt()
        func = FunctionDef("f", ["x"], block())
        func.execute(r)
        func.call(r, [99])
        with pytest.raises(NameError):
            r.get("x")

    def test_recursive_fibonacci(self):
        r = rt()
        # fib(n): if n <= 1 return n else return fib(n-1) + fib(n-2)
        from src.logic.ast.expressions import FunctionCall, Subtract
        func = FunctionDef("fib", ["n"], block(
            If(
                [(Comparison(Var("n"), "<=", L(1)), block(Return(Var("n"))))],
                else_block=block(
                    Return(Add([
                        FunctionCall("fib", [Subtract([Var("n"), L(1)])]),
                        FunctionCall("fib", [Subtract([Var("n"), L(2)])]),
                    ]))
                )
            )
        ))
        func.execute(r)
        assert r.get("fib").call(r, [10]) == 55


# ---------------------------------------------------------------------------
# ClassDef
# ---------------------------------------------------------------------------

class TestClassDef:
    def test_define_class(self):
        r = rt()
        ClassDef("Animal", block()).execute(r)
        assert r.get("Animal") is not None

    def test_instantiate_and_set_field(self):
        r = rt()
        ClassDef("Dog", block()).execute(r)
        dog = r.get("Dog").instantiate(r, [])
        dog.set_attr("name", "Rex")
        assert dog.get_attr("name") == "Rex"

    def test_class_with_init(self):
        from src.logic.ast.expressions import FunctionCall
        r = rt()
        # class Counter: def __init__(self, start): self.value = start
        init_body = block(Assign("self.value", Var("start")))
        init_func = FunctionDef("__init__", ["self", "start"], init_body)
        ClassDef("Counter", block(init_func)).execute(r)
        counter = r.get("Counter").instantiate(r, [10])
        assert counter.get_attr("value") == 10

    def test_method_call(self):
        from src.logic.ast.expressions import FunctionCall, GetAttr
        r = rt()
        # class Adder: def add(self, x): return self.base + x
        method_body = block(Return(Add([GetAttr(Var("self"), "base"), Var("x")])))
        method = FunctionDef("add", ["self", "x"], method_body)
        ClassDef("Adder", block(method)).execute(r)
        adder = r.get("Adder").instantiate(r, [])
        adder.set_attr("base", 5)
        r.set("a", adder)
        result = FunctionCall(GetAttr(Var("a"), "add"), [L(3)]).eval(r)
        assert result == 8


# ---------------------------------------------------------------------------
# TryExcept
# ---------------------------------------------------------------------------

class TestTryExcept:
    def test_no_exception_runs_try_body(self):
        r = rt()
        TryExcept(block(Print(L("ok"))), []).execute(r)
        assert r.output == ["ok"]

    def test_exception_is_caught(self):
        r = rt()
        handler = ExceptHandler(None, None, block(Print(L("caught"))))
        TryExcept(block(Raise(L("err"))), [handler]).execute(r)
        assert r.output == ["caught"]

    def test_exception_var_is_bound(self):
        r = rt()
        handler = ExceptHandler(None, "e", block(Print(Var("e"))))
        TryExcept(block(Raise(L("oops"))), [handler]).execute(r)
        assert "oops" in r.output[0]

    def test_unhandled_exception_propagates(self):
        r = rt()
        with pytest.raises(RuntimeError, match="unhandled"):
            TryExcept(block(Raise(L("unhandled"))), []).execute(r)

    def test_else_body_runs_when_no_exception(self):
        r = rt()
        TryExcept(
            block(Print(L("try"))),
            [],
            else_body=block(Print(L("else"))),
        ).execute(r)
        assert r.output == ["try", "else"]

    def test_else_body_skipped_when_exception(self):
        r = rt()
        handler = ExceptHandler(None, None, block(Print(L("caught"))))
        TryExcept(
            block(Raise(L("err"))),
            [handler],
            else_body=block(Print(L("else"))),
        ).execute(r)
        assert "else" not in r.output

    def test_finally_always_runs_no_exception(self):
        r = rt()
        TryExcept(
            block(Print(L("try"))),
            [],
            finally_body=block(Print(L("finally"))),
        ).execute(r)
        assert r.output == ["try", "finally"]

    def test_finally_always_runs_with_exception(self):
        r = rt()
        handler = ExceptHandler(None, None, block(Print(L("caught"))))
        TryExcept(
            block(Raise(L("err"))),
            [handler],
            finally_body=block(Print(L("finally"))),
        ).execute(r)
        assert "finally" in r.output


# ---------------------------------------------------------------------------
# JsonParse / JsonStringify / CsvParse
# ---------------------------------------------------------------------------

class TestJsonParse:
    def test_parse_object(self):
        r = rt()
        JsonParse(L('{"key": 42}'), "result").execute(r)
        assert r.get("result") == {"key": 42}

    def test_parse_array(self):
        r = rt()
        JsonParse(L("[1, 2, 3]"), "arr").execute(r)
        assert r.get("arr") == [1, 2, 3]

    def test_invalid_json_raises(self):
        r = rt()
        with pytest.raises(Exception):
            JsonParse(L("{not valid}"), "x").execute(r)


class TestJsonStringify:
    def test_dict_to_string(self):
        import json
        r = rt()
        JsonStringify(L({"a": 1}), "s").execute(r)
        assert json.loads(r.get("s")) == {"a": 1}

    def test_list_to_string(self):
        import json
        r = rt()
        JsonStringify(L([1, 2, 3]), "s").execute(r)
        assert json.loads(r.get("s")) == [1, 2, 3]


class TestCsvParse:
    def test_basic_csv(self):
        r = rt()
        CsvParse(L("name,age\nalice,30\nbob,25"), "rows").execute(r)
        rows = r.get("rows")
        assert len(rows) == 2
        assert rows[0]["name"] == "alice"
        assert rows[1]["age"] == "25"

    def test_empty_csv(self):
        r = rt()
        CsvParse(L("name,age"), "rows").execute(r)
        assert r.get("rows") == []
