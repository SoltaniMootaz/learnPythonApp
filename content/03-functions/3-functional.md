---
id: functional
title: Functions as values
---

A function is an object. You can store it, pass it and return it. A dict of functions often replaces a long `if` chain:

```python run
def add(a, b): return a + b
def sub(a, b): return a - b

operations = {"+": add, "-": sub, "max": max}
print(operations["-"](7, 2), operations["max"](7, 2))
print(add.__name__, callable(add))
```

`add` is the function and `add()` calls it. If you print something and see `<function add at 0x...>`, you forgot the brackets.

## lambda

`lambda` makes a function from one expression. It can't contain statements. Its place is a short `key` or callback:

```python run
files = ["b.txt", "A.md", "c.MD"]
print(sorted(files, key=lambda name: name.rsplit(".")[-1].lower()))
print(sorted(files, key=str.lower))
print(max([3, -9, 5], key=abs))
```

Look for a function that already exists before you write a lambda: `str.lower`, `len`, `abs`. The `operator` module has more: `itemgetter("age")` replaces `lambda d: d["age"]`, and `attrgetter("age")` replaces `lambda o: o.age`. Don't write `double = lambda n: n * 2`. Use `def`, which gives the function a name in tracebacks.

## partial

`functools.partial` fixes some arguments of a function and returns a new callable:

```python run
from functools import partial

def send(channel, text, *, urgent=False):
    return f"[{channel}] {text}{'!' if urgent else ''}"

alert = partial(send, "ops", urgent=True)
print(alert("disk full"))

actions = [partial(send, name) for name in ("a", "b")]
print([action("hi") for action in actions])   # no late binding problem
```

## reduce, and what to use instead

`reduce` combines all items into one value, from left to right:

```python run
from functools import reduce
from math import prod
from operator import or_

print(reduce(lambda total, n: total * n, [2, 3, 4], 1), prod([2, 3, 4]))
print(reduce(or_, [{1}, {2}, {1, 3}], set()))
```

Give a start value, or an empty list raises a `TypeError`. Most uses have a clearer name already: `sum`, `math.prod`, `min`, `max`, `any`, `all`, `"".join`. When nothing fits, a loop is usually easier to read.

`map(f, items)` and `filter(f, items)` return lazy iterators, not lists. Use them when the function already exists, as in `map(int, parts)`. Otherwise a comprehension reads better.

```note js
`arr.map(parseInt)` surprises people in JavaScript because `map` passes the index too. Python's `map(int, parts)` passes only the item. `fn.bind(null, x)` is `partial(fn, x)`. Python lambdas are weaker than arrow functions: one expression, no block. Give anything longer a name with `def`.
```

## Docstrings and annotations

A string as the first statement of a function is its **docstring**. `help()`, editors and documentation tools read it. AI tool libraries send it to the model as the tool's description, so you will need good ones in Part 3.

```python run
def distance(a: float, b: float = 0.0) -> float:
    """Return the absolute difference between two numbers.

    Raises TypeError when an argument isn't a number.
    """
    return abs(a - b)

print(distance.__doc__.splitlines()[0])
print(distance.__annotations__)

def double(n: int) -> int:
    return n * 2

print(double("ab"))      # wrong type, and no error
```

Start with one line that says what the function does. Add detail after a blank line. Annotations describe types for people and for type checkers. **Python doesn't check them when the code runs.** Subject 7 covers them.

```quiz functional-map
What does this print?
--- code
squares = map(lambda n: n * n, [1, 2, 3])
print(sum(squares), sum(squares))
--- options
- [ ] `14 14`
- [x] `14 0`
- [ ] `0 14`
--- why
`map` returns an iterator, which you can go through only once. The second `sum` finds nothing left. Make a list if you need the values twice.
```

```exercise compose
title: Compose functions
Write `compose(*functions)`. It returns a function that passes its argument through each function, from left to right. With no functions, it returns the argument unchanged.

`compose(str.strip, str.lower, len)("  Tea ")` is `3`.
--- starter
def compose(*functions):
    ...


print(compose)
--- hint
Define an inner function that takes `value`, loops over `functions` and returns the final value.
--- hint
Inside the loop: `value = function(value)`.
--- solution
def compose(*functions):
    def composed(value):
        for function in functions:
            value = function(value)
        return value

    return composed
--- tests
def test_example():
    """The example from the task"""
    eq(compose(str.strip, str.lower, len)("  Tea "), 3)

def test_order():
    """Runs from left to right"""
    eq(compose(lambda n: n + 1, lambda n: n * 10)(1), 20)

def test_empty():
    """No functions returns the argument"""
    eq(compose()("x"), "x")

def test_reuse():
    """The result can be called many times"""
    f = compose(abs)
    eq([f(-1), f(-2)], [1, 2])
```
