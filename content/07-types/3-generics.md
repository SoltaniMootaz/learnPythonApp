---
id: generics
title: Generics and protocols
---

A generic function keeps the relation between its input and its output. `T` stands for a type that the checker works out at each call:

```python run
from collections.abc import Iterable

def first[T](items: Iterable[T], default: T) -> T:
    return next(iter(items), default)

print(first([3, 4], 0), first("", "none"))
```

For `first([3, 4], 0)` the checker knows that the result is an `int`. With `object` or `Any` in place of `T`, it would know nothing.

## Generic classes

```python run
from typing import Self

class Stack[T]:
    def __init__(self) -> None:
        self._items: list[T] = []

    def push(self, item: T) -> Self:
        self._items.append(item)
        return self

    def pop(self) -> T:
        return self._items.pop()

stack = Stack[int]().push(1).push(2)
print(stack.pop() + 1)
```

`Self` is the type of the object itself. A subclass that calls `push` gets its own type back, not `Stack`. Use it for methods that return `self`, and for class methods that create an object.

## Bounds and constraints

Without a limit, you can do almost nothing with a `T`. A **bound** says what it must be able to do:

```python run
from typing import Protocol

class HasPrice(Protocol):
    price: float

def cheapest[T: HasPrice](items: list[T]) -> T:
    return min(items, key=lambda item: item.price)

class Book:
    def __init__(self, title: str, price: float) -> None:
        self.title = title
        self.price = price

print(cheapest([Book("A", 9.0), Book("B", 5.0)]).title)
```

The result is a `Book`, so `.title` is allowed. If the parameter were `list[HasPrice]` and the result `HasPrice`, you would lose that.

`def add[T: (int, str)](a: T, b: T) -> T` is a **constraint**: `T` is exactly `int` or exactly `str`. You need it rarely.

Before 3.12 this was written `T = TypeVar("T")`, and `class Stack(Generic[T])`. You will see it in older libraries.

## Decorators keep their types

`**P` stands for all the parameters of a function. It is how a decorator keeps the signature:

```python run
from collections.abc import Callable
from functools import wraps

def logged[**P, R](func: Callable[P, R]) -> Callable[P, R]:
    @wraps(func)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        print("calling", func.__name__)
        return func(*args, **kwargs)
    return wrapper

@logged
def add(a: int, b: int) -> int:
    return a + b

print(add(1, b=2))       # the checker still refuses add("x")
```

## Structural and nominal

Python has both kinds of typing:

- **Nominal**, by name: a `Dog` is an `Animal` because its class says so. This is the rule for classes and ABCs.
- **Structural**, by shape: anything with the right attributes and methods matches a `Protocol`.

```python run
from typing import Protocol, runtime_checkable

@runtime_checkable
class Closable(Protocol):
    def close(self) -> None: ...

import io
print(isinstance(io.StringIO(), Closable), isinstance(3, Closable))
```

`@runtime_checkable` allows `isinstance`, but that only checks that the names exist. It doesn't check parameters or types.

Keep protocols small, with one to three methods, and define them next to the code that **uses** them. Many already exist: `Iterable`, `Sized`, `Hashable` and `SupportsInt`.

```note js
`function first<T>(items: T[]): T` becomes `def first[T](items: list[T]) -> T`, and `<T extends HasPrice>` becomes `[T: HasPrice]`. `Self` is the `this` type. Conditional and mapped types don't exist in Python, so types stay simpler.
```

```quiz generics-bound
Why write `def cheapest[T: HasPrice](items: list[T]) -> T` and not `def cheapest(items: list[HasPrice]) -> HasPrice`?
--- options
- [ ] It runs faster
- [x] The caller gets its own type back, such as `Book`
- [ ] Protocols can't be used without a type parameter
--- why
The second version forgets that the items were books. It has another problem: a `list[Book]` isn't accepted as a `list[HasPrice]`, because lists can be changed.
```

```exercise repository
title: A typed repository
Write a generic class `Repository[T]`, and use hints everywhere.

- `add(item)` stores an item under `item.id`, and returns the repository so that calls can be chained.
- `get(id)` returns the item or `None`.
- `find(test)` returns a list of the items for which `test(item)` is true.

Limit `T` with a protocol `HasId` that has `id: int`. The tests check the behaviour and that every method has hints. Copy your answer into a project and run mypy on it to check the types.
--- starter
class Repository:
    def __init__(self):
        self.items = {}

    def add(self, item):
        self.items[item.id] = item
        return self
--- hint
`class HasId(Protocol):` with the line `id: int`. Then `class Repository[T: HasId]:`.
--- hint
`add` returns `Self`, `get` returns `T | None`, and `find` takes a `Callable[[T], bool]`.
--- solution
from collections.abc import Callable
from typing import Protocol, Self


class HasId(Protocol):
    id: int


class Repository[T: HasId]:
    def __init__(self) -> None:
        self._items: dict[int, T] = {}

    def add(self, item: T) -> Self:
        self._items[item.id] = item
        return self

    def get(self, id: int) -> T | None:
        return self._items.get(id)

    def find(self, test: Callable[[T], bool]) -> list[T]:
        return [item for item in self._items.values() if test(item)]
--- tests
class _User:
    def __init__(self, id, name):
        self.id, self.name = id, name

def test_get():
    """Adds and gets items"""
    ada = _User(1, "Ada")
    repo = Repository().add(ada).add(_User(2, "Bob"))
    ok(repo.get(1) is ada, "get(1) should return the item with id 1")
    eq(repo.get(9), None)

def test_find():
    """find filters items"""
    repo = Repository().add(_User(1, "Ada")).add(_User(2, "Bob"))
    eq([u.name for u in repo.find(lambda u: u.name.startswith("B"))], ["Bob"])

def test_generic():
    """Repository is generic, with a bound"""
    params = getattr(Repository, "__type_params__", ())
    eq(len(params), 1)
    ok(params[0].__bound__ is not None, "limit T with [T: HasId]")

def test_hints():
    """Every method has a return hint"""
    for name in ("add", "get", "find"):
        ok("return" in getattr(Repository, name).__annotations__, f"{name} has no return hint")
```
