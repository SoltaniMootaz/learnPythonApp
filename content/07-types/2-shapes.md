---
id: type-shapes
title: Precise types for data
---

## Literal, Final and NewType

```python run
from typing import Final, Literal, NewType

MAX_ROWS: Final = 100                       # the checker refuses a new value

Mode = Literal["read", "write"]

def open_store(mode: Mode) -> str:
    return f"opened for {mode}"

UserId = NewType("UserId", int)
OrderId = NewType("OrderId", int)

def load_user(user_id: UserId) -> str:
    return f"user {user_id}"

print(open_store("read"), load_user(UserId(7)), type(UserId(7)))
```

`Literal` allows only the listed values. `NewType` makes a type that differs only for the checker: `load_user(OrderId(7))` and `load_user(7)` are errors in mypy, while at run time it is a plain `int`. Use it so that you can't mix up two IDs.

## TypedDict

A `TypedDict` describes a dict with known keys, such as data from JSON. It is still a normal dict:

```python run
from typing import NotRequired, TypedDict

class Product(TypedDict):
    name: str
    price: float
    note: NotRequired[str]        # the key may be missing

def show(product: Product) -> str:
    return f"{product['name']}: {product['price']:.2f}"

print(show({"name": "tea", "price": 2.5}))
print(isinstance({"name": "tea", "price": 2.5}, dict))
```

Nothing is checked at run time, so `json.loads(text)` can still give you anything. For data from outside, check it with Pydantic. A key that may be missing is `NotRequired[str]`. A key that is there but can be empty is `str | None`.

## Annotated

`Annotated[T, extra]` adds information to a type. The type checker sees only `T`. Libraries read the rest:

```python run
from typing import Annotated, get_type_hints

Price = Annotated[float, "must be positive"]

def buy(price: Price) -> None: ...

print(get_type_hints(buy, include_extras=True)["price"])
print(get_type_hints(buy)["price"])
```

You will use this in every FastAPI route: `limit: Annotated[int, Query(le=100)]`.

## Names for types

The `type` statement gives a long type a name. It can refer to itself:

```python run
type Json = None | bool | int | float | str | list[Json] | dict[str, Json]
type Handler = Callable[[str], None]      # evaluated only when needed

def size(value: Json) -> int:
    match value:
        case dict():
            return sum(size(v) for v in value.values())
        case list():
            return sum(size(v) for v in value)
        case _:
            return 1

print(size({"a": [1, 2], "b": {"c": None}}))
```

`Handler` works here even though `Callable` was never imported, because nobody asked for its value. A checker would report it.

## Hints that refer to later names

Since 3.14, annotations are evaluated only when something reads them. A class can name itself, or a class that comes later, with no quotes:

```python run
class Node:
    def __init__(self, value: int, next: Node | None = None) -> None:
        self.value = value
        self.next = next

print(Node(1, Node(2)).next is not None)
```

Older code writes `"Node"` in quotes, or starts with `from __future__ import annotations`. If you import something only for hints, put it under `TYPE_CHECKING`. That also breaks circular imports:

```python
from typing import TYPE_CHECKING

if TYPE_CHECKING:                 # False at run time, true for the checker
    from shop.customers import Customer
```

Don't do this for types that Pydantic or FastAPI reads, because they need the real class at run time.

```note js
`Literal["a", "b"]` is `"a" | "b"`, and `TypedDict` is an `interface` for plain dicts. `NotRequired` is `key?:`. `NewType` does what "branded types" do in TypeScript. `Final` is `const`, checked only by the checker.
```

```quiz shapes-newtype
`UserId = NewType("UserId", int)`. What is `type(UserId(7))` when the program runs?
--- options
- [ ] `UserId`
- [x] `int`
- [ ] `NewType`
--- why
`UserId(7)` returns 7 unchanged. The new type exists only for the type checker, so it costs almost nothing.
```

```quiz shapes-missing
A JSON object always has the key `email`, but its value can be `null`. How do you write the field in a `TypedDict`?
--- options
- [x] `email: str | None`
- [ ] `email: NotRequired[str]`
- [ ] `email: str = None`
--- why
`NotRequired` means that the key itself may be missing. A `TypedDict` can't have default values.
```
