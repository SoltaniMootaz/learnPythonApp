---
id: pytest-basics
title: Tests, marks and parametrize
---

pytest needs a terminal, so run this subject's code on your computer. The exercises on this page let you practise what makes a good test. The examples were tested with pytest 9.2.

Make a project to work in, with one module to test:

```bash
uv init --python 3.14 shop
cd shop
uv add --dev pytest
```

```python
# src/shop/pricing.py
def discount(price: float, percent: float) -> float:
    """Return the price after a discount in percent."""
    if not 0 <= percent <= 100:
        raise ValueError(f"percent must be between 0 and 100, got {percent}")
    return price * (1 - percent / 100)
```

```python
# tests/test_pricing.py
import pytest

from shop.pricing import discount


def test_takes_percent_off():
    assert discount(200, 25) == 150


def test_float_result():
    assert discount(0.3, 10) == pytest.approx(0.27)


def test_refuses_more_than_100_percent():
    with pytest.raises(ValueError, match="between 0 and 100"):
        discount(200, 101)
```

## How pytest finds tests

It looks for files named `test_*.py` or `*_test.py`, and in them for functions named `test_*` and classes named `Test*` that have no `__init__`. A class is only a way to group tests: each test gets a new object. Set the directory in `pyproject.toml`:

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-ra --strict-markers"
```

`-ra` explains skipped and failed tests at the end. `--strict-markers` turns a typo in a mark into an error.

## Assertions

Use plain `assert`. pytest rewrites it to show the values, and the difference between long lists, dicts and strings.

- `pytest.approx` compares floats, also inside lists and dicts.
- `pytest.raises(Error, match="...")` checks that the block raises. `match` is a regular expression, searched in the message. Keep **only the failing call** in the block, or another line may raise and hide a bug. `as info` gives you `info.value`, the exception.
- `assert (a == b, "message")` with brackets is always true, because a tuple isn't empty. Write `assert a == b, "message"`.

Give a test a name that says the behaviour. Then a failure explains itself. Order the body as **arrange, act, assert**, and test one behaviour.

## parametrize

It runs one test with many inputs. Each case passes or fails by itself:

```python
# tests/test_cases.py
import pytest

from shop.pricing import discount


@pytest.mark.parametrize(
    ("price", "percent", "expected"),
    [
        (100, 0, 100),
        (100, 100, 0),
        pytest.param(80, 25, 60, id="a quarter off"),
    ],
)
def test_discount(price, percent, expected):
    assert discount(price, percent) == expected


@pytest.mark.parametrize("percent", [-1, 101])
def test_bad_percent(percent):
    with pytest.raises(ValueError):
        discount(100, percent)
```

Two `parametrize` marks on one test give every combination.

## Marks

```python
# tests/test_marks.py
import sys

import pytest


@pytest.mark.skipif(sys.platform == "win32", reason="needs a Unix system")
def test_unix_only(): ...


@pytest.mark.xfail(reason="bug 123", strict=True)
def test_known_bug():
    assert 0.1 + 0.2 == 0.3


@pytest.mark.slow
def test_big_import(): ...
```

`xfail` marks a known failure. With `strict=True`, the run fails when the test starts to pass, so you remember to remove the mark. Declare your own marks in the settings: `markers = ["slow: takes more than a second"]`.

## Run a part

```bash
uv run pytest tests/test_pricing.py::test_float_result   # one test
uv run pytest -k "discount and not bad"                  # by name
uv run pytest -m "not slow"                              # by mark
uv run pytest --lf -x                                    # last failures, stop at the first
uv run pytest --durations=5                              # the slowest tests
uv run pytest -s                                         # show print output
```

```note js
pytest is close to Vitest or Jest, without `describe` and `expect`: `expect(x).toEqual(y)` is `assert x == y`, `toThrow` is `pytest.raises`, and `test.each` is `parametrize`. There is no global `beforeEach`. Fixtures do that job, and a test asks for the ones it needs.
```

```quiz pytest-raises
What is wrong with this test? The `with pytest.raises(ValueError):` block contains two lines: `data = load("prices.csv")` and `discount(data[0], 200)`.
--- options
- [ ] `raises` can't check a `ValueError`
- [x] It passes when `load` raises the `ValueError`
- [ ] A block can have only one line
--- why
Any line in the block can satisfy `raises`. Move `load` above the block, so that only the call you test is inside.
```

```exercise test-clamp
title: Write tests that catch bugs
`clamp(value, low, high)` returns `value`, but never less than `low` or more than `high`. It raises `ValueError` when `low` is larger than `high`.

Write `check(clamp)`. It tests the function it is given with `assert`, as a pytest test would. It must pass for a correct `clamp`, and raise an `AssertionError` for each of five broken ones that the tests try.
--- starter
def check(clamp):
    assert clamp(5, 0, 10) == 5


def clamp(value, low, high):
    if low > high:
        raise ValueError("low is larger than high")
    return max(low, min(value, high))


check(clamp)
print("your tests pass for the correct version")
--- hint
Test a value below, one above, and one between the limits. Use negative numbers too.
--- hint
Without pytest, check an exception like this: `try:` the call, `except ValueError: pass`, and `else: raise AssertionError("no error")`.
--- hint
What if `low == high`? That is valid.
--- solution
def check(clamp):
    assert clamp(5, 0, 10) == 5
    assert clamp(-5, 0, 10) == 0
    assert clamp(15, 0, 10) == 10
    assert clamp(-7, -10, -5) == -7
    assert clamp(9, 3, 3) == 3
    try:
        clamp(5, 10, 0)
    except ValueError:
        pass
    else:
        raise AssertionError("low > high should raise ValueError")
--- tests
def _catches(broken):
    try:
        check(broken)
    except AssertionError:
        return
    except Exception as error:
        ok(False, f"your tests should fail with AssertionError, not {error!r}")
    ok(False, "your tests passed for this broken version")

def _guard(low, high):
    if low > high:
        raise ValueError

def test_correct():
    """Passes for the correct function"""
    def good(value, low, high):
        _guard(low, high)
        return max(low, min(value, high))
    check(good)

def test_no_low():
    """Catches a clamp that ignores low"""
    def bad(value, low, high):
        _guard(low, high)
        return min(value, high)
    _catches(bad)

def test_no_high():
    """Catches a clamp that ignores high"""
    def bad(value, low, high):
        _guard(low, high)
        return max(value, low)
    _catches(bad)

def test_no_error():
    """Catches a clamp that never raises"""
    _catches(lambda value, low, high: max(low, min(value, high)))

def test_equal_limits():
    """Catches a clamp that refuses equal limits"""
    def bad(value, low, high):
        if low >= high:
            raise AssertionError("equal limits refused")
        return max(low, min(value, high))
    _catches(bad)

def test_constant():
    """Catches a clamp that never returns a negative number"""
    def bad(value, low, high):
        _guard(low, high)
        return max(0, low, min(value, high))
    _catches(bad)
```
