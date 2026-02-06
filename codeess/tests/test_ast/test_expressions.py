import pytest
from contextlib import nullcontext as does_not_raise

from src.app.runtime.runtime import Runtime
from src.app.ast.expressions import Literal, Var, Add, Subtract, Multiply, Divide


@pytest.fixture
def runtime():
    runtime = Runtime()
    runtime.variables["test_var"] = 5

    return runtime


class TestExpression:
    @pytest.mark.parametrize(
        "expression, res, expectation",
        [
            (Literal(5), 5, does_not_raise()),

            (Var("test_var"), 5, does_not_raise()),
            (Var("unknown_var"), 5, pytest.raises(KeyError)),

            (Add([Literal(5), Literal(5)]), 10, does_not_raise()),
            (Add([Var("test_var"), Literal(5)]), 10, does_not_raise()),

            (Subtract([Literal(5), Literal(5)]), 0, does_not_raise()),
            (Subtract([]), [], does_not_raise()),

            (Multiply([Literal(5), Literal(5)]), 25, does_not_raise()),
            (Multiply([Add([Literal(5), Literal(5)]), Literal(2)]), 20, does_not_raise()),
            
            (Divide([Literal(5), Literal(5)]), 1, does_not_raise()),
            (Divide([Literal(5), Literal(0)]), 0, pytest.raises(ZeroDivisionError)),
        ]
    )

    def test_eval(self, runtime, expression, res, expectation):
        with expectation:
            assert expression.eval(runtime) == res