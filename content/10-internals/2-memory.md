---
id: memory
title: Memory, garbage and leaks
---

## Reference counting

Every object counts how many references point to it. When the count reaches zero, CPython deletes the object **at once**:

```python run
import weakref

class Photo:
    pass

photo = Photo()
weakref.finalize(photo, print, "deleted")
also = photo
del photo                # removes a name, not the object
print("one name left")
also = None              # the last reference goes away
print("end")
```

`del x` deletes the **name**. The object goes when nobody refers to it any more. This is why a file object is often closed as soon as a function ends. Don't rely on it: PyPy works differently, and a traceback can keep objects alive. Use `with`.

## The garbage collector

Two objects that point to each other never reach zero. A second system, the cyclic garbage collector, looks for such groups from time to time:

```python run
import gc
import weakref

class Node:
    def __init__(self):
        self.other = None

gc.collect()
a, b = Node(), Node()
a.other, b.other = b, a          # a cycle
weakref.finalize(a, print, "collected")
del a, b
print("names are gone, objects are not")
gc.collect()
print("end")
```

It handles only containers, such as lists, dicts and instances, because an `int` or a `str` can't form a cycle. You almost never need to call `gc.collect()`.

## Weak references

A weak reference points to an object and doesn't keep it alive. Use one for a cache or for a link back to a parent:

```python run
from weakref import WeakValueDictionary

class Image:
    def __init__(self, name):
        self.name = name

cache = WeakValueDictionary()
image = Image("cat")
cache["cat"] = image
print("cat" in cache)
del image                        # nobody else uses it
print("cat" in cache)
```

There is also `WeakKeyDictionary`, to attach data to objects that you don't own. Lists, dicts, strings and integers can't have weak references, but your own classes can. With `__slots__`, add `"__weakref__"`.

## What a leak looks like

Python can't lose memory the way C can. A "leak" is a reference that you forgot. The usual places:

- A dict or list at module level that only grows, such as a cache with no limit. Use `lru_cache(maxsize=...)`.
- `@cache` on a **method**. It keeps every `self` for ever.
- Callbacks that are registered and never removed
- A stored exception. Its traceback holds every local variable of every frame.
- A closure or a `lambda` that holds a large object

`tracemalloc` tells you where memory was allocated. Compare two snapshots:

```python run
import tracemalloc

tracemalloc.start()
before = tracemalloc.take_snapshot()

leak = [str(n) * 10 for n in range(20_000)]

after = tracemalloc.take_snapshot()
top = after.compare_to(before, "lineno")[0]
print("line", top.traceback[0].lineno, f"added {top.size_diff / 1e6:.1f} MB")
tracemalloc.stop()
```

## Size of objects

```python run
import sys

print(sys.getsizeof(1), sys.getsizeof(""), sys.getsizeof([]), sys.getsizeof({}))
print(sys.getsizeof(["x" * 1000]))     # only the list, not what is in it

a, b = 256, 256
print(a is b)                          # small integers exist only once
```

Each value is a full object, with a type and a counter. A list of a million floats needs tens of megabytes. A NumPy array, or `array.array("d")`, stores the raw 8 bytes for each. `slots=True` makes your own small objects smaller. That CPython keeps some integers and strings only once is a detail, and one more reason to compare values with `==`.

```note js
JavaScript has only a tracing garbage collector, so you never know when an object goes. CPython deletes most objects at once. `WeakMap` is `WeakKeyDictionary`, `WeakRef` is `weakref.ref`, and `FinalizationRegistry` is `weakref.finalize`.
```

```quiz memory-del
`a = [1]`, then `b = a`, then `del a`. What happens to the list?
--- options
- [ ] It is deleted, and `b` is broken
- [x] Nothing, because `b` still refers to it
- [ ] It is copied to `b`
--- why
`del` removes the name `a` and lowers the count by one. The object goes only when the count is zero.
```

```exercise observers
title: Listeners that don't leak
`Signal` keeps every listener alive for ever. Change it so that a listener object disappears from the signal when nobody else uses it. `send(value)` calls `listener.receive(value)` on each listener that is still alive, in the order they were connected. Connecting the same object twice counts once.
--- starter
class Signal:
    def __init__(self):
        self._listeners = []

    def connect(self, listener):
        self._listeners.append(listener)

    def send(self, value):
        for listener in self._listeners:
            listener.receive(value)
--- hint
`weakref.WeakSet` forgets dead objects, but it has no fixed order.
--- hint
A `WeakKeyDictionary` is a dict, so it keeps the order. Use the listener as the key and anything as the value.
--- hint
Loop over `list(self._listeners)`, because a listener can disappear during the loop.
--- solution
from weakref import WeakKeyDictionary


class Signal:
    def __init__(self):
        self._listeners = WeakKeyDictionary()

    def connect(self, listener):
        self._listeners[listener] = None

    def send(self, value):
        for listener in list(self._listeners):
            listener.receive(value)
--- tests
def _listener(log, name):
    class Listener:
        def receive(self, value):
            log.append((name, value))
    return Listener()

def test_send():
    """Calls the listeners in order"""
    log, signal = [], Signal()
    listeners = [_listener(log, name) for name in "abc"]
    for listener in listeners:
        signal.connect(listener)
    signal.send(1)
    eq(log, [("a", 1), ("b", 1), ("c", 1)])

def test_forgets():
    """Forgets a listener that nobody uses"""
    log, signal = [], Signal()
    keep, drop = _listener(log, "keep"), _listener(log, "drop")
    signal.connect(keep)
    signal.connect(drop)
    del drop
    signal.send(1)
    eq(log, [("keep", 1)])

def test_twice():
    """Connecting twice counts once"""
    log, signal = [], Signal()
    a = _listener(log, "a")
    signal.connect(a)
    signal.connect(a)
    signal.send(1)
    eq(log, [("a", 1)])
```
