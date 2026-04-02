import pytest
from contextlib import nullcontext as does_not_raise

from src.app.runtime.runtime import Runtime
from src.app.ast.expressions import Literal as L
from src.app.ast.statements import (
    Assign, Print,
    Return, Raise,
    ReturnSignal, ContinueSignal, BreakSignal,
    If, Block,
    While, Repeat, Break
)


@pytest.fixture
def runtime():
    runtime = Runtime()
    return runtime


class TestStatement:
    #print(f"\n{'=' * 20}{runtime.variables}{'=' * 20}")
    #print(f"\n{'=' * 20}{runtime.output}{'=' * 20}")
    
    @pytest.mark.parametrize(
        "statement, test_name_var, res, expectation",
        [
            (Assign("test_name_var", L("Hi")), "test_name_var", "Hi", does_not_raise()),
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
            (Print(L("Hello World!")), "Hello World!", does_not_raise()),
        ]
    )
    def test_print(self, runtime, statement, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert runtime.output[-1] == res


    @pytest.mark.parametrize(
        "statement, res, expectation",
        [
            (Return(L("Wau")), "Wau", pytest.raises(ReturnSignal)),
        ]
    )        
    def test_return_signal(self, runtime, statement, res, expectation):
        with expectation as excinfo:
            statement.execute(runtime)

        assert excinfo.value.value == res


    @pytest.mark.parametrize(
        "statement, expectation",
        [
            (Raise(L("Custom Error!!!!!")), pytest.raises(RuntimeError, match="Custom Error!!!!!")),
        ]
    )
    def test_raise(self, runtime, statement, expectation):
        with expectation:
            statement.execute(runtime)


    @pytest.mark.parametrize(
        "statement, test_name_var, res, expectation",
        [
            (If([(
                L(True),
                Block([Assign("test_if_var", L(1))])
            )]), "test_if_var", 1, does_not_raise()),
        ]
    )
    def test_if(self, runtime, statement, test_name_var, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert test_name_var in runtime.variables
            assert runtime.variables[test_name_var] == res

    @pytest.mark.parametrize(
        "statement, test_name_var, res, expectation",
        [
            (If([(
                L(False),
                Block([Assign("test_if_var", L(1))])
            )], Block([Assign("test_if_var", L(0))])), "test_if_var", 0, does_not_raise()),
        ]
    )
    def test_if_else(self, runtime, statement, test_name_var, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert test_name_var in runtime.variables
            assert runtime.variables[test_name_var] == res

    
    @pytest.mark.parametrize(
        "statement, var_name, res, expectation",
        [
            (While(
                L(True),
                Block([Assign("x", L(1)), Break()])
            ), "x", 1, does_not_raise())
        ]
    )
    def test_while_with_break(self, runtime, statement, var_name, res, expectation):
        with expectation:
            statement.execute(runtime)
            assert runtime.variables[var_name] == res

    @pytest.mark.parametrize(
        "statement, res, expectation",
        [
            (
                Repeat(L(5), Block([Print(L("K"))])),
                ["K", "K", "K", "K", "K"],
                does_not_raise()
            ),
        ]
    )
    def test_repeat(self, runtime, statement, res, expectation):
        with expectation:
            statement.execute(runtime)

            assert len(runtime.output) == 5
            assert runtime.output == res