---
id: type-hints
title: Type hints and type checkers
---

Type hints describe what a function takes and returns. A separate program, the **type checker**, reads them and finds mistakes. Python itself ignores them when it runs:

```python run
def double(n: int) -> int:
    return n * 2

print(double("ab"))            # no error at run time
print(double.__annotations__)
```

## Run a checker

Two checkers are common: **mypy**, and **Pyright**, which also powers type checking in VS Code. This course tested its examples with mypy 2.5.

```bash
uv add --dev mypy
uv run mypy src
```

```text
src/shop/app.py:4: error: Argument 1 to "double" has incompatible type "str"; expected "int"  [arg-type]
```

```toml
[tool.mypy]
strict = true
```

Start a new project with `strict`. In an old project, add hints to the most used modules first. A function with no hints isn't checked at all by default. In VS Code, set `python.analysis.typeCheckingMode` to `standard` or `strict`.

Hint the **edges**: parameters, return values and class attributes. The checker works out local variables by itself, so `count: int = 0` adds nothing. Do help it with an empty container: `names: list[str] = []`.

## The basic types

```python run
from typing import Any

names: list[str] = ["Ada"]
ages: dict[str, int] = {"Ada": 36}
pair: tuple[str, int] = ("Ada", 36)         # exactly two items
many: tuple[int, ...] = (1, 2, 3)           # any length
seen: set[int] = set()

def find(name: str) -> int | None:
    return ages.get(name)

def show(value: object) -> str:             # accepts anything, does little with it
    return str(value)

def legacy(value: Any) -> Any:              # turns checking off
    return value.whatever if hasattr(value, "whatever") else value

print(find("Bob"), show(3), legacy(5))
```

- `int | None` means the value can be missing. The checker then makes you handle `None` before you use it. A default doesn't add it: write `name: str | None = None`.
- Old code has `Optional[int]`, `Union[int, str]`, `List[int]` and `Dict[str, int]`, imported from `typing`. Read them, but don't write them.
- `Any` fits everything and switches off checks for that value. `object` also accepts everything, but lets you use only what every object has. Prefer `object` for "I don't care what this is".
- `float` also accepts an `int`.

## Containers in parameters

Accept the **widest** type that you need, and return a **precise** one:

| You need to | Accept |
| --- | --- |
| Loop over it once | `Iterable[T]` |
| Loop, `len()` and `in` | `Collection[T]` |
| Also index it | `Sequence[T]` |
| Read by key | `Mapping[K, V]` |
| Change it | `list[T]`, `dict[K, V]` |
| Call it | `Callable[[int, str], bool]` |

```python run
from collections.abc import Callable, Iterable, Mapping

def total(prices: Iterable[float], adjust: Callable[[float], float] = round) -> float:
    return sum(adjust(price) for price in prices)

def label(names: Mapping[str, str], key: str) -> str:
    return names.get(key, key)

print(total([1.2, 2.7]), total(p for p in (1.2, 2.7)), total({3.0}, lambda p: p * 2))
print(label({"a": "Tea"}, "a"))
```

There is another reason to prefer `Sequence` over `list`. A `list[bool]` is **not** a `list[int]`, because the function could add a 7 to it. A `Sequence` is read-only, so `Sequence[bool]` is fine where `Sequence[int]` is expected. One trap: a `str` is a `Sequence[str]`, so passing `"abc"` for a list of names isn't reported.

```note js
The syntax is close to TypeScript: `number[]` is `list[int]`, `T | null` is `T | None`, `unknown` is `object`, and `any` is `Any`. The differences: classes are compared **by name**, not by shape. A `list[Dog]` isn't a `list[Animal]`, which TypeScript allows. There is no build step that stops you: code with type errors still runs.
```

```quiz hints-runtime
A function is declared `def f(n: int) -> str`. What happens at run time with `f("x")`?
--- options
- [ ] Python raises a `TypeError` at the call
- [x] The function runs with `n = "x"`
- [ ] Python converts `"x"` to an `int`
--- why
Hints aren't checked when the code runs. Only a type checker reports this. Libraries such as Pydantic read the hints and check values themselves.
```

```quiz hints-param
A function only loops over its argument once. Which hint fits best?
--- options
- [ ] `list[int]`
- [ ] `Sequence[int]`
- [x] `Iterable[int]`
--- why
`Iterable` also accepts sets, generators and dict keys. `list` would refuse a tuple for no reason.
```
