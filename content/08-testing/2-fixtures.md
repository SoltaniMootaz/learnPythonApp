---
id: fixtures
title: Fixtures
---

A fixture prepares something that tests need. A test asks for it by **naming it as a parameter**. pytest looks up the name, runs the fixture and passes the result:

```python
# tests/test_basket.py
import pytest


class Basket:
    def __init__(self):
        self.items = {}

    def add(self, name, price):
        self.items[name] = price

    def total(self):
        return sum(self.items.values())


@pytest.fixture
def basket():
    basket = Basket()
    basket.add("tea", 3)
    return basket


def test_total(basket):
    assert basket.total() == 3


def test_add(basket):
    basket.add("cake", 4)          # a new basket: the test above can't affect it
    assert basket.total() == 7
```

A fixture can use other fixtures in the same way. Each test gets fresh ones, and tests don't depend on their order.

## Cleanup with yield

What comes after `yield` runs when the test is over, also when it failed:

```python
# tests/test_store.py
import sqlite3

import pytest


@pytest.fixture
def db():
    connection = sqlite3.connect(":memory:")
    connection.execute("CREATE TABLE items (name TEXT, price REAL)")
    yield connection
    connection.close()


def test_insert(db):
    db.execute("INSERT INTO items VALUES (?, ?)", ("tea", 2.5))
    assert db.execute("SELECT count(*) FROM items").fetchone() == (1,)
```

## Scope

| Scope | Created once for |
| --- | --- |
| `function` | Each test. This is the default |
| `class`, `module`, `package` | All tests in that class, file or directory |
| `session` | The whole run |

Use `@pytest.fixture(scope="session")` for something slow, such as starting a database. The price is shared state: a test that changes it can break another one. The usual pattern is a session fixture for the engine, and a function fixture that opens a transaction and rolls it back.

A fixture can only use fixtures of the same or a wider scope. A session fixture that asks for `tmp_path` gives a `ScopeMismatch` error.

## conftest.py

Fixtures in `tests/conftest.py` are available to all tests in that directory and below. You don't import them. Put shared fixtures there, and keep the others next to their tests.

`@pytest.fixture(autouse=True)` applies to every test without being asked for. Use it rarely, for example to block network access.

When tests need variations, return a function. This is the **factory** pattern:

```python
# tests/conftest.py
import pytest


@pytest.fixture
def make_user():
    def make(name="Ada", *, admin=False):
        return {"name": name, "admin": admin}

    return make
```

```python
# tests/test_users.py
def test_admin(make_user):
    assert make_user(admin=True)["admin"]
    assert make_user("Bob")["name"] == "Bob"
```

## Built-in fixtures

```python
# tests/test_builtin.py
import logging
import os


def test_files(tmp_path):                      # an empty directory, as a Path
    file = tmp_path / "a.txt"
    file.write_text("hi", encoding="utf-8")
    assert file.read_text(encoding="utf-8") == "hi"


def test_environment(monkeypatch):             # undone after the test
    monkeypatch.setenv("APP_PORT", "9000")
    monkeypatch.setattr(os, "getcwd", lambda: "/fake")
    assert (os.environ["APP_PORT"], os.getcwd()) == ("9000", "/fake")


def test_output(capsys):                       # what was printed
    print("hello")
    assert capsys.readouterr().out == "hello\n"


def test_logs(caplog):                         # what was logged
    logging.getLogger("shop").warning("low stock")
    assert "low stock" in caplog.text
```

`uv run pytest --fixtures` lists all of them. `--setup-show` prints when each fixture starts and ends.

```note js
`beforeEach` and `afterEach` become one fixture with a `yield`, so setup and cleanup stay together. The difference is that nothing runs unless a test asks for it. FastAPI's `Depends` uses the same idea in your application code.
```

```quiz fixtures-yield
A test fails with an exception. Does the code after `yield` in its fixture run?
--- options
- [x] Yes
- [ ] No
- [ ] Only with `scope="session"`
--- why
pytest continues the generator after the test, whether it passed or failed. If the fixture itself fails **before** the `yield`, the code after it doesn't run.
```

```quiz fixtures-scope
Tests pass alone but fail when they run together. Which cause is likely?
--- options
- [ ] A fixture has `function` scope
- [x] A fixture with a wide scope returns an object that a test changes
- [ ] `conftest.py` is missing an import
--- why
A `module` or `session` fixture is shared, so changes leak into later tests. Return something immutable, or make a fresh copy for each test.
```

```tasks fixtures-try
- I wrote a fixture with `yield` and saw its order with `--setup-show`
- I moved a fixture to `conftest.py` and used it in two files
- I tested a function that writes a file with `tmp_path`
```
