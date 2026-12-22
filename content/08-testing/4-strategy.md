---
id: test-strategy
title: Async tests, coverage and properties
---

## Test async code

pytest doesn't await a coroutine by itself. Add a plugin:

```bash
uv add --dev pytest-asyncio
```

```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
asyncio_default_fixture_loop_scope = "function"
```

```python
# tests/test_async.py
import asyncio

import pytest


@pytest.fixture
async def queue():
    queue = asyncio.Queue()
    await queue.put("first")
    yield queue


async def test_get(queue):
    assert await queue.get() == "first"


async def test_timeout(queue):
    await queue.get()
    with pytest.raises(TimeoutError):
        async with asyncio.timeout(0.01):
            await queue.get()
```

In `auto` mode, every `async def test_*` runs in an event loop. Without it, mark each one with `@pytest.mark.asyncio`. This was tested with pytest-asyncio 1.5. FastAPI's documentation uses `anyio`, whose plugin works in a similar way.

Never use a real `sleep` to wait for something. Wait for the event itself, with a timeout. Tests that depend on timing fail at random.

## Coverage

```bash
uv add --dev pytest-cov
uv run pytest --cov=shop --cov-branch --cov-report=term-missing
```

This shows which lines and branches no test ran. Read it as a list of **what you forgot**. It doesn't say that the tests are good: a test with no `assert` also covers lines. 100% isn't a useful goal, but an uncovered error path in important code is worth a look.

## Property-based tests

You write examples by hand, so they contain only the cases that you thought of. **Hypothesis** generates hundreds of inputs and checks a rule that must always hold:

```bash
uv add --dev hypothesis
```

```python
# tests/test_properties.py
from hypothesis import given
from hypothesis import strategies as st


def encode(text: str) -> list[tuple[str, int]]:
    runs: list[tuple[str, int]] = []
    for char in text:
        if runs and runs[-1][0] == char:
            runs[-1] = (char, runs[-1][1] + 1)
        else:
            runs.append((char, 1))
    return runs


def decode(runs: list[tuple[str, int]]) -> str:
    return "".join(char * count for char, count in runs)


@given(st.text())
def test_round_trip(text):
    assert decode(encode(text)) == text


@given(st.lists(st.integers()))
def test_sort_keeps_items(items):
    result = sorted(items)
    assert len(result) == len(items)
    assert all(a <= b for a, b in zip(result, result[1:]))
```

When a rule fails, Hypothesis shrinks the input to the smallest one that still fails, and remembers it for the next run. Good rules to look for:

- **Round trip:** `decode(encode(x)) == x`
- **Same as a simple version:** the fast function gives the same result as a slow, obvious one
- **Something never changes:** the length, the sum, the set of items
- **Twice is the same as once:** `clean(clean(x)) == clean(x)`

## What to test, and what not

Test:

- Behaviour that users or other code depend on, through the public functions
- Limits: empty, one, many, the largest value, duplicates, Unicode
- Every bug that you fix. Write the failing test first.

Don't test:

- Python or a library. You don't need to prove that `dict` works.
- Private functions, one by one. They change when you clean up, and the tests then get in your way.
- Simple data classes with no logic
- The exact text of logs or error messages, unless something depends on it

Many fast tests of plain functions, fewer tests with a real database, and a handful through the whole system is a good mix. A test that you can't trust is worse than none: fix it or delete it.

```quiz strategy-coverage
A module has 100% line coverage. What do you know for certain?
--- options
- [ ] It has no bugs
- [x] Every line ran at least once during the tests
- [ ] Every behaviour is checked by an assertion
--- why
Coverage counts what ran, not what was checked. It also says nothing about cases that the code itself forgot.
```

```exercise find-property
title: Write a property
`unique(items)` removes duplicates and keeps the first of each, in the original order. Write `holds(unique, items)`. It returns `True` when the result of `unique(items)` is right for **any** list, without computing the answer the same way.

The tests run it with a correct version and with broken ones, on many random lists.
--- starter
def holds(unique, items):
    return len(unique(items)) <= len(items)


def unique(items):
    return list(dict.fromkeys(items))


print(holds(unique, [3, 1, 3]))
--- hint
What must be true? No duplicates in the result. The same **set** of values as before.
--- hint
Order: the position in `items` of each result must increase. `items.index(x)` gives the first position.
--- solution
def holds(unique, items):
    result = unique(items)
    positions = [items.index(x) for x in result if x in items]
    return (
        len(result) == len(set(result))
        and set(result) == set(items)
        and positions == sorted(positions)
    )
--- tests
import random as _random

def _lists():
    rng = _random.Random(1)
    return [[]] + [[rng.randint(0, 4) for _ in range(rng.randint(0, 8))] for _ in range(300)]

def _catches(broken):
    ok(not all(holds(broken, items) for items in _lists()), "your property holds for this broken version")

def test_correct():
    """Holds for a correct version"""
    for items in _lists():
        ok(holds(lambda xs: list(dict.fromkeys(xs)), items), f"it should hold for {items}")

def test_nothing():
    """Catches a version that removes nothing"""
    _catches(lambda xs: list(xs))

def test_empty():
    """Catches a version that returns an empty list"""
    _catches(lambda xs: [])

def test_sorted():
    """Catches a version that sorts"""
    _catches(lambda xs: sorted(set(xs)))

def test_last():
    """Catches a version that keeps the last of each"""
    _catches(lambda xs: list(dict.fromkeys(reversed(xs)))[::-1])
```

```tasks strategy-try
- I ran the async tests with pytest-asyncio
- I read a coverage report and added one missing test
- I broke `encode` and saw how Hypothesis shrinks the failing input
```
