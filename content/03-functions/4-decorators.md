---
id: decorators
title: Decorators and caching
---

A decorator is a function that takes a function and returns something to use in its place. The `@` line is only a shorter way to write an assignment:

```python run
def shout(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

@shout
def greet(name):
    return f"hello {name}"

# the same as: greet = shout(greet)
print(greet("ada"))
```

`wrapper` is a closure over `func`. It takes any arguments and passes them on, so the decorator fits every function. You will use decorators all the time: `@app.get("/")` in FastAPI, `@pytest.fixture`, `@dataclass`.

## functools.wraps

The name `greet` now refers to `wrapper`, so its name, docstring and signature are gone. `functools.wraps` copies them from the original:

```python run
from functools import wraps
from time import perf_counter

def timed(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            print(f"{func.__name__} took {perf_counter() - start:.3f}s")
    return wrapper

@timed
def load(n):
    """Load n rows."""
    return sum(range(n))

print(load(100_000), load.__name__, load.__doc__)
```

Always use it. Tools such as FastAPI and pytest read the signature, and without `wraps` they see only `*args, **kwargs`. Two mistakes are common: forgetting to `return` the result of `func`, and forgetting to return `wrapper`.

## Decorators with arguments

`@retry(times=3)` first **calls** `retry(times=3)`. The result of that call is the decorator. So you need three levels: settings, function, call.

```python run
from functools import wraps

def retry(times, on=Exception):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except on as error:
                    print(f"attempt {attempt}: {error}")
                    if attempt == times:
                        raise
        return wrapper
    return decorator

tries = 0

@retry(times=3, on=ConnectionError)
def fetch():
    global tries
    tries += 1
    if tries < 3:
        raise ConnectionError("no answer")
    return "data"

print(fetch())
```

`raise` alone raises the current exception again, with its traceback.

## Order

Stacked decorators apply from the bottom up. The one nearest to the function wraps it first, and the top one runs first when you call:

```python run
def mark(symbol):
    def decorator(func):
        return lambda: f"{symbol}{func()}{symbol}"
    return decorator

@mark("*")
@mark("_")
def word():
    return "tea"

print(word())
```

The decorator's outer code runs once, when Python reads the `def`. The wrapper runs on every call. A decorator can also return the same function after it records it somewhere, which is how frameworks collect routes:

```python run
routes = {}

def route(path):
    def decorator(func):
        routes[path] = func
        return func
    return decorator

@route("/")
def home():
    return "welcome"

print(routes["/"](), home())
```

```note js
TypeScript's decorators work only on classes and their members. Python's work on any function or class, and they are common. `shout(greet)` is a higher-order function in both languages. The `@` line only assigns the result to the same name.
```

## Caching

`functools.cache` remembers the result for each set of arguments. One line turns a slow recursion into a fast one:

```python run
from functools import cache, lru_cache

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(90))
print(fib.cache_info())

@lru_cache(maxsize=2)
def square(n):
    print("computing", n)
    return n * n

square(1); square(2); square(1); square(3); square(2)
```

`cache` keeps everything for ever. `lru_cache(maxsize=...)` drops the entry that was used least recently. Know the limits:

- Every argument must be hashable, so a list raises a `TypeError`. Pass a tuple.
- Every caller gets the **same** object. If one of them changes a cached list, the cache is wrong for all.
- On a method, the cache also keeps `self` alive. Use `functools.cached_property` for a value that belongs to one object.
- Cache only functions that depend on nothing but their arguments. `f.cache_clear()` empties the cache.

```quiz decorators-order
Which line does the same as `@a` above `@b` above `def f`?
--- options
- [x] `f = a(b(f))`
- [ ] `f = b(a(f))`
- [ ] `f = a(f); f = b(f)`
--- why
The decorator nearest to the function applies first. The last option applies `a` first, which is the reverse order.
```

```exercise count-calls
title: Count the calls
Write a decorator `count_calls`. The decorated function works as before, and its attribute `calls` holds how many times it was called. The function keeps its name and docstring. A call that raises an exception counts too.
--- starter
def count_calls(func):
    return func


@count_calls
def ping():
    """Say pong."""
    return "pong"


ping()
print(ping.__name__)
--- hint
A function is an object, so you can set `wrapper.calls = 0` before you return `wrapper`.
--- hint
Add 1 to `wrapper.calls` before you call `func`, so that a call that fails is counted.
--- solution
from functools import wraps


def count_calls(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper
--- tests
def test_counts():
    """Counts calls and returns the result"""
    @count_calls
    def add(a, *, b):
        return a + b
    eq([add(1, b=2), add(3, b=4)], [3, 7])
    eq(add.calls, 2)

def test_separate():
    """Each function has its own count"""
    a = count_calls(lambda: 1)
    b = count_calls(lambda: 2)
    a()
    eq((a.calls, b.calls), (1, 0))

def test_metadata():
    """Keeps the name and docstring"""
    @count_calls
    def ping():
        """Say pong."""
    eq((ping.__name__, ping.__doc__), ("ping", "Say pong."))

def test_error():
    """Counts a call that raises"""
    f = count_calls(lambda: 1 / 0)
    raises(ZeroDivisionError, f)
    eq(f.calls, 1)
```

```exercise default-on-error
title: A decorator with an argument
Write `fallback(value, on)`. A function decorated with `@fallback(0, on=ValueError)` returns `0` when it raises `ValueError`. Other exceptions pass through.
--- starter
def fallback(value, on):
    ...


print(fallback(0, on=ValueError))
--- hint
Three levels: `fallback` returns `decorator`, which takes `func` and returns `wrapper`.
--- hint
`except on:` works, because `on` is a normal variable that holds an exception class.
--- solution
from functools import wraps


def fallback(value, on):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            try:
                return func(*args, **kwargs)
            except on:
                return value

        return wrapper

    return decorator
--- tests
def test_fallback():
    """Returns the value when the error happens"""
    eq(fallback(0, on=ValueError)(int)("x"), 0)

def test_normal():
    """Returns the normal result otherwise"""
    eq(fallback(0, on=ValueError)(int)("7"), 7)

def test_other():
    """Other exceptions pass through"""
    raises(TypeError, lambda: fallback(0, on=ValueError)(int)(None))

def test_name():
    """Keeps the function's name"""
    @fallback(None, on=KeyError)
    def find():
        pass
    eq(find.__name__, "find")
```
