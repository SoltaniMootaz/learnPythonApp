---
id: parameters
title: Parameters and arguments
---

A call can pass arguments by position or by name. The function decides which of the two it allows.

```python run
def connect(host, port=5432, *, timeout=10, ssl=True):
    return f"{host}:{port} timeout={timeout} ssl={ssl}"

print(connect("db"))
print(connect("db", 6000, timeout=3))
print(connect(port=6000, host="db"))
```

A parameter with `=` has a default. In a call, positional arguments come first and keyword arguments after them, in any order.

## Keyword-only and positional-only

Two markers in the list of parameters limit how a caller may pass them:

- After `*`, a parameter can only be passed **by name**. Use it for flags and options. `connect("db", 6000, 3, False)` would be unreadable, and here it is an error.
- Before `/`, a parameter can only be passed **by position**. Use it when the name means nothing to the caller, so that you can rename it later.

```python run
def clamp(value, /, *, low=0, high=100):
    return max(low, min(value, high))

print(clamp(120), clamp(-5, low=-10))

for call in (lambda: clamp(value=5), lambda: clamp(5, 0, 10)):
    try:
        call()
    except TypeError as error:
        print(error)
```

You meet `/` in the documentation of built-in functions, such as `len(obj, /)`.

## *args and **kwargs

`*args` collects extra positional arguments in a tuple. `**kwargs` collects extra keyword arguments in a dict:

```python run
def log(message, *args, level="info", **fields):
    print(level, message, args, fields)

log("started")
log("saved", 1, 2, level="debug", user="ada", ms=12)
```

The names `args` and `kwargs` are a habit. The stars do the work. The full order is: positional-only, `/`, normal, `*args` or `*`, keyword-only, `**kwargs`.

In a call, the stars do the reverse. They spread a sequence or a dict into arguments:

```python run
def area(width, height, *, unit="cm"):
    return f"{width * height} {unit}²"

size = (3, 4)
options = {"unit": "m"}
print(area(*size, **options))
```

Collecting and then spreading lets a function pass on everything it receives: `def wrapper(*args, **kwargs): return inner(*args, **kwargs)`. Decorators depend on it. Elsewhere, prefer real parameters. `**kwargs` hides which options exist, and a typo in a name goes unnoticed.

```note js
A Python call has named arguments, so you don't need an options object: `connect({ timeout: 3 })` becomes `connect(timeout=3)`. `...rest` is `*args`, and spreading is `*items` or `**mapping`. Missing arguments and extra arguments raise a `TypeError`. They never become `undefined` or vanish.
```

```quiz parameters-order
Which call works for `def send(to, /, body, *, urgent=False)`?
--- options
- [ ] `send(to="ada", body="hi")`
- [ ] `send("ada", "hi", True)`
- [x] `send("ada", body="hi", urgent=True)`
--- why
`to` is before `/`, so it can't be named. `urgent` is after `*`, so it must be named. `body` is between them and can be either.
```

## Default values are created once

Python evaluates a default when it runs the `def` statement, not on each call. All calls share that one object. With a mutable default, this is the most famous bug in Python:

```python run
def add(item, basket=[]):
    basket.append(item)
    return basket

print(add("tea"))
print(add("cake"))        # still has the tea
print(add.__defaults__)   # the shared list lives here
```

Use `None` and create the object inside:

```python run
def add(item, basket=None):
    if basket is None:
        basket = []
    basket.append(item)
    return basket

print(add("tea"), add("cake"))
```

The same rule bites with `def save(at=datetime.now())`: the time is fixed when the module loads.

If `None` is a valid value, you need another marker for "not given". In 3.14 that is `MISSING = object()` and a check with `is`. Python 3.15 adds a built-in for it: `MISSING = sentinel("MISSING")`, which also prints well and works in type hints.

```quiz parameters-default
What does this print?
--- code
def count(seen={}):
    seen["n"] = seen.get("n", 0) + 1
    return seen["n"]

count()
count()
print(count())
--- options
- [ ] `1`
- [x] `3`
- [ ] `0`
--- why
The dict is created once, when `def` runs, so all three calls change the same one.
```

## Return values

`return a, b` returns one tuple, which the caller usually unpacks. A function that ends without `return` returns `None`. Don't return different types in different cases if you can avoid it: a function that returns a list should return an empty list, and not `None`, when there is nothing.

```exercise build-tag
title: Build an HTML tag
Write `tag(name, /, *children, sep="", **attributes)`. It returns an HTML element as a string.

- Join the children with `sep`.
- Write each attribute as ` key="value"`, in the order given.
- Remove one trailing underscore from an attribute name, so that a caller can write `class_`.

`tag("a", "Home", href="/", class_="nav")` is `<a href="/" class="nav">Home</a>`. You don't need to escape anything.
--- starter
def tag(name):
    ...


print(tag("p"))
--- hint
Copy the signature from the task. `children` is a tuple and `attributes` is a dict.
--- hint
`"".join(f' {key}="{value}"' for key, value in attributes.items())` makes the attributes.
--- hint
`key.removesuffix("_")` removes the underscore only when it is there.
--- solution
def tag(name, /, *children, sep="", **attributes):
    attrs = "".join(f' {key.removesuffix("_")}="{value}"' for key, value in attributes.items())
    return f"<{name}{attrs}>{sep.join(children)}</{name}>"
--- tests
def test_example():
    """The example from the task"""
    eq(tag("a", "Home", href="/", class_="nav"), '<a href="/" class="nav">Home</a>')

def test_empty():
    """No children and no attributes"""
    eq(tag("p"), "<p></p>")

def test_sep():
    """Joins children with sep"""
    eq(tag("p", "a", "b", sep=", "), "<p>a, b</p>")

def test_name_attribute():
    """Accepts an attribute called name"""
    eq(tag("input", name="q"), '<input name="q"></input>')
```

```exercise fix-history
title: Fix the shared history
Each call to `record` without a history should start a new one. When the caller passes a list, `record` should add to that list, even if it is empty. The code gets both wrong.
--- starter
def record(event, history=[]):
    history = history or []
    history.append(event)
    return history


mine = []
record("login", mine)
print(mine)
--- hint
An empty list is false, so `history or []` replaces the caller's empty list.
--- hint
Use `None` as the default, and test with `is None`.
--- solution
def record(event, history=None):
    if history is None:
        history = []
    history.append(event)
    return history
--- tests
def test_new():
    """Separate calls don't share a history"""
    record("a")
    eq(record("b"), ["b"])

def test_empty_list():
    """Adds to an empty list that the caller passed"""
    mine = []
    record("login", mine)
    eq(mine, ["login"])

def test_existing():
    """Adds to a list with items"""
    mine = ["a"]
    ok(record("b", mine) is mine, "record should return the caller's list")
    eq(mine, ["a", "b"])
```
