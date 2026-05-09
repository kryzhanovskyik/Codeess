"""
Tests for src/logic/ast/expressions.py
Each expression class is tested directly (no JSON parsing).
"""
import pytest
from src.logic.runtime.runtime import Runtime
from src.logic.ast.expressions import (
    Literal, Var,
    Add, Subtract, Multiply, Divide, Modulo,
    And, Or, Not,
    Comparison, IfTernary,
    FunctionCall, Lambda,
    ListLiteral, DictLiteral, SetLiteral, TupleLiteral,
    NewInstance, GetAttr, SetAttr, Index,
)
from src.logic.ast.statements import FunctionDef, Block, Assign, ClassDef


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def rt(**vars):
    r = Runtime()
    for k, v in vars.items():
        r.set(k, v)
    return r


def L(v):
    return Literal(v)


# ---------------------------------------------------------------------------
# Literal
# ---------------------------------------------------------------------------

class TestLiteral:
    @pytest.mark.parametrize("value", [0, 1, -5, 3.14, "hello", True, False, None, [], {}])
    def test_returns_value_unchanged(self, value):
        assert L(value).eval(rt()) is value or L(value).eval(rt()) == value


# ---------------------------------------------------------------------------
# Var
# ---------------------------------------------------------------------------

class TestVar:
    def test_reads_existing_variable(self):
        assert Var("x").eval(rt(x=10)) == 10

    def test_raises_name_error_for_undefined(self):
        with pytest.raises(NameError, match="x"):
            Var("x").eval(rt())

    def test_reads_builtin(self):
        assert Var("len").eval(rt()) is len


# ---------------------------------------------------------------------------
# Arithmetic
# ---------------------------------------------------------------------------

class TestAdd:
    def test_two_ints(self):
        assert Add([L(2), L(3)]).eval(rt()) == 5

    def test_many_ints(self):
        assert Add([L(1), L(2), L(3), L(4)]).eval(rt()) == 10

    def test_string_concatenation(self):
        assert Add([L("Hello"), L(" "), L("World")]).eval(rt()) == "Hello World"

    def test_float(self):
        assert Add([L(1.5), L(2.5)]).eval(rt()) == 4.0


class TestSubtract:
    def test_two_ints(self):
        assert Subtract([L(10), L(3)]).eval(rt()) == 7

    def test_single_operand_returns_value(self):
        assert Subtract([L(5)]).eval(rt()) == 5

    def test_multiple(self):
        assert Subtract([L(10), L(3), L(2)]).eval(rt()) == 5


class TestMultiply:
    def test_two_ints(self):
        assert Multiply([L(3), L(4)]).eval(rt()) == 12

    def test_many(self):
        assert Multiply([L(2), L(3), L(4)]).eval(rt()) == 24


class TestDivide:
    def test_basic(self):
        assert Divide([L(10), L(4)]).eval(rt()) == 2.5

    def test_single_returns_value(self):
        assert Divide([L(7)]).eval(rt()) == 7

    def test_multiple(self):
        result = Divide([L(100), L(5), L(4)]).eval(rt())
        assert result == 5.0


class TestModulo:
    def test_basic(self):
        assert Modulo([L(10), L(3)]).eval(rt()) == 1

    def test_even(self):
        assert Modulo([L(10), L(2)]).eval(rt()) == 0

    def test_single_returns_value(self):
        assert Modulo([L(7)]).eval(rt()) == 7


# ---------------------------------------------------------------------------
# Boolean logic
# ---------------------------------------------------------------------------

class TestAnd:
    def test_both_true(self):
        assert And([L(True), L(True)]).eval(rt()) is True

    def test_one_false(self):
        assert And([L(True), L(False)]).eval(rt()) is False

    def test_short_circuit_on_false(self):
        # If first operand is False, subsequent ones are not evaluated
        called = []
        class Side(Literal):
            def eval(self, runtime):
                called.append(1)
                return super().eval(runtime)
        And([L(False), Side(True)]).eval(rt())
        assert called == []


class TestOr:
    def test_both_false(self):
        assert Or([L(False), L(False)]).eval(rt()) is False

    def test_one_true(self):
        assert Or([L(False), L(True)]).eval(rt()) is True

    def test_short_circuit_on_true(self):
        called = []
        class Side(Literal):
            def eval(self, runtime):
                called.append(1)
                return super().eval(runtime)
        Or([L(True), Side(False)]).eval(rt())
        assert called == []


