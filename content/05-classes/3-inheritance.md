---
id: inheritance
title: Inheritance, composition and protocols
---

```python run
class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        raise NotImplementedError

    def describe(self):
        return f"{self.name}: {self.area()}"

class Square(Shape):
    def __init__(self, side):
        super().__init__("square")
        self.side = side

    def area(self):
        return self.side ** 2

print(Square(3).describe())
print(isinstance(Square(1), Shape), issubclass(Square, Shape))
```

If you define `__init__` in a subclass, Python doesn't call the parent's by itself. Call `super().__init__(...)`, or the parent's attributes won't exist. All methods can be overridden. `@typing.override` marks one on purpose, so that a type checker tells you when the parent's method is renamed.

## Multiple inheritance and the MRO

A class can have several parents. Python puts all ancestors in one line, the **method resolution order**, and attribute lookup follows it:

```python run
class Base:
    def save(self):
        print("Base")

class Timed(Base):
    def save(self):
        print("Timed")
        super().save()

class Logged(Base):
    def save(self):
        print("Logged")
        super().save()

class Order(Timed, Logged):
    pass

Order().save()
print([c.__name__ for c in Order.__mro__])
```

`super()` means **the next class in the MRO of the object**, not "my parent". In `Timed`, it calls `Logged`, which `Timed` knows nothing about. Each class comes before its parents, and each runs once. For this to work, every class in the chain has to call `super()` and accept the same arguments.

## Mixins and composition

A **mixin** is a small class that adds one ability, holds no state of its own and isn't useful alone. List it before the main parent:

```python run
import json

class JsonMixin:
    def to_json(self):
        return json.dumps(vars(self))

class User:
    def __init__(self, name):
        self.name = name

class ApiUser(JsonMixin, User):
    pass

print(ApiUser("Ada").to_json())
```

Use inheritance when the new thing **is** a kind of the old one. In other cases, use **composition**: keep the other object in an attribute. It is easier to test and to change:

```python run
class Orders:
    def __init__(self, storage, notify):
        self.storage = storage      # anything with an append method
        self.notify = notify        # any function

    def place(self, item):
        self.storage.append(item)
        self.notify(f"ordered {item}")

saved = []
Orders(saved, print).place("tea")
print(saved)
```

Don't inherit from `list` or `dict` to change their behaviour. Their C code doesn't call your overridden methods everywhere. Wrap one, or inherit from `collections.UserDict` or `collections.abc.MutableMapping`.

## Duck typing, ABCs and protocols

`Orders` works with any object that has the right methods. That is **duck typing**: Python never asks for a declared interface. There are two ways to write the interface down.

An **abstract base class** is nominal. Classes inherit from it, and Python refuses to create an object while a method is missing:

```python run
from abc import ABC, abstractmethod

class Storage(ABC):
    @abstractmethod
    def load(self, key): ...

    def load_many(self, keys):              # shared code
        return [self.load(key) for key in keys]

class Broken(Storage):
    pass

class Memory(Storage):
    def __init__(self, data):
        self.data = data

    def load(self, key):
        return self.data[key]

print(Memory({"a": 1}).load_many(["a"]))
try:
    Broken()
except TypeError as error:
    print(error)
```

A **protocol** is structural. A class matches when it has the right methods, and it doesn't need to know the protocol. A type checker does the checking, not Python:

```python run
from typing import Protocol

class Loader(Protocol):
    def load(self, key: str) -> int: ...

class Fixed:                       # doesn't mention Loader
    def load(self, key: str) -> int:
        return 42

def show(loader: Loader) -> None:
    print(loader.load("x"))

show(Fixed())
```

Use an ABC when you own the subclasses and want to share code. Use a protocol to say what a function needs, above all for classes that you don't own.

```note js
A protocol is a TypeScript `interface`: structural, and gone at run time unless you add `@runtime_checkable`. An ABC is an `abstract class`, but Python checks it when you create the object. JavaScript has single inheritance, so its `super` really is the parent. In Python it is the next class in the MRO.
```

```quiz inheritance-mro
What does this print?
--- code
class A:
    def hi(self): return "A"
class B(A): pass
class C(A):
    def hi(self): return "C"
class D(B, C): pass
print(D().hi())
--- options
- [ ] `A`
- [x] `C`
- [ ] `B`
--- why
The MRO is D, B, C, A. `B` doesn't define `hi`, and `C` comes before the shared parent `A`.
```

```quiz inheritance-choice
A function needs any object with a `read()` method, including objects from other libraries. How do you describe the parameter?
--- options
- [ ] An abstract base class that callers must inherit from
- [x] A `Protocol` with a `read` method
- [ ] A mixin
--- why
Classes from other libraries can't inherit from your ABC. A protocol matches them by their methods.
```

```exercise shapes
title: Shapes with an ABC
Write an abstract class `Shape` with an abstract method `area()`, and a method `is_larger(other)` that compares areas. Then write `Circle(radius)` and `Rectangle(width, height)`. Use `math.pi`.

Write `total_area(shapes)` too. It must accept any objects with an `area()` method, even when they don't inherit from `Shape`.
--- starter
from abc import ABC, abstractmethod
import math


class Shape:
    def area(self):
        pass


def total_area(shapes):
    ...
--- hint
`class Shape(ABC):` and `@abstractmethod` above `area`.
--- hint
Don't use `isinstance` in `total_area`. Call `area()` and add up the results.
--- solution
from abc import ABC, abstractmethod
import math


class Shape(ABC):
    @abstractmethod
    def area(self): ...

    def is_larger(self, other):
        return self.area() > other.area()


class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return math.pi * self.radius**2


class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height


def total_area(shapes):
    return sum(shape.area() for shape in shapes)
--- tests
def test_abstract():
    """Shape itself can't be created"""
    raises(TypeError, lambda: Shape())

def test_areas():
    """Areas of a circle and a rectangle"""
    import math
    eq(Rectangle(2, 3).area(), 6)
    ok(math.isclose(Circle(2).area(), 4 * math.pi), "wrong area for Circle(2)")

def test_larger():
    """is_larger compares different shapes"""
    eq(Circle(1).is_larger(Rectangle(1, 1)), True)
    eq(Rectangle(1, 1).is_larger(Circle(1)), False)

def test_duck():
    """total_area accepts anything with area()"""
    class Field:
        def area(self):
            return 10
    eq(total_area([Field(), Rectangle(1, 2)]), 12)
```
