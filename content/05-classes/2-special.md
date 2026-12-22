---
id: special-methods
title: Special methods
---

Python's syntax calls methods with two underscores on each side. `len(x)` calls `x.__len__()`, and `a + b` calls `a.__add__(b)`. Define them, and your objects work with the language. You define these methods, but you don't call them yourself.

```python run
class Playlist:
    def __init__(self, songs):
        self._songs = list(songs)

    def __repr__(self):
        return f"Playlist({self._songs!r})"

    def __len__(self):
        return len(self._songs)

    def __getitem__(self, index):
        return self._songs[index]

    def __contains__(self, song):
        return song.lower() in (s.lower() for s in self._songs)

p = Playlist(["Halo", "Creep", "Yellow"])
print(p, len(p), p[0], p[-1], p[1:])
print("creep" in p, [song.upper() for song in p])
print(bool(Playlist([])))
```

You get a lot for free. `__getitem__` makes the object iterable, and `__len__` makes an empty one false.

| Syntax | Method |
| --- | --- |
| `repr(x)`, the REPL, containers | `__repr__` |
| `str(x)`, `print(x)`, f-strings | `__str__`, or `__repr__` if missing |
| `x == y` | `__eq__` |
| `hash(x)`, dict keys, sets | `__hash__` |
| `x < y`, `sorted` | `__lt__` |
| `x[k]`, `x[k] = v`, `del x[k]` | `__getitem__`, `__setitem__`, `__delitem__` |
| `v in x` | `__contains__` |
| `for v in x` | `__iter__` |
| `x()` | `__call__` |
| `with x:` | `__enter__`, `__exit__` |

## __repr__ first

Write `__repr__` for every class that you will debug. Without it you see `<Account object at 0x7f...>`. Make it look like the code that creates the object. Add `__str__` only when users need a different text.

## Equality and hash

By default, two objects are equal only if they are the same object. When you define `__eq__`, Python sets `__hash__` to `None`, so the object can't be a dict key any more. That is on purpose: **equal objects must have equal hashes**.

```python run
class Money:
    def __init__(self, amount, currency):
        self.amount = amount
        self.currency = currency

    def __eq__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return (self.amount, self.currency) == (other.amount, other.currency)

    def __hash__(self):
        return hash((self.amount, self.currency))

    def __lt__(self, other):
        if not isinstance(other, Money) or other.currency != self.currency:
            return NotImplemented
        return self.amount < other.amount

a, b = Money(5, "EUR"), Money(5, "EUR")
print(a == b, a is b, len({a, b}), a == 5)
print(min([Money(9, "EUR"), a]).amount)
try:
    a < Money(1, "USD")
except TypeError as error:
    print(error)
```

Return `NotImplemented`, a value and not an exception, when you don't know the other type. Python then asks the other object, and in the end returns `False` for `==` or raises a `TypeError` for `<`.

Hash only values that don't change. If you change an object that is in a set, the set can't find it any more. `__lt__` is enough for `sorted`. For `<=`, `>` and `>=` too, add `@functools.total_ordering`. Dataclasses, two lessons ahead, write all of this for you.

## __call__

An object with `__call__` can be used like a function. That suits a function that needs settings or memory:

```python run
class Limit:
    def __init__(self, maximum):
        self.maximum = maximum
        self.used = 0

    def __call__(self):
        self.used += 1
        return self.used <= self.maximum

allow = Limit(2)
print(allow(), allow(), allow())
```

```note js
`toString` is `__str__`, `[Symbol.iterator]` is `__iter__`, and `__getattr__` does part of what a `Proxy` does. JavaScript can't overload `==`, `<`, `+` or `[]` for your classes. Python can, so `price + tax` and `a == b` on your own types are normal code.
```

```quiz special-hash
A class defines `__eq__` and nothing else. What happens with `{obj}`?
--- options
- [ ] It works and uses `__eq__` to find duplicates
- [ ] It works and uses the object's identity
- [x] It raises `TypeError: unhashable type`
--- why
Defining `__eq__` sets `__hash__` to `None`. Python can't know which fields decide your equality, so it refuses instead of being silently wrong.
```

```exercise vector
title: A vector
Write a class `Vector` that takes any number of coordinates: `Vector(1, 2)`. Support:

- `repr`, as in `Vector(1, 2)`
- `==` and `hash`, so that vectors work in sets
- `+` between vectors of the same length. Raise `ValueError` for different lengths.
- `*` with a number on the right: `Vector(1, 2) * 3`
- `len`, indexing and iteration
--- starter
class Vector:
    def __init__(self, *values):
        self.values = values


print(Vector(1, 2))
--- hint
`self.values` is a tuple, so `==`, `hash`, `len` and indexing can all use it.
--- hint
`", ".join(map(repr, self.values))` gives the inside of the `repr`.
--- hint
`__add__` returns a **new** vector: `Vector(*(a + b for a, b in zip(self, other, strict=True)))`. `strict=True` raises the `ValueError`.
--- solution
class Vector:
    def __init__(self, *values):
        self.values = values

    def __repr__(self):
        return f"Vector({', '.join(map(repr, self.values))})"

    def __eq__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return self.values == other.values

    def __hash__(self):
        return hash(self.values)

    def __len__(self):
        return len(self.values)

    def __getitem__(self, index):
        return self.values[index]

    def __add__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return Vector(*(a + b for a, b in zip(self, other, strict=True)))

    def __mul__(self, factor):
        return Vector(*(value * factor for value in self))
--- tests
def test_repr():
    """repr looks like the code"""
    eq(repr(Vector(1, 2.5)), "Vector(1, 2.5)")

def test_equal():
    """Equality and hashing"""
    eq(Vector(1, 2) == Vector(1, 2), True)
    eq(Vector(1, 2) == (1, 2), False)
    eq(len({Vector(1), Vector(1), Vector(2)}), 2)

def test_add():
    """Adds and returns a new vector"""
    a = Vector(1, 2)
    eq(a + Vector(3, 4), Vector(4, 6))
    eq(a, Vector(1, 2))

def test_add_length():
    """Different lengths raise ValueError"""
    raises(ValueError, lambda: Vector(1) + Vector(1, 2))

def test_mul():
    """Multiplies by a number"""
    eq(Vector(1, 2) * 3, Vector(3, 6))

def test_sequence():
    """len, index and iteration"""
    v = Vector(7, 8, 9)
    eq((len(v), v[-1], list(v)), (3, 9, [7, 8, 9]))
```
