import pytest
from contextlib import nullcontext as does_not_raise

from src.app.runtime.runtime import Runtime
from src.app.ast.expressions import Literal
from src.app.ast.statements import Assign, Print


@pytest.fixture
def runtime():
    runtime = Runtime()
    return runtime


class Teststatement:
    @pytest.mark.parametrize(
        "statement, test_name_var, res, expectation",
        [
            (Assign("test_name_var", Literal("Hi")), "test_name_var", "Hi", does_not_raise()),
        ]
    )

    def test_assign(self, runtime, statement, test_name_var, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert test_name_var in runtime.variables
            assert runtime.variables[test_name_var] == res


    @pytest.mark.parametrize(
        "statement, res, expectation",
        [
            (Print(Literal("Hello World!")), "Hello World!", does_not_raise()),
        ]
    )

    def test_print(self, runtime, statement, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert runtime.output[-1] == res