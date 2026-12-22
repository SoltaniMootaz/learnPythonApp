---
id: flow
title: Loops, unpacking, comprehensions and match
---

A `for` loop goes over the items of anything iterable. You rarely need an index.

```python run
names = ["Ada", "Linus", "Grace"]
ages = [36, 21, 45]

for position, name in enumerate(names, start=1):
    print(position, name)

for name, age in zip(names, ages, strict=True):
    print(name, age)
```

`zip` stops at the shorter list without telling you. `strict=True` raises an error when the lengths differ, which is usually what you want.

```note js
`for x in items` is `for (const x of items)`, not `for...in`. There is no `for (let i = 0; ...)`: use `range(n)`. There is no `i++` either: write `i += 1`. A loop or an `if` doesn't create a scope, so a variable from inside it still exists afterwards.
```

## Unpacking

```python run
first, *rest = [1, 2, 3, 4]
head, *_, tail = "python"
a, b = 1, 2
a, b = b, a
print(first, rest, head, tail, a, b)

merged = [*rest, 99]
settings = {**{"debug": False, "port": 80}, "debug": True}
print(merged, settings)
```

The number of names must match unless one has a star. `_` is an ordinary name that people use for "I don't need this".

```quiz flow-swap
What does this print?
--- code
a, b = 1, 2
a, b = b, a + b
print(a, b)
--- options
- [ ] `2 4`
- [x] `2 3`
- [ ] `2 2`
--- why
Python evaluates the whole right side first, giving `(2, 3)`, and only then assigns. This is how you write Fibonacci without a temporary variable.
```

## Comprehensions

A comprehension builds a list, dict or set from a loop. Read it as "this expression, for each item, if this is true":

```python run
words = ["tea", "", "cake", "tea"]
print([w.upper() for w in words if w])
print({w: len(w) for w in words if w})
print({len(w) for w in words})
print(sum(len(w) for w in words), any(w == "cake" for w in words))
```

With no brackets, inside a call such as `sum(...)`, it is a **generator**. It makes one item at a time and never builds the list. Subject 4 covers those.

New in Python 3.15: a comprehension can unpack. `[*row for row in grid]` flattens a list of lists, and `{**d for d in dicts}` merges dicts.

Two loops read in the same order as nested `for` statements: `[cell for row in grid for cell in row]`. If a comprehension needs more than two clauses, write a normal loop.

```note js
`items.filter(w => w).map(w => w.toUpperCase())` becomes `[w.upper() for w in items if w]`. Python has `map` and `filter`, but a comprehension is the usual style. For `reduce`, use `sum`, `max`, `any`, `all` or a loop.
```

## while and :=

`while` repeats as long as its condition is true. There is no `do ... while`. Write `while True` with a `break` instead.

The `:=` operator assigns a name **inside** an expression and gives back the value. It removes the line that you would otherwise write twice:

```python run
import io
import re

file = io.StringIO("abcdefgh")
while chunk := file.read(3):        # stops at "", which is false
    print(chunk)

if match := re.search(r"id=(\d+)", "GET /?id=42"):
    print(match[1])

values = ["4", "x", "7"]
print([n for text in values if (n := int(text) if text.isdigit() else 0) > 5])
```

Put brackets around it when it is part of a larger condition: `(n := len(items)) > 10` assigns the length, but `n := len(items) > 10` assigns `True` or `False`. A plain `x := 5` on its own line is a syntax error, because `=` does that job.

```quiz flow-walrus
What does this print?
--- code
items = [1, 2, 3]
if n := len(items) > 2:
    print(n)
--- options
- [ ] `3`
- [x] `True`
- [ ] `2`
--- why
`:=` has the lowest precedence, so `n` gets the result of the whole comparison. Write `(n := len(items)) > 2` to keep the length.
```

## else on a loop, and match

The `else` of a loop runs when the loop ends **without** `break`. It is useful for searches:

```python run
for n in [4, 6, 9]:
    if n % 5 == 0:
        print("found", n)
        break
else:
    print("no multiple of 5")
```

`match` compares a value with patterns, and can take the value apart at the same time:

