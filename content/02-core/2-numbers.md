---
id: numbers
title: Numbers, booleans and truthiness
---

## Numbers

`int` has no maximum size. `float` is a 64-bit floating-point number. `/` always gives a float, and `//` rounds **down**, not towards zero:

```python run
print(7 / 2, 7 // 2, -7 // 2)
print(7 % 3, -7 % 3)
print(2 ** 100)
print(divmod(125, 60))
```

`%` takes the sign of the right-hand side, so `n % 7` is always between 0 and 6, even for a negative `n`. That makes wrapping around a list or a clock easy.

```note js
`-7 % 3` is `-1` in JavaScript and `2` in Python. Integers are exact at any size, so you don't need `BigInt`. `1 / 0` raises `ZeroDivisionError` and doesn't return `Infinity`.
```

Floats have the usual binary rounding, so compare them with `math.isclose`. For money, use `decimal.Decimal` or count whole cents.

```python run
import math
from decimal import Decimal

print(0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3))
print(Decimal("0.10") + Decimal("0.20"))
print(round(2.5), round(3.5), f"{1234567.891:,.2f}")
```

`round(2.5)` is 2: Python rounds a tie to the even neighbour, which avoids a bias when you add up many rounded numbers.

Build a `Decimal` from a string. `Decimal(0.1)` copies the float's error. To round money the way people expect, name the rule:

```python run
from decimal import Decimal, ROUND_HALF_UP

print(Decimal(0.1))
price = Decimal("2.675")
print(price.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
print(int(-7.9), -7.9 // 1, int("ff", 16), 1_000_000)
print(isinstance(True, int), True + True)
```

`int()` cuts towards zero, while `//` rounds down. `bool` is a subclass of `int`, so `True` counts as 1. `float("nan")` isn't equal to anything, itself included: test it with `math.isnan`.

## Truthiness

These are false in an `if`: `None`, `False`, `0`, `0.0`, `""`, `[]`, `{}`, `()` and `set()`. In general, zero and **empty containers** are false. Everything else is true unless its class says otherwise.

```python run
items = []
if not items:
    print("nothing to do")
```

`if not items` is the normal way to test for an empty list. Be careful when 0 or an empty string is a valid value. Then ask the exact question: `if price is None`.

```note js
Empty lists and dicts are **false** in Python. In JavaScript, `[]` and `{}` are true.
```

## and, or, not

`and` and `or` return one of their operands, not always a `bool`:

```python run
print("" or "anonymous")
print(0 or None)
print([] and [][0])     # stops early, so there is no IndexError
```

Comparisons can be chained, and each middle value is evaluated once:

```python run
age = 34
print(18 <= age < 65)
```

The conditional expression puts the common value first: `label = "adult" if age >= 18 else "minor"`.

```quiz numbers-or
A discount of 0 is valid. What does this print?
--- code
def price(discount=None):
    discount = discount or 10
    return 100 - discount

print(price(0))
--- options
- [ ] `100`
- [x] `90`
- [ ] `None`
--- why
`0 or 10` is `10`, because 0 is false. The function treats "no discount" as "not given". Use `if discount is None: discount = 10`.
```

```quiz numbers-floor
What does this print?
--- code
print(-5 // 2, -5 % 2)
--- options
- [ ] `-2 -1`
- [x] `-3 1`
- [ ] `-2 1`
--- why
`//` rounds down to -3. The remainder is what is left: -5 - (-3 × 2) = 1.
```

```exercise format-duration
title: Format a duration
Write `format_duration(seconds)` for a whole number of seconds. It returns `"h:mm:ss"`, or `"m:ss"` when it is less than an hour.

`format_duration(3725)` is `"1:02:05"` and `format_duration(65)` is `"1:05"`.
--- starter
def format_duration(seconds):
    ...


print(format_duration(3725))
--- hint
`divmod(seconds, 60)` gives the minutes and the remaining seconds at once.
--- hint
`f"{value:02}"` pads a number with zeros to two digits.
--- solution
def format_duration(seconds):
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    if hours:
        return f"{hours}:{minutes:02}:{seconds:02}"
    return f"{minutes}:{seconds:02}"
--- tests
def test_hours():
    """Hours, minutes and seconds"""
    eq(format_duration(3725), "1:02:05")

def test_minutes():
    """Less than an hour"""
    eq(format_duration(65), "1:05")

def test_zero():
    """Zero seconds"""
    eq(format_duration(0), "0:00")

def test_exact_hour():
    """Exactly one hour"""
    eq(format_duration(3600), "1:00:00")

def test_long():
    """More than a day stays in hours"""
    eq(format_duration(90061), "25:01:01")
```

```exercise first-set
title: The first value that was set
Write `first_set(a, b, default)`. It returns the first of `a` and `b` that is not `None`, and otherwise `default`. Values such as `0` and `""` count as set.
--- starter
def first_set(a, b, default):
    return a or b or default


print(first_set(None, 0, 10))
--- hint
`or` skips every false value, and you want to skip only `None`.
--- solution
def first_set(a, b, default):
    if a is not None:
        return a
    if b is not None:
        return b
    return default
--- tests
def test_first():
    """Returns the first value when it is set"""
    eq(first_set(1, 2, 3), 1)

def test_zero():
    """0 counts as set"""
    eq(first_set(None, 0, 10), 0)

def test_empty_string():
    """An empty string counts as set"""
    eq(first_set("", "x", "y"), "")

def test_default():
    """Falls back to the default"""
    eq(first_set(None, None, "d"), "d")
```
