---
id: dataclasses
title: Dataclasses and enums
---

A dataclass writes `__init__`, `__repr__` and `__eq__` from a list of fields with types:

```python run
from dataclasses import dataclass, field

@dataclass
class Task:
    title: str
    priority: int = 1
    tags: list[str] = field(default_factory=list)

a = Task("write")
b = Task("write", tags=["docs"])
print(a, a == Task("write"), a == b)
a.tags.append("x")
print(b.tags, Task("new").tags)
```

The annotations are required, because they mark the fields. Python still doesn't check them: `Task(title=5)` works. Subject 11 covers Pydantic, which does check.

A mutable default such as `tags: list = []` raises a `ValueError` here, so the shared list bug can't happen. `default_factory` is called for every new object.

## Options

| Option | What it does |
| --- | --- |
| `frozen=True` | Assigning to a field raises an error, and the object can be hashed |
| `slots=True` | Uses less memory, and refuses unknown attributes |
| `order=True` | Adds `<`, `<=`, `>`, `>=`, comparing fields in order |
| `kw_only=True` | Callers must name every argument |

```python run
from dataclasses import asdict, dataclass, field, replace

@dataclass(frozen=True, slots=True, order=True)
class Version:
    major: int
    minor: int = 0
    label: str = field(default="", compare=False)

v = Version(3, 14, "stable")
print(max(v, Version(3, 9)))
print(replace(v, minor=15), asdict(v))
print(v == Version(3, 14, "beta"), {v: "ok"}[Version(3, 14)])
try:
    v.major = 4
except AttributeError as error:
    print(type(error).__name__, error)
```

`frozen=True, slots=True` is a good default for values. Freezing is shallow, like a tuple: a list in a frozen object can still change. `asdict` copies nested dataclasses, lists and dicts deeply, which is slow for big data.

## __post_init__

It runs after the generated `__init__`. Use it to check values or to compute a field:

```python run
from dataclasses import dataclass, field

@dataclass
class Booking:
    start: int
    end: int
    nights: int = field(init=False)

    def __post_init__(self):
        if self.end <= self.start:
            raise ValueError("end must be after start")
        self.nights = self.end - self.start

print(Booking(3, 7))
```

Choose a dataclass for data with names, a `NamedTuple` when it must also act as a tuple, a `TypedDict` for a dict that comes from JSON, and a normal class when behaviour matters more than fields.

## Enums

An enum is a fixed set of named values:

```python run
from enum import Enum, StrEnum, auto

class Color(Enum):
    RED = 1
    GREEN = 2

class Status(StrEnum):
    OPEN = auto()          # the lower-case name
    IN_PROGRESS = "in-progress"

print(Color.RED, Color.RED.name, Color.RED.value, Color(2), Color["GREEN"])
print(Color.RED == 1, Status.OPEN == "open", f"status={Status.OPEN}")
print([s.value for s in Status])
try:
    Status("closed")
except ValueError as error:
    print(error)
```

A member of a plain `Enum` isn't equal to its value. A `StrEnum` member **is** a string, so it works in JSON, URLs and databases. `Status("open")` turns outside text into a member and rejects unknown values. Compare plain enum members with `is` or `==`, and match them with `case Status.OPEN:`.

```note js
A dataclass is close to a TypeScript class with `constructor(public title: string)`, plus equality and printing. `replace(v, minor=15)` is `{ ...v, minor: 15 }`. `StrEnum` is the closest to a union of string literals that exists at run time. For types only, Python has `Literal["open", "closed"]`.
```

```quiz dataclasses-default
Which field gives every object its own empty dict?
--- options
- [ ] `meta: dict = {}`
- [ ] `meta: dict = dict()`
- [x] `meta: dict = field(default_factory=dict)`
--- why
The first two create one dict when the class is defined, and `@dataclass` refuses them with a `ValueError`. The factory runs for each object.
```

```quiz dataclasses-enum
What does this print?
--- code
from enum import Enum
class Level(Enum):
    LOW = 1
    HIGH = 2
print(Level.LOW == 1, Level(1) is Level.LOW)
--- options
- [ ] `True True`
- [x] `False True`
- [ ] `False False`
--- why
A plain enum member isn't equal to its value. Each member exists once, so looking it up by value gives the same object. `IntEnum` and `StrEnum` members do equal their values.
```

```exercise order-model
title: Model an order
Write three things:

- `Status`, a `StrEnum` with `NEW = "new"` and `PAID = "paid"`
- `Line`, a frozen dataclass with `name`, `price` and `quantity` (default 1). It raises `ValueError` when `quantity` is less than 1, and has a property `total`.
- `Order`, a dataclass with `lines` (default: a new empty list) and `status` (default `NEW`), and a property `total`.
--- starter
from dataclasses import dataclass, field
from enum import StrEnum


class Status(StrEnum):
    NEW = "new"
    PAID = "paid"


@dataclass
class Order:
    status: Status = Status.NEW


print(Order())
--- hint
Put the check for `quantity` in `__post_init__`.
--- hint
A property is a normal method in a dataclass. It has no annotation at class level, so it isn't a field.
--- solution
from dataclasses import dataclass, field
from enum import StrEnum


class Status(StrEnum):
    NEW = "new"
    PAID = "paid"


@dataclass(frozen=True)
class Line:
    name: str
    price: float
    quantity: int = 1

    def __post_init__(self):
        if self.quantity < 1:
            raise ValueError("quantity must be at least 1")

    @property
    def total(self):
        return self.price * self.quantity


@dataclass
class Order:
    lines: list[Line] = field(default_factory=list)
    status: Status = Status.NEW

    @property
    def total(self):
        return sum(line.total for line in self.lines)
--- tests
def test_total():
    """Adds up the lines"""
    eq(Order([Line("tea", 2, 3), Line("cake", 4)]).total, 10)

def test_default():
    """A new order is empty, new and has its own list"""
    a, b = Order(), Order()
    a.lines.append(Line("tea", 2))
    eq((b.lines, b.status, b.total), ([], "new", 0))

def test_quantity():
    """A quantity below 1 raises ValueError"""
    raises(ValueError, lambda: Line("tea", 2, 0))

def test_frozen():
    """Lines can't change and can go in a set"""
    line = Line("tea", 2)
    raises(AttributeError, lambda: setattr(line, "price", 1))
    eq(len({line, Line("tea", 2)}), 1)
```
