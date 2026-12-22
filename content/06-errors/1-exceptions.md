---
id: exceptions
title: Exceptions
---

```python run
def read_port(text):
    try:
        port = int(text)
    except ValueError as error:
        print("bad input:", error)
        return None
    else:                       # only when no exception happened
        print("parsed")
        return port
    finally:                    # always, even after a return
        print("done")

print(read_port("80"))
print(read_port("http"))
```

- Keep `try` small, with only the line that can fail. Put the rest in `else`, so that you don't catch errors from code you didn't mean.
- `finally` is for cleanup. Never `return` from it: that throws the exception away. Python 3.14 gives a `SyntaxWarning` for it.
- The name after `as` is deleted at the end of the `except` block.

## What to catch

Catch the most specific exception that you can **handle**. Let the others go up to a place that can.

```text
BaseException
 ├── KeyboardInterrupt, SystemExit, asyncio.CancelledError   don't catch these
 └── Exception
      ├── ValueError, TypeError
      ├── LookupError      KeyError, IndexError
      ├── ArithmeticError  ZeroDivisionError
      ├── OSError          FileNotFoundError, PermissionError, ConnectionError, TimeoutError
      └── RuntimeError     NotImplementedError, RecursionError
```

An `except` clause also catches subclasses, and the first one that matches wins. To catch several, use `except (KeyError, IndexError):`. Python 3.14 lets you leave out the brackets when there is no `as`.

A bare `except:` catches even Ctrl+C. `except Exception: pass` hides every bug in the block. If you catch `Exception` at the top of a worker or a request, log it with `logger.exception(...)`.

## Ask forgiveness, not permission

Python code often tries first and handles the failure, instead of checking first:

```python run
from contextlib import suppress
from pathlib import Path

settings = {"port": "80"}
try:
    timeout = int(settings["timeout"])
except KeyError:
    timeout = 30
print(timeout)

with suppress(FileNotFoundError):     # the same as except ...: pass
    Path("cache.tmp").unlink()
print("still running")
```

With files, this is also safer: a file can disappear between `if path.exists()` and `open(path)`.

## Your own exceptions

Give a library or an application one base class. Callers can then catch everything from it, or only one case:

```python run
class ShopError(Exception):
    """Base class for errors in this package."""

class OutOfStock(ShopError):
    def __init__(self, item, wanted, available):
        super().__init__(f"{item}: wanted {wanted}, only {available} left")
        self.item = item
        self.available = available

try:
    raise OutOfStock("tea", 5, 2)
except ShopError as error:
    print(type(error).__name__, "|", error, "|", error.available)
```

Put data in attributes, so that nobody has to parse the message. Use a built-in when one fits: `ValueError` for a bad value, `TypeError` for a wrong type.

## raise ... from

When you turn a low-level error into one of yours, keep the cause:

```python run error
class ConfigError(Exception):
    pass

def load(text):
    try:
        return int(text)
    except ValueError as error:
        raise ConfigError(f"port must be a number, got {text!r}") from error

load("http")
```

The traceback shows both. Without `from`, it says "During handling of the above exception, another exception occurred", which reads like a bug in your handler. `from None` hides the first error. Inside `except`, a plain `raise` sends the same exception on.

`error.add_note("while reading line 12")` adds a line to an exception without changing its type.

## Exception groups

Concurrent code can fail in several ways at once. An `ExceptionGroup` holds several exceptions, and `except*` handles the matching part:

```python run
def run_all():
    errors = [ValueError("bad row 3"), TimeoutError("db"), ValueError("bad row 9")]
    raise ExceptionGroup("import failed", errors)

try:
    run_all()
except* ValueError as group:
    print("values:", [str(e) for e in group.exceptions])
except* TimeoutError as group:
    print("retry later:", len(group.exceptions))
```

Several `except*` blocks can run for one group. What no block handles goes up. You will meet groups with `asyncio.TaskGroup` in subject 9.

```note js
`catch` in JavaScript catches everything, and you check the type yourself. In Python you name the types in `except`. `else` has no equivalent. `new Error("x", { cause: e })` is `raise ... from e`. `AggregateError` is an `ExceptionGroup`. You can only raise exceptions, not strings or other objects.
```

```quiz exceptions-finally
What does this print?
--- code
def f():
    try:
        return "try"
    finally:
        print("finally", end=" ")

print(f())
--- options
- [ ] `try`
- [x] `finally try`
- [ ] `try finally`
--- why
`finally` runs before the function hands over its return value.
```

```quiz exceptions-order
A `try` has `except LookupError:` first and `except KeyError:` second. A `KeyError` is raised. Which one runs?
--- options
- [x] `except LookupError`
- [ ] `except KeyError`
- [ ] Both, in that order
--- why
`KeyError` is a subclass of `LookupError`, and the first matching clause wins. Put the specific one first.
```

```exercise parse-config
title: Clear errors for a config file
Write `parse_config(text)`. Each line is `name=number`. Skip blank lines, and return a dict of integers.

For a bad line, raise `ConfigError`. It has an attribute `line`, the line number starting at 1. When the number is bad, the original `ValueError` must be its cause.
--- starter
class ConfigError(Exception):
    pass


def parse_config(text):
    config = {}
    for line in text.splitlines():
        name, value = line.split("=")
        config[name] = int(value)
    return config


print(parse_config("port=80\n\ntimeout=30"))
--- hint
`enumerate(text.splitlines(), start=1)` gives the line numbers. Blank lines count too.
--- hint
`name, separator, value = line.partition("=")` never fails. If `separator` is empty, the line is bad.
--- hint
Give `ConfigError` an `__init__(self, message, line)`, and raise it with `from error`.
--- solution
class ConfigError(Exception):
    def __init__(self, message, line):
        super().__init__(f"line {line}: {message}")
        self.line = line


def parse_config(text):
    config = {}
    for number, line in enumerate(text.splitlines(), start=1):
        if not line.strip():
            continue
        name, separator, value = line.partition("=")
        if not separator:
            raise ConfigError("expected name=number", number)
        try:
            config[name] = int(value)
        except ValueError as error:
            raise ConfigError(f"{value!r} is not a number", number) from error
    return config
--- tests
def _error(text):
    try:
        parse_config(text)
    except ConfigError as error:
        return error
    raise AssertionError(f"Expected ConfigError for {text!r}")

def test_good():
    """Reads numbers and skips blank lines"""
    eq(parse_config("port=80\n\ntimeout=30"), {"port": 80, "timeout": 30})

def test_line():
    """The error has the line number"""
    eq(_error("a=1\n\nb=x").line, 3)

def test_cause():
    """The cause is the ValueError"""
    ok(isinstance(_error("a=x").__cause__, ValueError), "use raise ... from error")

def test_no_equals():
    """A line with no = is an error"""
    eq(_error("a=1\nhello").line, 2)
```
