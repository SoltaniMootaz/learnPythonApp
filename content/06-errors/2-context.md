---
id: context-managers
title: Context managers
---

`with` guarantees cleanup. The file is closed when the block ends, whether by success, `return` or an exception:

```python run
from pathlib import Path

with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("tea\ncake\n")
print(file.closed)

with open("notes.txt", encoding="utf-8") as source, open("copy.txt", "w", encoding="utf-8") as target:
    target.write(source.read().upper())
print(Path("copy.txt").read_text(encoding="utf-8").split())
```

Files, locks, database transactions, HTTP clients and temporary directories all work this way.

## The protocol

`with` calls `__enter__` at the start, and `as` receives its result. At the end it calls `__exit__` with the exception, or with three `None` values:

```python run
class Transaction:
    def __init__(self, data):
        self.data = data

    def __enter__(self):
        self.backup = dict(self.data)
        return self.data

    def __exit__(self, exc_type, exc, traceback):
        if exc_type is not None:
            self.data.clear()
            self.data.update(self.backup)
            print("rolled back:", exc)
        return False        # let the exception go on

stock = {"tea": 5}
try:
    with Transaction(stock) as data:
        data["tea"] = 0
        raise ValueError("payment failed")
except ValueError:
    print(stock)
```

If `__exit__` returns a true value, the exception is swallowed. Do that only on purpose.

## contextlib

`@contextmanager` turns a generator into a context manager. The code before `yield` is the start, and the code after it is the end. **Put the `yield` in a `try`**, or the cleanup won't run when the block fails:

```python run
from contextlib import contextmanager
from time import perf_counter

@contextmanager
def timer(name):
    start = perf_counter()
    try:
        yield
    finally:
        print(f"{name}: {perf_counter() - start:.4f}s")

with timer("sum"):
    sum(range(100_000))

@timer("as a decorator")
def work():
    return 1

work()
```

Also in `contextlib`: `suppress(Error)`, `closing(thing)` for an object that has only `close()`, `redirect_stdout(file)`, and `nullcontext(value)` when a context manager is optional.

The same `yield` pattern comes back in pytest fixtures and in FastAPI dependencies.

```note js
`with` is close to `using` in newer JavaScript, where `[Symbol.dispose]` takes the place of `__exit__`. Python's version also receives the exception and can stop it. In older JavaScript, this is `try { ... } finally { ... }`.
```

```quiz context-swallow
`__exit__` returns `True` and the block raises `ValueError`. What happens after the `with`?
--- options
- [ ] The `ValueError` goes up
- [x] The program continues after the block
- [ ] Python raises a `RuntimeError`
--- why
A true result says that the exception is handled. The rest of the block is skipped, and the code after `with` runs.
```

```exercise override
title: Override settings for a while
Write a context manager `override(settings, **changes)`. Inside the block, the dict has the changes. Afterwards it is exactly as before, even after an exception. Keys that weren't there before must be gone again. `as` gives the same dict.
--- starter
from contextlib import contextmanager


@contextmanager
def override(settings, **changes):
    settings.update(changes)
    yield settings


settings = {"debug": False}
with override(settings, debug=True):
    print(settings)
print(settings)
--- hint
Save a copy before you change anything: `before = dict(settings)`.
--- hint
Restore in `finally` with `settings.clear()` and `settings.update(before)`.
--- solution
from contextlib import contextmanager


@contextmanager
def override(settings, **changes):
    before = dict(settings)
    settings.update(changes)
    try:
        yield settings
    finally:
        settings.clear()
        settings.update(before)
--- tests
def test_inside():
    """The changes are visible inside the block"""
    settings = {"debug": False}
    with override(settings, debug=True) as inside:
        eq(settings, {"debug": True})
        ok(inside is settings, "as should give the same dict")

def test_restored():
    """Everything is restored, and new keys are removed"""
    settings = {"debug": False}
    with override(settings, debug=True, extra=1):
        pass
    eq(settings, {"debug": False})

def test_exception():
    """Restores after an exception, and lets it through"""
    settings = {"a": 1}
    def fail():
        with override(settings, a=2):
            raise ValueError
    raises(ValueError, fail)
    eq(settings, {"a": 1})
```
