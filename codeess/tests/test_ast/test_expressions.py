import pytest
from contextlib import nullcontext as does_not_raise

from src.app.runtime.runtime import Runtime
from src.app.ast.expressions import (
    Literal as L, Var,
    Add, Subtract, Multiply, Divide,
    And, Or, Not,
    Comparison, IfTernary
)


@pytest.fixture
def runtime():
    runtime = Runtime()
    runtime.variables["test_var"] = 5

    return runtime


class TestExpression:
    @pytest.mark.parametrize(
        "expression, res, expectation",
        [
            (L(5), 5, does_not_raise()),

            (Var("test_var"), 5, does_not_raise()),
            (Var("unknown_var"), 5, pytest.raises(KeyError)),

            (Add([L(5), L(5)]), 10, does_not_raise()),
            (Add([Var("test_var"), L(5)]), 10, does_not_raise()),

            (Subtract([L(5), L(5)]), 0, does_not_raise()),
            (Subtract([]), [], does_not_raise()),

            (Multiply([L(5), L(5)]), 25, does_not_raise()),
            (Multiply([Add([L(5), L(5)]), L(2)]), 20, does_not_raise()),
            
            (Divide([L(5), L(5)]), 1, does_not_raise()),
            (Divide([L(5), L(0)]), 0, pytest.raises(ZeroDivisionError)),

            (And([L(True), L(True), L(True)]), True, does_not_raise()),
            (And([L(True), L(True), L(False)]), False, does_not_raise()),

            (Or([L(False), L(False), L(True)]), True, does_not_raise()),
            (Or([L(False), L(False), L(False)]), False, does_not_raise()),

            (Not(L(True)), False, does_not_raise()),
            (Not(L(False)), True, does_not_raise()),

            (Comparison(L(True), ">", L(False)), True, does_not_raise()),
            (Comparison(L(True), "<", L(False)), False, does_not_raise()),
            (Comparison(L(True), "==", L(False)), False, does_not_raise()),
            (Comparison(L(True), "!=", L(False)), True, does_not_raise()),

            (Comparison(L(True), ">=", L(False)), True, does_not_raise()),
            (Comparison(L(True), ">=", L(True)), True, does_not_raise()),
            (Comparison(L(True), "<=", L(False)), False, does_not_raise()),
            (Comparison(L(False), "<=", L(False)), True, does_not_raise()),

            (IfTernary(Comparison(L(True), "==", L(True)), L(True), L(False)), True, does_not_raise()),
            (IfTernary(Comparison(L(True), "!=", L(True)), L(True), L(False)), False, does_not_raise()),
        ]
    )
    def test_eval(self, runtime, expression, res, expectation):
        with expectation:
            assert expression.eval(runtime) == res