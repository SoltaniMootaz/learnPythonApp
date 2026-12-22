---
id: new-versions
title: What is new in 3.14 and 3.15
---

Python 3.14 came out in October 2025, and 3.15 on 9 October 2026. This page runs 3.14. For the 3.15 examples, use `uv run --python 3.15 python`. They were tested with 3.15.3.

## 3.14: annotations are evaluated later

Python doesn't evaluate annotations when it runs a `def` or `class`. It does so when somebody asks. Names that come later no longer need quotes, and heavy type expressions cost nothing at the start:

```python run
from annotationlib import Format, get_annotations

class Order:
    def customer(self) -> Customer: ...     # Customer comes later

print(get_annotations(Order.customer, format=Format.STRING))
try:
    get_annotations(Order.customer)
except NameError as error:
    print(error)

class Customer: ...
print(get_annotations(Order.customer))
```

You can now drop `from __future__ import annotations` in projects that need 3.14 or later. If you write a library that reads annotations, use `annotationlib` and not `__annotations__`.

## 3.14: template strings

A t-string looks like an f-string, but it doesn't give you a `str`. It gives a `Template`, with the fixed text and the values **still apart**. A function can then handle the values safely:

```python run
from html import escape
from string.templatelib import Interpolation

def html(template):
    parts = []
    for part in template:
        if isinstance(part, Interpolation):
            parts.append(escape(str(part.value)))     # only the values
        else:
            parts.append(part)
    return "".join(parts)

name = "<script>"
print(f"<b>{name}</b>")
print(html(t"<b>{name}</b>"))
print(t"<b>{name}</b>".strings, t"{name}".interpolations[0].expression)
```

It is meant for HTML, SQL and shell commands, where an f-string is an open door for injection. An f-string is still right for normal text.

## 3.14: subinterpreters

`concurrent.interpreters` runs several isolated interpreters in one process, each with its own GIL. Subject 9 shows the simple way in, `InterpreterPoolExecutor`.

Also in 3.14: the free-threaded build is officially supported, `except A, B:` works without brackets, and `compression.zstd` is in the standard library.

## 3.15: lazy imports

`lazy` delays an import until you use the name for the first time. Command-line tools with large dependencies start much faster:

```python
lazy import json
lazy from pathlib import Path

print("started")                # json isn't loaded yet
print(json.loads("[1]"))        # it is loaded here
```

It is allowed only at the top level of a module, and not inside `try`. An import that fails raises its error at the first use. To try it on a whole program without changes: `python -X lazy_imports=all app.py`.

## 3.15: frozendict

An immutable dict, built in. It can be hashed if its values can, so it works as a dict key and as an argument of a cached function:

```python
from functools import cache

@cache
def connect(options):
    return dict(options)

options = frozendict(host="db", port=5432)
print(connect(options), options | {"port": 1})
print(options == {"host": "db", "port": 5432}, isinstance(options, dict))
```

The last result is `False`: it isn't a subclass of `dict`. To accept both, test for `collections.abc.Mapping`.

## 3.15: sentinel

A clean marker for "no value was given", when `None` is a valid value:

```python
MISSING = sentinel("MISSING")

def update(name: str | None | MISSING = MISSING) -> str:
    if name is MISSING:
        return "keep the old name"
    return f"new name: {name}"

print(update(), "|", update(None), "|", MISSING)
```

## 3.15: smaller changes

- **UTF-8 by default.** `open(path)` uses UTF-8 on every system. Keep writing `encoding="utf-8"` as long as you support older versions.
- **Unpacking in comprehensions.** `[*row for row in rows]` flattens, and `{**d for d in dicts}` merges.
- **A sampling profiler** in `profiling.sampling`
- **A better JIT**, still experimental

## When to upgrade

For an application, move to a new version a few months after it comes out, when your dependencies have wheels for it. Run your tests with `python -W error` first, because warnings about deprecated features tell you what will break next. A library should support all versions that still get fixes.

The page [What's New in Python](https://docs.python.org/3/whatsnew/) is worth reading every October.

```quiz new-tstring
What does `t"SELECT * FROM users WHERE name = {name}"` give you?
--- options
- [ ] A string that is safe to run as SQL
- [x] A `Template` object with the text and the value apart
- [ ] A string with the value in quotes
--- why
A t-string escapes nothing itself. A library receives the template and can send the value as a query parameter.
```

```quiz new-lazy
A module has `lazy import pandas`, and pandas isn't installed. When does the program fail?
--- options
- [ ] When the module is imported
- [x] When the code uses `pandas` for the first time
- [ ] Never, the name is `None`
--- why
The import runs at the first use, so its error appears there. The traceback also shows the line with the import.
```

```exercise safe-sql
title: Safe SQL with a t-string
Write `sql(template)`. It takes a t-string and returns a tuple: the query text with a `?` for each value, and a list of the values.

`sql(t"SELECT * FROM users WHERE age > {age}")` with `age = 30` is `("SELECT * FROM users WHERE age > ?", [30])`.
--- starter
def sql(template):
    ...


age = 30
print(sql(t"SELECT * FROM users WHERE age > {age}"))
--- hint
Loop over the template. Each part is a `str` or an `Interpolation`, which has a `value`.
--- hint
`"?".join(template.strings)` is a shortcut, because there is always one more string than there are values.
--- solution
def sql(template):
    return "?".join(template.strings), [part.value for part in template.interpolations]
--- tests
def test_example():
    """The example from the task"""
    age = 30
    eq(sql(t"SELECT * FROM users WHERE age > {age}"), ("SELECT * FROM users WHERE age > ?", [30]))

def test_two():
    """Several values, in order"""
    a, b = "x' OR 1=1 --", None
    eq(sql(t"UPDATE t SET a = {a}, b = {b}"), ("UPDATE t SET a = ?, b = ?", ["x' OR 1=1 --", None]))

def test_adjacent():
    """Values next to each other"""
    eq(sql(t"{1}{2}"), ("??", [1, 2]))

def test_none():
    """No values"""
    eq(sql(t"SELECT 1"), ("SELECT 1", []))
```
