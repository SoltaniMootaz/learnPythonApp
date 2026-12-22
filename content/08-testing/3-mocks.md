---
id: mocks
title: Mocks and patching
---

A mock stands in for something slow, random or outside your control: a payment service, the clock, an email server. `unittest.mock` is in the standard library and works with pytest.

```python run
from unittest.mock import Mock

send = Mock(return_value="ok")
print(send("ada@example.com", subject="Hi"))
print(send.call_count, send.call_args)
send.assert_called_once_with("ada@example.com", subject="Hi")

api = Mock()
api.get.side_effect = [TimeoutError("slow"), {"id": 1}]   # one result per call
try:
    api.get("/users")
except TimeoutError as error:
    print("first:", error)
print("second:", api.get("/users"))
```

`return_value` is the result. `side_effect` can be an exception to raise, a list of results, or a function to call instead.

## Always use a spec

A plain `Mock` accepts everything. If you rename a method, the tests still pass while the program is broken. `create_autospec` copies the names **and** the signatures of the real thing:

```python run
from unittest.mock import Mock, create_autospec

class Mailer:
    def send(self, to: str, text: str) -> bool: ...

loose = Mock()
loose.sned("typo")                     # no error at all
print("the typo was not noticed")

mailer = create_autospec(Mailer, instance=True)
mailer.send.return_value = True
for call in (lambda: mailer.sned("typo"), lambda: mailer.send("only one")):
    try:
        call()
    except (AttributeError, TypeError) as error:
        print(type(error).__name__, error)
```

## Pass it in, or patch it

If a function receives what it depends on, a test can pass a mock, or a simple fake. That is the easiest code to test:

```python run
class FakeMailer:
    def __init__(self):
        self.sent = []

    def send(self, to, text):
        self.sent.append((to, text))

def welcome(user, mailer):
    mailer.send(user["email"], f"Hello {user['name']}")

mailer = FakeMailer()
welcome({"name": "Ada", "email": "a@x.io"}, mailer)
print(mailer.sent)
```

When the code imports its dependency, replace it for a while with `patch`. **Patch the name where it is used, not where it is defined.** Suppose `shop/orders.py` says `from shop.mail import send_mail`. That line made a second name, `shop.orders.send_mail`, and this is the one the function uses:

```python
# src/shop/mail.py
def send_mail(to: str, text: str) -> None:
    raise RuntimeError("this would send a real email")
```

```python
# src/shop/orders.py
from shop.mail import send_mail


def place(item: str, email: str) -> str:
    send_mail(email, f"ordered {item}")
    return "done"
```

```python
# tests/test_orders.py
from unittest.mock import patch

from shop.orders import place


def test_sends_mail():
    with patch("shop.orders.send_mail", autospec=True) as send_mail:   # not shop.mail
        assert place("tea", "a@x.io") == "done"
    send_mail.assert_called_once_with("a@x.io", "ordered tea")
```

`patch` also works as a decorator, and `patch.object(obj, "name")` and `patch.dict(os.environ, {...})` cover other cases. pytest's `monkeypatch.setattr` does the same for simple replacements.

## AsyncMock

An `AsyncMock` returns something that you can await:

```python run
import asyncio
from unittest.mock import AsyncMock

async def user_name(client, user_id):
    response = await client.get(f"/users/{user_id}")
    return response["name"]

client = AsyncMock()
client.get.return_value = {"name": "Ada"}
print(asyncio.run(user_name(client, 7)))
client.get.assert_awaited_once_with("/users/7")
```

## Don't mock too much

- Mock at the **edge** of your system: network, time, randomness. Don't mock your own functions, or your tests only repeat how the code is written.
- Don't mock what you don't own in detail. Put a small class of your own around a library, and mock that class. For HTTP, tools such as `respx` or `httpx.MockTransport` fake the responses.
- If a test needs five mocks, the function does too much.

