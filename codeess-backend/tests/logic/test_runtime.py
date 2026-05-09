"""
Tests for src/logic/runtime/runtime.py
Covers: scope stack, get/set semantics, builtins, step counter, step limit.
"""
import pytest
from src.logic.runtime.runtime import Runtime


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

@pytest.fixture
def rt():
    return Runtime()


# ---------------------------------------------------------------------------
# Initial state
# ---------------------------------------------------------------------------

class TestRuntimeInit:
    def test_starts_with_one_scope(self, rt):
        assert len(rt.scopes) == 1

    def test_output_is_empty(self, rt):
        assert rt.output == []

    def test_steps_start_at_zero(self, rt):
        assert rt._steps_executed == 0

    def test_default_max_steps(self, rt):
        assert rt._max_steps == 1_000_000


# ---------------------------------------------------------------------------
# push_scope / pop_scope
# ---------------------------------------------------------------------------

class TestScopes:
    def test_push_adds_scope(self, rt):
        rt.push_scope()
        assert len(rt.scopes) == 2

    def test_pop_removes_scope(self, rt):
        rt.push_scope()
        rt.pop_scope()
        assert len(rt.scopes) == 1

    def test_pop_global_scope_raises(self, rt):
        with pytest.raises(RuntimeError, match="Cannot pop global scope"):
            rt.pop_scope()


# ---------------------------------------------------------------------------
# set / get – flat (single scope)
# ---------------------------------------------------------------------------

class TestSetGetFlat:
    def test_set_and_get_in_global_scope(self, rt):
        rt.set("x", 42)
        assert rt.get("x") == 42

    def test_get_undefined_raises_name_error(self, rt):
        with pytest.raises(NameError, match="x"):
            rt.get("x")

    def test_overwrite_value_in_same_scope(self, rt):
        rt.set("x", 1)
        rt.set("x", 2)
        assert rt.get("x") == 2


# ---------------------------------------------------------------------------
# set / get – variable scoping (key fix: set updates nearest existing scope)
# ---------------------------------------------------------------------------

class TestSetGetScoping:
    def test_inner_scope_sees_outer_variable(self, rt):
        rt.set("x", 10)
        rt.push_scope()
        assert rt.get("x") == 10

    def test_set_in_inner_scope_updates_outer_variable(self, rt):
        """The core bug fix: assigning x inside a loop body must mutate the
        outer scope where x lives, not shadow it with a new inner binding."""
        rt.set("x", 0)
        rt.push_scope()
        rt.set("x", 99)      # x already exists in outer scope
        rt.pop_scope()
        assert rt.get("x") == 99  # outer x was updated

    def test_set_new_var_in_inner_scope_stays_local(self, rt):
        rt.push_scope()
        rt.set("local_var", "hello")
        rt.pop_scope()
        with pytest.raises(NameError):
            rt.get("local_var")

    def test_nested_scopes_update_deepest_existing_scope(self, rt):
        rt.set("counter", 0)
        rt.push_scope()
        rt.push_scope()
        rt.set("counter", 5)   # should propagate two levels up
        rt.pop_scope()
        rt.pop_scope()
        assert rt.get("counter") == 5

    def test_shadowing_does_not_affect_outer_when_inner_creates_new(self, rt):
        """When the variable does NOT exist in any outer scope, it is created
        in the current (innermost) scope and disappears after pop."""
        rt.push_scope()
        rt.set("fresh", 7)
        rt.pop_scope()
        with pytest.raises(NameError):
            rt.get("fresh")

    def test_multiple_nested_iterations_accumulate(self, rt):
        """Simulates a loop that increments a counter 5 times."""
        rt.set("n", 0)
        for _ in range(5):
            rt.push_scope()
            current = rt.get("n")
            rt.set("n", current + 1)
            rt.pop_scope()
        assert rt.get("n") == 5


# ---------------------------------------------------------------------------
# Builtins
# ---------------------------------------------------------------------------

class TestBuiltins:
    @pytest.mark.parametrize("name,expected", [
        ("len", len),
        ("str", str),
        ("int", int),
        ("float", float),
        ("bool", bool),
        ("list", list),
        ("dict", dict),
        ("sum", sum),
        ("min", min),
        ("max", max),
        ("abs", abs),
        ("type", type),
    ])
    def test_builtin_accessible(self, rt, name, expected):
        assert rt.get(name) is expected

    def test_builtin_print_appends_to_output(self, rt):
        rt._builtin_print("hello", "world")
        assert rt.output == ["hello world"]

    def test_builtin_print_multiple_calls(self, rt):
        rt._builtin_print("a")
        rt._builtin_print("b")
        assert rt.output == ["a", "b"]

    def test_builtin_input_pops_from_inputs(self):
        rt = Runtime(inputs=["42"])
        val = rt._builtin_input()
        assert val == "42"
        assert rt._inputs == []

    def test_builtin_input_exhausted_sets_flag(self, rt):
        val = rt._builtin_input()
        assert val == ""
        assert rt._input_exhausted is True

    def test_builtin_input_with_prompt_appends_prompt(self):
        rt = Runtime(inputs=["5"])
        rt._builtin_input("Enter: ")
        assert "Enter: " in rt.output


# ---------------------------------------------------------------------------
# Step counter & global step limit
# ---------------------------------------------------------------------------

class TestStepLimit:
    def test_custom_max_steps(self):
        rt = Runtime(max_steps=100)
        assert rt._max_steps == 100

    def test_steps_can_be_incremented_manually(self, rt):
        rt._steps_executed = 5
        assert rt._steps_executed == 5
