---
id: iterators
title: Iterators and generators
---

A `for` loop works on lists, files, dicts and database results because they all follow one small protocol.

- An **iterable** has `__iter__`, which returns an iterator.
- An **iterator** has `__next__`, which returns the next item or raises `StopIteration` at the end. Its `__iter__` returns itself.

```python run
letters = ["a", "b"]
iterator = iter(letters)      # calls letters.__iter__()
print(next(iterator), next(iterator))
print(next(iterator, "end"))  # a default instead of an exception

try:
    next(iterator)
except StopIteration:
    print("a for loop catches this and stops")
```

A list is iterable, but it isn't an iterator. Each `for` loop gets a new iterator from it, so you can loop many times. An iterator remembers its position and is **used up** after one pass. Files, `zip`, `map`, `enumerate` and generators are iterators.

## The protocol by hand

```python run
class Countdown:
    def __init__(self, start):
        self.start = start

    def __iter__(self):
        return CountdownIterator(self.start)

class CountdownIterator:
    def __init__(self, n):
        self.n = n

    def __iter__(self):
        return self

    def __next__(self):
        if self.n == 0:
            raise StopIteration
        self.n -= 1
        return self.n + 1

three = Countdown(3)
print(list(three), sum(three), max(three))
```

Because the state is in a separate object, two loops over the same `Countdown` don't disturb each other. You will rarely write this class, because a generator does the same in a few lines.

## Generator functions

A function that contains `yield` is a generator function. Calling it runs **none** of its code. It returns a generator, and each `next()` runs the body up to the next `yield`, where it pauses with all its variables:

```python run
def countdown(n):
    print("start")
    while n > 0:
        yield n
        n -= 1
    print("done")

gen = countdown(2)
print("nothing has run yet")
print(next(gen))
print(next(gen))
print(next(gen, "end"))

class Countdown:
    def __init__(self, start):
        self.start = start

    def __iter__(self):         # a generator as __iter__ replaces the second class
        yield from range(self.start, 0, -1)

print(list(Countdown(3)))
```

`return` in a generator ends it. This laziness has a trap: a check at the top of a generator, such as `if n < 0: raise ValueError`, only runs when someone asks for the first item, which can be far away from the call.

## yield from

`yield from other` yields every item of another iterable. It makes recursion simple:

```python run
def flatten(items):
    for item in items:
        if isinstance(item, list):
            yield from flatten(item)
        else:
            yield item

print(list(flatten([1, [2, [3, 4]], 5])))
```

## Generator expressions

A comprehension in round brackets is lazy: `(line.strip() for line in file)`. As the only argument of a call, it needs no extra brackets: `sum(len(line) for line in file)`.

```python run
import sys

print(sys.getsizeof([n for n in range(100_000)]), "bytes for the list")
print(sys.getsizeof(n for n in range(100_000)), "bytes for the generator")
print(any(n > 5 for n in range(10**12)))   # stops at the first match
```

## Lazy pipelines

Generators connect like Unix pipes. Each stage pulls one item at a time, so the memory use stays the same for ten lines or ten million:

```python run
import io

LOG = io.StringIO("GET /a 200\nGET /b 500\nPOST /a 500\n")   # or open(path)

def parse(lines):
    for line in lines:
        method, path, status = line.split()
        yield {"method": method, "path": path, "status": int(status)}

def errors(requests):
    return (r for r in requests if r["status"] >= 500)

for request in errors(parse(LOG)):
    print(request["method"], request["path"])
```

Return a generator when callers go through the result once. Return a list when they need `len()`, an index or a second pass. A generator that reads a file works only while the file is open.

```note js
The protocol is close to JavaScript's: `[Symbol.iterator]()` is `__iter__`, and `next()` returns the value itself, not `{ value, done }`. The end is an exception. `function*` has no special mark in Python: a `yield` anywhere in the body makes it a generator. `yield*` is `yield from`.
```

```quiz iterators-exhausted
What does this print?
--- code
evens = (n for n in range(6) if n % 2 == 0)
print(4 in evens, list(evens))
--- options
- [x] `True []`
- [ ] `True [0, 2, 4]`
- [ ] `True [0, 2]`
--- why
`4 in evens` consumes items until it finds 4. That was the last one, so nothing is left for `list`.
```

```quiz iterators-lazy
A generator function starts with `if size < 1: raise ValueError`. When does the error appear?
--- options
- [ ] When you call the function
- [x] When you ask for the first item
- [ ] When the generator is deleted
--- why
Calling a generator function only creates the generator. To check arguments at once, use a normal function that checks and then returns an inner generator.
```

```exercise pages
title: Read every page
An API returns results page by page. `fetch(page)` returns a list, and an empty list after the last page. Write a generator `all_items(fetch)` that yields each item, starting at page 1. It must ask for a page only when it needs it.
--- starter
def all_items(fetch):
    ...


data = {1: ["a", "b"], 2: ["c"]}
print(all_items(lambda page: data.get(page, [])))
--- hint
`itertools.count(1)` gives 1, 2, 3 and so on. A `while` loop is fine too.
--- hint
`while items := fetch(page):` stops at the empty list. Yield the items with `yield from`.
--- solution
def all_items(fetch):
    page = 1
    while items := fetch(page):
        yield from items
        page += 1
--- tests
def _api(pages, calls):
    def fetch(page):
        calls.append(page)
        return pages.get(page, [])
    return fetch

def test_all():
    """Yields the items of every page"""
    eq(list(all_items(_api({1: ["a", "b"], 2: ["c"]}, []))), ["a", "b", "c"])

def test_empty():
    """No pages, no items"""
    eq(list(all_items(_api({}, []))), [])

def test_lazy():
    """Doesn't fetch before the first item, or too far ahead"""
    calls = []
    items = all_items(_api({1: ["a", "b"], 2: ["c"]}, calls))
    eq(calls, [])
    next(items), next(items)
    eq(calls, [1])
```

```exercise tree-walk
title: Walk a tree
A tree node is a tuple `(left, value, right)`, and an empty tree is `None`. Write a generator `in_order(node)` that yields the left side, then the value, then the right side.
--- starter
def in_order(node):
    ...


tree = ((None, 1, None), 2, (None, 3, None))
print(in_order(tree))
--- hint
Unpack the node, then use `yield from in_order(left)`.
--- hint
For an empty tree, a plain `return` ends the generator with no items.
--- solution
def in_order(node):
    if node is None:
        return
    left, value, right = node
    yield from in_order(left)
    yield value
    yield from in_order(right)
--- tests
def test_small():
    """Three nodes"""
    eq(list(in_order(((None, 1, None), 2, (None, 3, None)))), [1, 2, 3])

def test_empty():
    """An empty tree"""
    eq(list(in_order(None)), [])

def test_deep():
    """A deeper tree on one side"""
    eq(list(in_order((((None, "a", None), "b", None), "c", None))), ["a", "b", "c"])

def test_lazy():
    """Is an iterator, not a list"""
    eq(next(in_order((None, 1, None))), 1)
```