```python run
def handle(event):
    match event:
        case {"type": "click", "x": x, "y": y}:
            return f"click at {x},{y}"
        case {"type": "key", "key": "q" | "Q"}:
            return "quit"
        case ["move", *steps]:
            return f"{len(steps)} steps"
        case _:
            return "ignored"

print(handle({"type": "click", "x": 3, "y": 4, "button": 1}))
print(handle(["move", "up", "up"]))
print(handle({"type": "key", "key": "q"}))
```

A dict pattern matches when those keys exist, and extra keys are ignored. A plain name in a pattern, such as `x`, **captures** the value. It doesn't compare with an existing variable.

Patterns can also check types, look inside objects and carry an `if`, called a guard:

```python run
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int

def describe(value):
    match value:
        case Point(x=0, y=0):
            return "origin"
        case Point(x=x, y=y) if x == y:
            return f"diagonal at {x}"
        case int() | float() as number:
            return f"number {number}"
        case [Point() as first, *_]:
            return f"starts with {first}"
        case str() if not value:
            return "empty string"
        case _:
            return "something else"

for value in [Point(0, 0), Point(2, 2), 3.5, [Point(1, 2)], "", None]:
    print(describe(value))
```

`case int():` checks the type. `case int:` without brackets would capture anything under the name `int`. To compare with a constant, use a dotted name such as `Color.RED`. A sequence pattern matches lists and tuples, but never a string.

```quiz flow-else
When does the `else` block of a `for` loop run?
--- options
- [ ] When the list is empty, and only then
- [x] When the loop finishes without reaching `break`
- [ ] When the loop reaches `break`
--- why
Think of it as "no break". It also runs for an empty list, because no `break` happened.
```

```exercise transpose
title: Turn rows into columns
Write `transpose(rows)` for a list of lists that all have the same length. Raise a `ValueError` when the lengths differ.

`transpose([[1, 2, 3], [4, 5, 6]])` is `[[1, 4], [2, 5], [3, 6]]`.
--- starter
def transpose(rows):
    ...


print(transpose([[1, 2, 3], [4, 5, 6]]))
--- hint
`zip` takes any number of lists, and `*rows` passes each row as its own argument.
--- hint
`zip(*rows, strict=True)` gives tuples and raises `ValueError` on different lengths. Turn each tuple into a list.
--- solution
def transpose(rows):
    return [list(column) for column in zip(*rows, strict=True)]
--- tests
def test_example():
    """The example from the task"""
    eq(transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]])

def test_empty():
    """No rows"""
    eq(transpose([]), [])

def test_lists():
    """Returns lists, not tuples"""
    eq(transpose([[1], [2]]), [[1, 2]])

def test_uneven():
    """Rows of different lengths raise ValueError"""
    raises(ValueError, lambda: transpose([[1, 2], [3]]))
```

```exercise evaluate
title: A small command handler
Write `evaluate(command)` for a list. Use `match`.

- `["add", ...numbers]` returns their sum, and 0 with no numbers.
- `["div", a, b]` returns `a / b`, or the string `"undefined"` when `b` is 0.
- Anything else returns `None`.
--- starter
def evaluate(command):
    match command:
        case _:
            return None


print(evaluate(["add", 1, 2, 3]))
--- hint
`case ["add", *numbers]` captures everything after the first item.
--- hint
Cases are tried from the top. Put `case ["div", _, 0]` before `case ["div", a, b]`.
--- solution
def evaluate(command):
    match command:
        case ["add", *numbers]:
            return sum(numbers)
        case ["div", _, 0]:
            return "undefined"
        case ["div", a, b]:
            return a / b
        case _:
            return None
--- tests
def test_add():
    """Adds any number of values"""
    eq(evaluate(["add", 1, 2, 3]), 6)
    eq(evaluate(["add"]), 0)

def test_div():
    """Divides"""
    eq(evaluate(["div", 7, 2]), 3.5)

def test_div_zero():
    """Dividing by zero is "undefined\""""
    eq(evaluate(["div", 7, 0]), "undefined")

def test_unknown():
    """Anything else returns None"""
    eq(evaluate(["mul", 2, 3]), None)
    eq(evaluate([]), None)
    eq(evaluate(["div", 1]), None)
```