class TestNot:
    def test_true_becomes_false(self):
        assert Not(L(True)).eval(rt()) is False

    def test_false_becomes_true(self):
        assert Not(L(False)).eval(rt()) is True

    def test_truthy_value(self):
        assert Not(L(1)).eval(rt()) is False

    def test_falsy_value(self):
        assert Not(L(0)).eval(rt()) is True


# ---------------------------------------------------------------------------
# Comparison
# ---------------------------------------------------------------------------

class TestComparison:
    @pytest.mark.parametrize("op,a,b,expected", [
        (">",  5, 3, True),
        (">",  3, 5, False),
        ("<",  2, 4, True),
        ("<",  4, 2, False),
        ("==", 3, 3, True),
        ("==", 3, 4, False),
        ("!=", 3, 4, True),
        ("!=", 3, 3, False),
        (">=", 5, 5, True),
        (">=", 4, 5, False),
        ("<=", 5, 5, True),
        ("<=", 6, 5, False),
    ])
    def test_numeric(self, op, a, b, expected):
        assert Comparison(L(a), op, L(b)).eval(rt()) == expected

    def test_string_equality(self):
        assert Comparison(L("abc"), "==", L("abc")).eval(rt()) is True

    def test_unknown_op_raises(self):
        with pytest.raises((KeyError, ValueError)):
            Comparison(L(1), "??", L(1)).eval(rt())


# ---------------------------------------------------------------------------
# IfTernary
# ---------------------------------------------------------------------------

class TestIfTernary:
    def test_condition_true_returns_then(self):
        assert IfTernary(L(True), L("yes"), L("no")).eval(rt()) == "yes"

    def test_condition_false_returns_otherwise(self):
        assert IfTernary(L(False), L("yes"), L("no")).eval(rt()) == "no"

    def test_with_comparison(self):
        expr = IfTernary(Comparison(Var("x"), ">", L(0)), L("pos"), L("non-pos"))
        assert expr.eval(rt(x=5)) == "pos"
        assert expr.eval(rt(x=-1)) == "non-pos"


# ---------------------------------------------------------------------------
# FunctionCall
# ---------------------------------------------------------------------------

class TestFunctionCall:
    def test_call_builtin_len(self):
        r = rt()
        assert FunctionCall("len", [L([1, 2, 3])]).eval(r) == 3

    def test_call_builtin_str(self):
        r = rt()
        assert FunctionCall("str", [L(42)]).eval(r) == "42"

    def test_call_user_function_no_return(self):
        from src.logic.ast.statements import Return
        r = Runtime()
        # Function with no return statement → returns None
        func = FunctionDef("greet", [], Block([]))
        func.execute(r)
        assert FunctionCall("greet", []).eval(r) is None

    def test_call_user_function_with_return(self):
        from src.logic.ast.statements import Return
        r = Runtime()
        func = FunctionDef("double", ["x"], Block([
            Return(Multiply([Var("x"), L(2)]))
        ]))
        func.execute(r)
        assert FunctionCall("double", [L(5)]).eval(r) == 10

    def test_call_user_function_wrong_arity(self):
        from src.logic.ast.statements import Return
        r = Runtime()
        func = FunctionDef("f", ["a", "b"], Block([]))
        func.execute(r)
        with pytest.raises(TypeError, match="expects 2"):
            FunctionCall("f", [L(1)]).eval(r)

    def test_int_conversion_of_numeric_string(self):
        r = rt()
        assert FunctionCall("int", [L("42")]).eval(r) == 42

    def test_int_conversion_with_whitespace(self):
        r = rt()
        assert FunctionCall("int", [L("  7  ")]).eval(r) == 7

    def test_int_conversion_empty_string_returns_zero(self):
        r = rt()
        assert FunctionCall("int", [L("")]).eval(r) == 0

    def test_int_conversion_invalid_string_raises(self):
        r = rt()
        with pytest.raises(ValueError, match="Invalid input for int"):
            FunctionCall("int", [L("abc")]).eval(r)

    def test_call_non_callable_raises(self):
        r = rt(x=42)
        with pytest.raises(TypeError):
            FunctionCall("x", []).eval(r)


# ---------------------------------------------------------------------------
# Lambda
# ---------------------------------------------------------------------------

