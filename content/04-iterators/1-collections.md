---
id: collections
title: Choose the right collection
---

Most slow Python code uses the wrong container. Learn these costs, where `n` is the number of items:

| Operation | `list` | `deque` | `dict` / `set` |
| --- | --- | --- | --- |
| Read by index | O(1) | O(n) in the middle | |
| Add at the end | O(1) | O(1) | O(1) |
| Add or remove at the start | **O(n)** | O(1) | |
| Insert in the middle | O(n) | O(n) | |
| `x in c` | **O(n)** | O(n) | O(1) |
| Remove a value or key | O(n) | O(n) | O(1) |
| Sort | O(n log n) | | |

The list is an array of references, so adding at the end is cheap and adding at the front moves everything. The costs for `dict` and `set` are averages, and they depend on a good hash.

```python run
from timeit import timeit

items = list(range(20_000))
unique = set(items)
print(f"list: {timeit(lambda: 19_999 in items, number=200):.4f}s")
print(f"set:  {timeit(lambda: 19_999 in unique, number=200):.4f}s")
```

A loop that tests `x in some_list` is O(n²). Make a set before the loop.

## Counter

`Counter` is a dict that counts. A missing key gives 0 and isn't added:

```python run
from collections import Counter

votes = Counter("abracadabra")
print(votes.most_common(2), votes["z"], votes.total())
votes.update("zz")
print(votes["z"])

have, need = Counter("aabbc"), Counter("abc")
print(have - need)                # keeps only positive counts
print(have & need, have | need)   # smaller and larger count of each
print(need <= have)               # is everything in need covered?
```

`Counter(a) == Counter(b)` tells you whether two words are anagrams. `need <= have` solves "can I build this from that".

## defaultdict

It calls a function to make the value of a missing key:

```python run
from collections import defaultdict

graph = defaultdict(set)
for a, b in [("x", "y"), ("x", "z"), ("y", "z")]:
    graph[a].add(b)
    graph[b].add(a)
print(sorted(graph["x"]))

print("new" in graph, graph["new"], "new" in graph)
```

The last line shows the trap: reading `graph["new"]` adds the key. Use `in` or `.get()` when you only want to look.

## deque

A `deque` ("deck") is fast at both ends. Use it for queues, breadth-first search and "the last n things":

```python run
from collections import deque

queue = deque(["a", "b"])
queue.append("c")
print(queue.popleft(), queue)

recent = deque(maxlen=3)      # drops the oldest by itself
for n in range(6):
    recent.append(n)
print(recent)

recent.rotate(1)
print(recent)
```

## namedtuple and ChainMap

A `namedtuple` is a tuple with names for its positions. It still unpacks and compares like a tuple. `typing.NamedTuple` is the same with types. For new code, a dataclass (subject 5) is often a better fit.

`ChainMap` looks through several dicts in order, without copying them. It suits settings with defaults:

```python run
from collections import ChainMap, namedtuple

Point = namedtuple("Point", ["x", "y"])
p = Point(3, 4)
print(p, p.x, p._replace(y=0), p == (3, 4))

defaults = {"port": 80, "debug": False}
env = {"port": 8080}
settings = ChainMap(env, defaults)
print(settings["port"], settings["debug"])
settings["debug"] = True      # writes go to the first dict
print(env)
```

```note js
`Counter` and `defaultdict` replace the `map.set(k, (map.get(k) ?? 0) + 1)` pattern. JavaScript has no deque: `array.shift()` has the same cost as `list.pop(0)`. A Python `set` compares by value for tuples and strings, so `{(1, 2)}` contains `(1, 2)`, which a JavaScript `Set` of arrays can't do.
```

```quiz collections-counter
What does this print?
--- code
from collections import Counter
print(list((Counter("aab") - Counter("abb")).elements()))
--- options
- [x] `['a']`
- [ ] `['a', 'b']`
- [ ] `[]`
--- why
Subtraction gives a: 1 and b: -1, and it drops counts that aren't positive. Use the `subtract()` method to keep negative counts.
```

```exercise recent-average
title: Moving average
Write `moving_average(numbers, size)`. It returns a list with the average of the last `size` numbers at each position. At the start, average the numbers that you have so far. Don't add up the whole window again at each step.

`moving_average([2, 4, 6, 8], 2)` is `[2.0, 3.0, 5.0, 7.0]`.
--- starter
def moving_average(numbers, size):
    ...


print(moving_average([2, 4, 6, 8], 2))
--- hint
Keep a running total and a `deque` with the current window.
--- hint
When the window is longer than `size`, take one off with `popleft()` and subtract it from the total.
--- solution
from collections import deque


def moving_average(numbers, size):
    window = deque()
    total = 0
    averages = []
    for number in numbers:
        window.append(number)
        total += number
        if len(window) > size:
            total -= window.popleft()
        averages.append(total / len(window))
    return averages
--- tests
def test_example():
    """The example from the task"""
    eq(moving_average([2, 4, 6, 8], 2), [2.0, 3.0, 5.0, 7.0])

def test_one():
    """A window of 1 gives the numbers back"""
    eq(moving_average([5, 1], 1), [5.0, 1.0])

def test_large():
    """A window larger than the list"""
    eq(moving_average([1, 2, 3], 10), [1.0, 1.5, 2.0])

def test_empty():
    """No numbers"""
    eq(moving_average([], 3), [])

def test_fast():
    """A large window is fast"""
    import time
    start = time.perf_counter()
    eq(len(moving_average(range(50_000), 20_000)), 50_000)
    ok(time.perf_counter() - start < 2, "it took more than 2 seconds; keep a running total")
```
