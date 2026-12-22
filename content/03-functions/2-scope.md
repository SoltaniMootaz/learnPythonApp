---
id: scope
title: Scope and closures
---

When you read a name, Python looks in four places, in this order: **L**ocal, **E**nclosing functions, **G**lobal (the module), **B**uilt-in. The first match wins.

```python run
unit = "module"

def outer():
    unit = "outer"
    def inner():
        return unit       # found in the enclosing function
    return inner()

print(outer(), unit, len)
```

Only functions, classes, modules, comprehensions and lambdas make a scope. An `if`, a `for`, a `with` or a `try` doesn't, so a name from inside one is still there afterwards.

## Assignment makes a name local

If a function assigns to a name **anywhere**, that name is local in the **whole** function. This decision is made when the function is compiled, before it runs:

```python run error
count = 0

def increment():
    count = count + 1
    return count

increment()
```

The assignment makes `count` local, so reading it first fails. The error is `UnboundLocalError`. `count += 1` counts as an assignment too. Calling a method, such as `items.append(1)`, doesn't, so it works on a global list with no declaration.

## global and nonlocal

`global` says that a name belongs to the module. `nonlocal` says that it belongs to the nearest enclosing function:

```python run
total = 0

def add(n):
    global total
    total += n

def counter():
    n = 0
    def step():
        nonlocal n
        n += 1
        return n
    return step

add(5)
step = counter()
step()
print(total, step())
```

You need them only to **assign**. Reading works without them. Code that needs `global` is usually better with a class or with a value passed in and returned.

A class body is a scope with a surprise: its methods don't see the names in it. Inside a method, write `self.limit` or `Shop.limit`, not `limit`.

## Closures

A function that uses a name from an enclosing function keeps that **variable** alive after the outer function returns. That is a closure:

```python run
def multiplier(factor):
    def multiply(n):
        return n * factor
    return multiply

double, triple = multiplier(2), multiplier(3)
print(double(5), triple(5))
print(double.__closure__[0].cell_contents)
```

## Late binding in loops

A closure holds the variable, not the value that it had when you made the function. Functions made in a loop therefore all see the last value:

```python run
actions = [lambda: n for n in range(3)]
print([action() for action in actions])

fixed = [lambda n=n: n for n in range(3)]   # the default is evaluated now
print([action() for action in fixed])
```

A default argument captures the value at that moment. `functools.partial(show, n)`, from the next lesson, does it more clearly.

```note js
This is the classic `var` bug. In JavaScript, `let` in a `for` loop makes a new variable for each turn. Python has one variable for the whole loop, so every closure shares it. Python also has no hoisting that gives you `undefined`: using a local name too early is an error.
```

```quiz scope-late
What does this print?
--- code
fs = []
for i in range(3):
    fs.append(lambda x: x * i)
print(fs[0](10))
--- options
- [ ] `0`
- [ ] `10`
- [x] `20`
--- why
All three functions share the variable `i`. When you call one, the loop is over and `i` is 2.
```

```quiz scope-unbound
What does calling `f()` do?

`x = 1`, and then `def f():` with the lines `print(x)` and `x = 2`.
--- options
- [ ] Prints 1
- [ ] Prints 2
- [x] Raises `UnboundLocalError`
--- why
The assignment on the second line makes `x` local in all of `f`, including the line before it.
```

```exercise make-account
title: An account in a closure
Write `make_account(balance)`. It returns two functions, `deposit` and `withdraw`. Each takes an amount and returns the new balance. `withdraw` raises `ValueError`, and changes nothing, when there isn't enough money. Use closures, not a class.
--- starter
def make_account(balance):
    def deposit(amount):
        balance += amount
        return balance

    def withdraw(amount):
        ...

    return deposit, withdraw


deposit, withdraw = make_account(100)
print(deposit(50))
--- hint
Run it and read the error. `balance += amount` makes `balance` local to `deposit`.
--- hint
Both inner functions need `nonlocal balance`.
--- solution
def make_account(balance):
    def deposit(amount):
        nonlocal balance
        balance += amount
        return balance

    def withdraw(amount):
        nonlocal balance
        if amount > balance:
            raise ValueError("not enough money")
        balance -= amount
        return balance

    return deposit, withdraw
--- tests
def test_shared():
    """Both functions use the same balance"""
    deposit, withdraw = make_account(100)
    eq(deposit(50), 150)
    eq(withdraw(30), 120)

def test_separate():
    """Two accounts are separate"""
    first, _ = make_account(0)
    second, _ = make_account(10)
    first(5)
    eq(second(1), 11)

def test_too_much():
    """Too large a withdrawal raises ValueError and changes nothing"""
    deposit, withdraw = make_account(10)
    raises(ValueError, lambda: withdraw(11))
    eq(deposit(0), 10)
```
