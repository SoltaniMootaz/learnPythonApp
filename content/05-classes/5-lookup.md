---
id: lookup
title: How attribute lookup works
---

You won't need most of this lesson every day. It explains how properties, methods and frameworks such as Pydantic and SQLAlchemy work, and it is a popular interview topic.

## __dict__

An instance keeps its attributes in a dict. The class keeps methods and class attributes in another one:

```python run
class User:
    role = "guest"

    def __init__(self, name):
        self.name = name

    def hello(self):
        return f"hi {self.name}"

ada = User("Ada")
print(ada.__dict__)
print([name for name in User.__dict__ if not name.startswith("__")])
ada.role = "admin"
print(ada.__dict__, User.role)
print(getattr(ada, "email", "none"), hasattr(ada, "name"))
```

For `ada.x`, Python looks in this order:

1. A **data descriptor**, such as a property, on the class or its parents
2. The instance's `__dict__`
3. Anything else on the class or its parents. A function found here becomes a bound method.
4. `__getattr__`, if the class defines it
5. `AttributeError`

Special methods skip the instance: `len(x)` looks only at the type of `x`. Setting `x.__len__ = ...` on an object has no effect.

## __getattr__

It runs only when the normal lookup fails. That makes it good for wrappers that pass everything on:

```python run
class Traced:
    def __init__(self, target):
        self._target = target

    def __getattr__(self, name):
        print(f"-> {name}")
        return getattr(self._target, name)

items = Traced([3, 1])
items.append(2)
items.sort()
print(items._target)
```

`__getattribute__` is different: it runs for **every** access. You will almost never need it.

## __slots__

`__slots__` replaces the `__dict__` with fixed places. Objects get smaller, and a typo in an attribute name fails:

```python run
class Point:
    __slots__ = ("x", "y")

    def __init__(self, x, y):
        self.x, self.y = x, y

p = Point(1, 2)
try:
    p.z = 3
except AttributeError as error:
    print(error)
print(hasattr(p, "__dict__"))
```

It pays off when you have very many small objects. `@dataclass(slots=True)` is the easy way.

## Descriptors

A descriptor is an object on the **class** that takes over access to one attribute. It defines `__get__`, and perhaps `__set__`. Properties, methods and `classmethod` are all descriptors.

```python run
class Positive:
    def __set_name__(self, owner, name):    # Python tells it its name
        self.name = "_" + name

    def __get__(self, obj, owner=None):
        if obj is None:
            return self                     # accessed on the class
        return getattr(obj, self.name)

    def __set__(self, obj, value):
        if value <= 0:
            raise ValueError(f"{self.name[1:]} must be positive")
        setattr(obj, self.name, value)

class Box:
    width = Positive()
    height = Positive()

    def __init__(self, width, height):
        self.width, self.height = width, height

print(Box(2, 3).width)
try:
    Box(2, -1)
except ValueError as error:
    print(error)
```

Write a descriptor when several attributes need the same property. An ORM column, such as `User.name == "Ada"` in SQLAlchemy, is one: accessed on the class it builds a query, and on an instance it gives the value.

A function is a descriptor too. That is where `self` comes from: `ada.hello` calls `User.hello.__get__(ada)`, which returns the function with `ada` fixed as the first argument.

## __new__

`__new__` creates the object, and `__init__` then fills it. You need `__new__` when you inherit from an immutable type, because in `__init__` it is too late to change the value:

```python run
class Email(str):
    def __new__(cls, text):
        if "@" not in text:
            raise ValueError(f"not an email: {text}")
        return super().__new__(cls, text.strip().lower())

print(Email(" Ada@Example.com ").split("@"))
```

People also show it for singletons. In Python, a module-level object is simpler, because a module is imported only once.

## __init_subclass__ and metaclasses

`__init_subclass__` runs in the parent each time someone defines a subclass. It is the simple way to register plugins:

```python run
class Exporter:
    formats = {}

    def __init_subclass__(cls, *, format, **kwargs):
        super().__init_subclass__(**kwargs)
        Exporter.formats[format] = cls

class CsvExporter(Exporter, format="csv"): ...
class JsonExporter(Exporter, format="json"): ...

print(Exporter.formats["csv"].__name__, list(Exporter.formats))
print(type(3), type(CsvExporter), type(type))
```

A class is an object, and its type is its **metaclass**, which is normally `type`. A metaclass can change how classes are created, and `ABC` and `Enum` use one. In your own code, a class decorator or `__init_subclass__` is nearly always enough.

```note js
`__dict__` is like an object's own properties, and the class chain is like the prototype chain. `__getattr__` is close to the `get` trap of a `Proxy`, but it runs only for missing names. Descriptors have no direct match: a getter from `Object.defineProperty` belongs to one property, while a descriptor is a class that you can reuse.
```

```quiz lookup-getattr
When does Python call `__getattr__`?
--- options
- [ ] On every attribute access
- [x] Only when the normal lookup finds nothing
- [ ] Only for names that start with an underscore
--- why
`__getattr__` is the fallback. `__getattribute__` is the one that runs every time.
```

```quiz lookup-property
A class has a property `size`. You put a value straight into the instance: `obj.__dict__["size"] = 99`. What does `obj.size` give?
--- options
- [ ] 99
- [x] The result of the property
- [ ] An `AttributeError`
--- why
A property is a data descriptor, and those win over the instance's `__dict__`. A normal method would lose to it.
```

```exercise typed-field
title: A typed field
Write a descriptor `Typed(kind)`. Setting the attribute to a value that isn't an instance of `kind` raises `TypeError` with the attribute's name in the message. Each object has its own value. Reading an attribute that was never set raises `AttributeError`.
--- starter
class Typed:
    def __init__(self, kind):
        self.kind = kind


class User:
    name = Typed(str)
    age = Typed(int)


u = User()
u.name = 5
print(u.name)
--- hint
`__set_name__(self, owner, name)` tells the descriptor which attribute it is.
--- hint
Keep the value on the object, not on the descriptor. The descriptor is shared by all objects.
--- hint
`setattr(obj, "_" + name, value)` and `getattr(obj, "_" + name)` do it, and `getattr` already raises `AttributeError`.
--- solution
class Typed:
    def __init__(self, kind):
        self.kind = kind

    def __set_name__(self, owner, name):
        self.name = name

    def __get__(self, obj, owner=None):
        if obj is None:
            return self
        return getattr(obj, "_" + self.name)

    def __set__(self, obj, value):
        if not isinstance(value, self.kind):
            raise TypeError(f"{self.name} must be {self.kind.__name__}, got {value!r}")
        setattr(obj, "_" + self.name, value)
--- tests
def _user():
    class User:
        name = Typed(str)
        age = Typed(int)
    return User

def test_set():
    """Stores valid values for each object"""
    User = _user()
    a, b = User(), User()
    a.name, b.name = "Ada", "Linus"
    a.age = 36
    eq((a.name, b.name, a.age), ("Ada", "Linus", 36))

def test_wrong():
    """A wrong type raises TypeError with the name"""
    user = _user()()
    try:
        user.age = "old"
    except TypeError as error:
        ok("age" in str(error), f"the message should name the attribute: {error}")
    else:
        ok(False, "no TypeError")

def test_missing():
    """Reading before setting raises AttributeError"""
    raises(AttributeError, lambda: _user()().name)
```
