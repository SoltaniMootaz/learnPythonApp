---
id: narrowing
title: Narrowing and overloads
---

A checker follows your `if` statements. After a test, it knows a smaller type. That is **narrowing**:

```python run
def describe(value: int | str | list[int] | None) -> str:
    if value is None:
        return "nothing"            # None here
    if isinstance(value, str):
        return value.upper()        # str here
    if isinstance(value, list):
        return f"{len(value)} items"
    return f"{value + 1}"           # only int is left

print(describe(None), describe("a"), describe([1]), describe(4))
```

`is None`, `isinstance`, `==` with a `Literal`, `in`, `callable()` and `match` all narrow. Careful with `if value:`. It also excludes `0`, `""` and `[]`, which is often a bug.

`assert value is not None` narrows too. Use it for something that you know and the checker can't. Remember that `python -O` removes asserts, so don't use them to check input. `typing.cast(T, value)` only tells the checker to believe you.

## Tagged unions

Give each class a `Literal` field with a different value, or simply use different classes. Then `match` covers them:

```python run
from dataclasses import dataclass
from typing import assert_never

@dataclass
class Paid:
    amount: float

@dataclass
class Failed:
    reason: str

type Result = Paid | Failed

def message(result: Result) -> str:
    match result:
        case Paid(amount=amount):
            return f"paid {amount:.2f}"
        case Failed(reason=reason):
            return f"failed: {reason}"
        case _:
            assert_never(result)

print(message(Paid(5)), "|", message(Failed("card")))
```

`assert_never` makes the checker prove that nothing is left. When you add a third class to `Result`, mypy reports this line until you handle the new case. At run time it raises an error.

## Your own checks

A function that returns `bool` narrows nothing. Return `TypeIs[T]` to tell the checker what `True` means:

```python run
from typing import TypeGuard, TypeIs

def is_text(value: object) -> TypeIs[str]:
    return isinstance(value, str)

def is_int_list(value: list[object]) -> TypeGuard[list[int]]:
    return all(isinstance(item, int) for item in value)

def show(value: str | int) -> str:
    if is_text(value):
        return value.upper()      # str
    return str(value + 1)         # int

print(show("a"), show(1), is_int_list([1, "x"]))
```

- `TypeIs` narrows **both** branches. Use it when the function returns `True` for exactly the values of that type.
- `TypeGuard` narrows only the `True` branch. You need it when the new type isn't a subtype of the old one, as with `list[object]` and `list[int]`.

The checker trusts you. A wrong function gives wrong types.

## overload

Sometimes the return type depends on the arguments. `@overload` lists the cases for the checker. The last definition, with no decorator, is the real one:

```python run
from typing import Literal, overload

@overload
def fetch(id: int, *, many: Literal[False] = False) -> str: ...
@overload
def fetch(id: int, *, many: Literal[True]) -> list[str]: ...
def fetch(id: int, *, many: bool = False) -> str | list[str]:
    return [f"item {id}"] * 2 if many else f"item {id}"

print(fetch(1).upper(), len(fetch(1, many=True)))
```

Without the overloads, every caller would have to check for `str` or `list`. If you write many of them, two functions with clear names are often better.

## When the checker is wrong

`# type: ignore[arg-type]` silences one kind of error on one line. Always name the code, and turn on `warn_unused_ignores` (part of `strict`), so that you learn when you can remove it. Many libraries ship their types. For others, install the stubs: `uv add --dev types-requests`.

```note js
Narrowing works as in TypeScript, but `typeof` becomes `isinstance`. `value is string` is `TypeIs[str]`. `assertNever` is built in as `assert_never`. `as T` is `cast(T, value)`, and there is no `!`: use an `assert`.
```

```quiz narrowing-truthy
`def f(limit: int | None)` contains `if limit: use(limit)`. What is wrong?
--- options
- [ ] The checker doesn't narrow on truthiness
- [x] A limit of 0 is treated as missing
- [ ] Nothing
--- why
The types are fine, but 0 is false. Write `if limit is not None`.
```

```quiz narrowing-never
What do you gain from `assert_never(result)` in the last case?
--- options
- [ ] The `match` runs faster
- [ ] Python refuses to start when a case is missing
- [x] The type checker reports an error when a new type isn't handled
--- why
The checker accepts the call only if no type is left at that point. It is a check while you write the code, and it raises an error at run time as a last safety net.
```

```exercise events
title: Handle every event
Write `apply(balance, event)`, which returns the new balance. An event is one of three frozen dataclasses:

- `Deposit(amount)` adds the amount.
- `Withdraw(amount)` subtracts it.
- `Transfer(amount, incoming)` adds when `incoming` is true and subtracts otherwise.

Use `match`, and `assert_never` in the last case. Anything else must raise an error.
--- starter
from dataclasses import dataclass
from typing import assert_never


@dataclass(frozen=True)
class Deposit:
    amount: int


def apply(balance: int, event: Deposit) -> int:
    match event:
        case Deposit(amount=amount):
            return balance + amount


print(apply(10, Deposit(5)))
--- hint
Name the union: `type Event = Deposit | Withdraw | Transfer`.
--- hint
A pattern can compare a field: `case Transfer(amount=amount, incoming=True):`. For the other case, leave out `incoming`.
--- solution
from dataclasses import dataclass
from typing import assert_never


@dataclass(frozen=True)
class Deposit:
    amount: int


@dataclass(frozen=True)
class Withdraw:
    amount: int


@dataclass(frozen=True)
class Transfer:
    amount: int
    incoming: bool


type Event = Deposit | Withdraw | Transfer


def apply(balance: int, event: Event) -> int:
    match event:
        case Deposit(amount=amount):
            return balance + amount
        case Withdraw(amount=amount):
            return balance - amount
        case Transfer(amount=amount, incoming=incoming):
            return balance + amount if incoming else balance - amount
        case _:
            assert_never(event)
--- tests
def test_simple():
    """Deposits and withdrawals"""
    eq(apply(10, Deposit(5)), 15)
    eq(apply(10, Withdraw(3)), 7)

def test_transfer():
    """Transfers in both directions"""
    eq(apply(10, Transfer(4, True)), 14)
    eq(apply(10, Transfer(4, False)), 6)

def test_unknown():
    """An unknown event raises an error"""
    raises(AssertionError, lambda: apply(1, "deposit"))
```

```tasks types-try
- I ran `mypy --strict` on a small project and fixed every error
- I added a third case to a union and saw `assert_never` report it
```