class TestLambda:
    def test_lambda_with_single_param(self):
        r = rt()
        lam = Lambda(["x"], Add([Var("x"), L(1)]))
        fn = lam.eval(r)
        assert fn(4) == 5

    def test_lambda_with_no_params(self):
        r = rt()
        lam = Lambda([], L(99))
        assert lam.eval(r)() == 99

    def test_lambda_closes_over_outer_variable(self):
        r = rt(base=10)
        lam = Lambda(["x"], Add([Var("x"), Var("base")]))
        fn = lam.eval(r)
        assert fn(5) == 15


# ---------------------------------------------------------------------------
# Collection literals
# ---------------------------------------------------------------------------

class TestListLiteral:
    def test_empty(self):
        assert ListLiteral([]).eval(rt()) == []

    def test_with_elements(self):
        assert ListLiteral([L(1), L(2), L(3)]).eval(rt()) == [1, 2, 3]

    def test_nested(self):
        assert ListLiteral([L(1), ListLiteral([L(2)])]).eval(rt()) == [1, [2]]


class TestDictLiteral:
    def test_empty(self):
        assert DictLiteral([]).eval(rt()) == {}

    def test_with_entries(self):
        result = DictLiteral([(L("a"), L(1)), (L("b"), L(2))]).eval(rt())
        assert result == {"a": 1, "b": 2}


class TestSetLiteral:
    def test_basic(self):
        assert SetLiteral([L(1), L(2), L(3)]).eval(rt()) == {1, 2, 3}

    def test_deduplication(self):
        assert SetLiteral([L(1), L(1), L(2)]).eval(rt()) == {1, 2}


class TestTupleLiteral:
    def test_basic(self):
        assert TupleLiteral([L(1), L(2)]).eval(rt()) == (1, 2)

    def test_empty(self):
        assert TupleLiteral([]).eval(rt()) == ()


# ---------------------------------------------------------------------------
# Index
# ---------------------------------------------------------------------------

class TestIndex:
    def test_list_by_int(self):
        assert Index(L([10, 20, 30]), L(1)).eval(rt()) == 20

    def test_dict_by_key(self):
        assert Index(L({"a": 1}), L("a")).eval(rt()) == 1

    def test_string_by_index(self):
        assert Index(L("abc"), L(0)).eval(rt()) == "a"

    def test_negative_index(self):
        assert Index(L([1, 2, 3]), L(-1)).eval(rt()) == 3

    def test_out_of_range_raises(self):
        with pytest.raises(IndexError):
            Index(L([1, 2]), L(5)).eval(rt())


# ---------------------------------------------------------------------------
# GetAttr / SetAttr (on Instance objects)
# ---------------------------------------------------------------------------

class TestGetSetAttr:
    def _make_instance(self):
        from src.logic.ast.statements import ClassDef, Block, Assign
        class_def = ClassDef("Point", Block([]))
        r = Runtime()
        r.set("Point", class_def)
        instance = class_def.instantiate(r, [])
        return r, instance

    def test_set_and_get_field(self):
        _, inst = self._make_instance()
        inst.set_attr("x", 42)
        assert inst.get_attr("x") == 42

    def test_get_undefined_attr_raises(self):
        _, inst = self._make_instance()
        with pytest.raises(AttributeError, match="z"):
            inst.get_attr("z")

    def test_getattr_expression(self):
        r, inst = self._make_instance()
        inst.set_attr("name", "alice")
        r.set("obj", inst)
        result = GetAttr(Var("obj"), "name").eval(r)
        assert result == "alice"

    def test_setattr_expression(self):
        r, inst = self._make_instance()
        r.set("obj", inst)
        SetAttr(Var("obj"), "score", L(100)).eval(r)
        assert inst.get_attr("score") == 100


# ---------------------------------------------------------------------------
# NewInstance
# ---------------------------------------------------------------------------

class TestNewInstance:
    def test_instantiate_without_init(self):
        r = Runtime()
        r.set("Empty", ClassDef("Empty", Block([])))
        ClassDef("Empty", Block([])).execute(r)
        inst = NewInstance("Empty", []).eval(r)
        assert inst is not None

    def test_non_class_raises(self):
        r = rt(x=42)
        with pytest.raises(TypeError, match="not a class"):
            NewInstance("x", []).eval(r)
