---
id: class-basics
title: Attributes, methods and properties
---

```python run
class Account:
    currency = "EUR"              # on the class, shared

    def __init__(self, owner, balance=0):
        self.owner = owner        # on the instance
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

account = Account("Ada")          # no "new"
print(account.deposit(50), account.currency)
print(Account.deposit(account, 10))   # what the call above really does
print(vars(account))
```

`self` is the instance. You write it as the first parameter, and Python passes it for you when you call `account.deposit(50)`. `__init__` fills in an object that already exists, and it returns nothing. Attributes are created by assigning to them. There is no list of fields to declare.

## Class attributes and instance attributes

Reading `account.x` looks at the instance first and then at its class. **Assigning** always writes to the instance:

```python run
class Dog:
    tricks = []        # one list for all dogs
    legs = 4

a, b = Dog(), Dog()
a.tricks.append("sit")     # changes the shared list
a.legs = 3                 # a new attribute on a, which hides the class one
print(b.tricks, b.legs, a.legs, Dog.legs)
```

Use class attributes for constants. Create anything mutable in `__init__`.

## Three kinds of methods

| Kind | First parameter | Use it for |
| --- | --- | --- |
| Instance method | `self` | Work with one object |
| `@classmethod` | `cls`, the class | Other ways to create an object |
| `@staticmethod` | none | A helper that only belongs here by topic. A module function is often better |

```python run
class Color:
    def __init__(self, r, g, b):
        self.rgb = (r, g, b)

    @classmethod
    def from_hex(cls, text):
        text = text.removeprefix("#")
        return cls(*(int(text[i : i + 2], 16) for i in (0, 2, 4)))

class NamedColor(Color):
    pass

color = NamedColor.from_hex("#ff8000")
print(color.rgb, type(color).__name__)
```

Python has no overloaded constructors, so class methods such as `from_hex` or `from_json` take that role. Because it calls `cls(...)` and not `Color(...)`, a subclass gets its own type.

## Properties instead of getters

Start with a plain attribute. If you need logic later, turn it into a property. Code that uses the class doesn't change:

```python run
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius        # already goes through the setter

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError("below absolute zero")
        self._celsius = value

    @property
    def fahrenheit(self):             # computed, read-only
        return self._celsius * 9 / 5 + 32

t = Temperature(20)
t.celsius = 25
print(t.fahrenheit)
try:
    t.fahrenheit = 0
except AttributeError as error:
    print(error)
```

This is why Python code doesn't have `get_balance()` and `set_balance()`. A property should be fast and have no side effects, because it looks like reading a value. For an expensive value that doesn't change, `functools.cached_property` computes it once.

## Private by agreement

`_name` means "internal, don't touch". Nothing enforces it. Inside a class, `__name` with two underscores is renamed to `_ClassName__name`. That avoids clashes with subclasses. It isn't security, and you will rarely need it.

```note js
There is no `new`, no `this` that depends on the call, and no field declarations. A method taken from an object stays bound: `f = account.deposit; f(5)` works. `#private` has no equivalent. Getters are `@property`. A mutable default on the class is **shared**, unlike `tricks = []` as a class field in JavaScript, which runs for each instance.
```

```quiz class-basics-shared
What does this print?
--- code
class Cart:
    count = 0
    def add(self):
        self.count += 1

a, b = Cart(), Cart()
a.add()
a.add()
print(a.count, b.count, Cart.count)
--- options
- [ ] `2 2 2`
- [x] `2 0 0`
- [ ] `1 0 0`
--- why
`self.count += 1` reads the class attribute the first time, and then writes to the instance. The class attribute stays 0.
```

```exercise rectangle
title: A rectangle that stays valid
Write a class `Rectangle` with:

- `width` and `height`, which raise `ValueError` when set to 0 or less, also in the constructor
- `area`, a read-only property
- `Rectangle.square(size)`, a class method that also works on subclasses
--- starter
class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height


r = Rectangle(2, 3)
print(r.width)
--- hint
Write a property and a setter for each of `width` and `height`. Store the values in `_width` and `_height`.
--- hint
Keep `self.width = width` in `__init__`, so that it goes through the setter.
--- hint
`@classmethod def square(cls, size): return cls(size, size)`
--- solution
class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    @classmethod
    def square(cls, size):
        return cls(size, size)

    @property
    def width(self):
        return self._width

    @width.setter
    def width(self, value):
        self._width = self._positive(value)

    @property
    def height(self):
        return self._height

    @height.setter
    def height(self, value):
        self._height = self._positive(value)

    @property
    def area(self):
        return self.width * self.height

    @staticmethod
    def _positive(value):
        if value <= 0:
            raise ValueError(f"must be positive, got {value}")
        return value
--- tests
def test_area():
    """area follows the current size"""
    r = Rectangle(2, 3)
    eq(r.area, 6)
    r.width = 5
    eq(r.area, 15)

def test_constructor():
    """The constructor checks both sizes"""
    raises(ValueError, lambda: Rectangle(0, 1))
    raises(ValueError, lambda: Rectangle(1, -1))

def test_setter():
    """A bad new value is refused and changes nothing"""
    r = Rectangle(2, 3)
    raises(ValueError, lambda: setattr(r, "height", 0))
    eq(r.height, 3)

def test_read_only():
    """area can't be set"""
    raises(AttributeError, lambda: setattr(Rectangle(1, 1), "area", 5))

def test_square():
    """square works on a subclass"""
    class Tile(Rectangle):
        pass
    tile = Tile.square(4)
    eq((type(tile), tile.area), (Tile, 16))
```
