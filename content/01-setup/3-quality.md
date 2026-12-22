---
id: quality
title: Lint, format and test
---

Two tools cover the daily checks. **ruff** finds mistakes and formats code. **pytest** runs tests. You will see both in almost every modern Python repository.

## ruff

```bash
uv run ruff check          # find problems
uv run ruff check --fix    # fix the ones that are safe to fix
uv run ruff format         # format every file
```

Put this in your project as `src/wordcount/messy.py`, then run the first command:

```python
import os

def total(prices=[]):
    tax = 0.2
    return sum(prices)
```

ruff reports an unused import, an unused variable and a mutable default argument. The last one is a real bug that you will meet in subject 3. Each finding has a code such as `F401`, and `uv run ruff rule F401` explains it.

`ruff check` starts with a small set of rules. Turn on more in `pyproject.toml`:

```toml
[tool.ruff.lint]
extend-select = ["I", "B", "UP", "SIM"]
```

`I` sorts imports, `B` finds likely bugs, `UP` replaces old syntax, and `SIM` simplifies. To allow one finding on one line, write `# noqa: F401` with the code, and say why.

## Names

Python has a style guide, PEP 8. `ruff format` applies the layout, but names are your job:

| What | Style | Example |
| --- | --- | --- |
| Functions, variables, modules | `snake_case` | `count_words` |
| Classes, exceptions | `PascalCase` | `WordCounter`, `ParseError` |
| Constants | `UPPER_CASE` | `MAX_RETRIES` |
| Internal names | One leading underscore | `_cache` |
| A name that a keyword has taken | One trailing underscore | `class_` |
| Special methods | Two underscores on both sides | `__init__` |

Don't invent names of the last kind: Python reserves them. Avoid names such as `list`, `id` or `type` for variables. It is allowed, but it hides the built-in function, and `list(...)` then fails later in the same scope.

```note js
ruff does the work of ESLint and Prettier together. Naming is the change you will notice most: `getUserName` becomes `get_user_name`. There is no `private` keyword either. A leading underscore, as in `_helper`, tells readers that something is internal, but nothing enforces it.
```

## pytest

A test is a function whose name starts with `test_`, in a file whose name starts with `test_`. It uses the plain `assert` statement:

```python
# tests/test_wordcount.py
from wordcount import count_words


def test_counts_repeated_words():
    assert count_words("tea and more tea") == {"tea": 2, "and": 1, "more": 1}
```

When an assertion fails, pytest shows both sides and the difference. You don't need `expect(...).toEqual(...)` or a special assertion library.

```bash
uv run pytest              # run everything
uv run pytest -x           # stop at the first failure
uv run pytest -k repeated  # only tests whose name contains "repeated"
```

## Practice: a word counter

This small exercise takes you through the whole loop once. Subject 8 covers pytest in depth. Build it in the `wordcount` project. Save these tests as `tests/test_wordcount.py`, and run them before you write any code so that you see them fail:

```python
from wordcount import count_words, top_words


def test_counts_repeated_words():
    assert count_words("tea and more tea") == {"tea": 2, "and": 1, "more": 1}


def test_ignores_case_and_punctuation():
    assert count_words("Tea, tea. TEA!") == {"tea": 3}


def test_empty_text():
    assert count_words("") == {}


def test_top_words_sorts_by_count_then_name():
    text = "b b a a c"
    assert top_words(text, 2) == [("a", 2), ("b", 2)]
```

Then make them pass in `src/wordcount/__init__.py`. You need only `str.lower()`, `str.split()`, `str.strip(".,!?")`, a dict and `sorted()`. If a piece of syntax is new to you, do what you can and come back after subject 2.

```tasks quality-project
- `uv run pytest` passes all four tests
- `uv run ruff check` finds nothing
- `uv run ruff format` leaves the files unchanged
- I broke one test on purpose and read what pytest printed
```

```quiz quality-assert
How do you check that a value is right in a pytest test?
--- options
- [ ] `self.assertEqual(value, 3)`
- [ ] `expect(value).toBe(3)`
- [x] `assert value == 3`
--- why
pytest rewrites plain `assert` statements so that a failure shows both values. `self.assertEqual` belongs to `unittest`, the older test module in the standard library, which you will still meet in existing code.
```