```note js
`vi.fn()` is `Mock()`, `mockResolvedValue` is `AsyncMock(return_value=...)`, and `vi.mock("./mail")` is `patch("shop.orders.send_mail")`. You patch one name in one module, not the whole module for everyone.
```

```quiz mocks-where
`report.py` contains `from datetime import datetime` and calls `datetime.now()`. What do you patch?
--- options
- [ ] `datetime.datetime`
- [x] `report.datetime`
- [ ] `datetime.now`
--- why
The import gave `report` its own name for the class, and the code looks there. Even better: let the function take the current time as a parameter.
```

```quiz mocks-typo
What does this print?
--- code
from unittest.mock import Mock
service = Mock()
service.save_user("Ada")
print(service.svae_user.called)
--- options
- [ ] An `AttributeError`
- [ ] `True`
- [x] `False`
--- why
A plain mock creates any attribute that you ask for, so the typo makes a new mock that nobody has called. With `create_autospec` you would get an `AttributeError`.
```

```exercise test-retry
title: Test a function with mocks
`fetch_user(client, user_id)` calls `client.get("/users/<id>")` and returns the result. When the call raises `TimeoutError`, it tries **once** more. A second `TimeoutError` goes up.

Write `check(fetch_user)`, with mocks for the client. It must pass for the correct version, and raise `AssertionError` for the broken ones.
--- starter
from unittest.mock import Mock


def fetch_user(client, user_id):
    try:
        return client.get(f"/users/{user_id}")
    except TimeoutError:
        return client.get(f"/users/{user_id}")


def check(fetch_user):
    client = Mock()
    client.get.return_value = {"id": 7}
    assert fetch_user(client, 7) == {"id": 7}


check(fetch_user)
print("your tests pass for the correct version")
--- hint
Check the arguments with `client.get.assert_called_once_with("/users/7")`. That also proves that a success isn't repeated.
--- hint
`side_effect = [TimeoutError(), {"id": 7}]` fails once and then works.
--- hint
For two timeouts, check that `TimeoutError` comes out and that `client.get.call_count` is 2. In a broken version, `side_effect = TimeoutError()` never runs out.
--- solution
from unittest.mock import Mock


def check(fetch_user):
    client = Mock()
    client.get.return_value = {"id": 7}
    assert fetch_user(client, 7) == {"id": 7}
    client.get.assert_called_once_with("/users/7")

    client = Mock()
    client.get.side_effect = [TimeoutError(), {"id": 7}]
    try:
        result = fetch_user(client, 7)
    except TimeoutError:
        raise AssertionError("it should try again after a timeout")
    assert result == {"id": 7}

    client = Mock()
    client.get.side_effect = TimeoutError()
    try:
        fetch_user(client, 7)
    except TimeoutError:
        pass
    else:
        raise AssertionError("a second timeout should go up")
    assert client.get.call_count == 2
--- tests
def _good(client, user_id):
    try:
        return client.get(f"/users/{user_id}")
    except TimeoutError:
        return client.get(f"/users/{user_id}")

def _catches(broken):
    try:
        check(broken)
    except AssertionError:
        return
    except Exception as error:
        ok(False, f"your tests should fail with AssertionError, not {error!r}")
    ok(False, "your tests passed for this broken version")

def test_correct():
    """Passes for the correct function"""
    check(_good)

def test_path():
    """Catches a wrong path"""
    _catches(lambda client, user_id: _good(client, f"{user_id}/"))

def test_no_retry():
    """Catches a version that never tries again"""
    _catches(lambda client, user_id: client.get(f"/users/{user_id}"))

def test_too_many():
    """Catches a version that tries three times"""
    def bad(client, user_id):
        for _ in range(2):
            try:
                return client.get(f"/users/{user_id}")
            except TimeoutError:
                pass
        return client.get(f"/users/{user_id}")
    _catches(bad)

def test_swallows():
    """Catches a version that hides the second timeout"""
    def bad(client, user_id):
        try:
            return _good(client, user_id)
        except TimeoutError:
            return None
    _catches(bad)
```
