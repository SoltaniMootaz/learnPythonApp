---
id: performance
title: Measure, then speed up
---

Guesses about slow code are usually wrong. Measure first, change one thing, and measure again.

## timeit, for one small thing

```python run
from timeit import repeat

setup = "words = ['tea'] * 1000"
join = "''.join(words)"
plus = """
text = ''
for word in words:
    text += word
"""
for name, code in (("join", join), ("+=", plus)):
    print(name, f"{min(repeat(code, setup, number=200, repeat=3)) / 200 * 1e6:.1f} µs")
```

Take the **minimum** of several runs. The others contain noise from the rest of your computer. In a terminal: `python -m timeit -s "words = ['tea'] * 1000" "''.join(words)"`. Numbers on this page are slower than on your computer, because Python runs in WebAssembly here.

## cProfile, for a whole program

It counts every call and shows where the time goes:

```python run
import cProfile
import pstats

def is_prime(n):
    return n > 1 and all(n % d for d in range(2, n))

def count(limit):
    return sum(is_prime(n) for n in range(limit))

profiler = cProfile.Profile()
profiler.runcall(count, 400)
pstats.Stats(profiler).sort_stats("cumulative").print_stats(4)
```

- `ncalls` is the number of calls.
- `tottime` is time in the function itself.
- `cumtime` includes the functions that it calls. Start at the top of this column.

In a terminal: `uv run python -m cProfile -s cumulative app.py`. cProfile slows down code with many small calls. A **sampling** profiler looks at the program from time to time and costs almost nothing, so it also works in production. Python 3.15 includes one: `python -m profiling.sampling run app.py`. For older versions, use `py-spy`. For memory, use `tracemalloc` from the last lesson.

## What usually helps, in this order

1. **Do less.** Ask the database for fewer rows. Move work out of the loop. Cache.
2. **A better algorithm or container.** A set and not a list for `in`, a dict index and not a nested loop, `heapq.nlargest` and not a full sort.
3. **Do it together.** One query and not a hundred. Concurrent requests.
4. **Let C do the loop.** `sum`, `sorted`, `"".join`, `Counter` and comprehensions are faster than a loop in Python.
5. **NumPy or native code.**

```python run
from timeit import timeit

def slow(orders, customers):
    return [(o, c) for o in orders for c in customers if c["id"] == o["customer"]]

def fast(orders, customers):
    by_id = {c["id"]: c for c in customers}
    return [(o, by_id[o["customer"]]) for o in orders]

customers = [{"id": n} for n in range(300)]
orders = [{"customer": n % 300} for n in range(300)]
print(slow(orders, customers) == fast(orders, customers))
print(f"slow {timeit(lambda: slow(orders, customers), number=5):.4f}s")
print(f"fast {timeit(lambda: fast(orders, customers), number=5):.4f}s")
```

Small tricks, such as storing a global in a local variable, are worth it only in a loop that the profiler shows to be hot.

## NumPy

NumPy stores numbers of one type in one block of memory and loops in C. You write operations on whole arrays:

```python
# np_demo.py
import numpy as np
from timeit import timeit

values = list(range(1_000_000))
array = np.arange(1_000_000, dtype=np.float64)

print(f"list:  {timeit(lambda: [v * 1.2 + 3 for v in values], number=5):.3f}s")
print(f"numpy: {timeit(lambda: array * 1.2 + 3, number=5):.3f}s")
print(array[array > 999_997], array.mean())
```

Use it for numbers in bulk: vectors, matrices, images, embeddings. Don't loop over a NumPy array in Python, which is slower than over a list. For tables, use Polars or pandas.

## Native code

If one small function is still too slow: **Numba** compiles a function with numbers through a decorator. **Cython** compiles something close to Python to C. **PyO3** with `maturin` lets you write a module in Rust, which is how Pydantic, Polars and uv are built. Each one adds a build step for everybody on the project, so make sure that the profiler agrees.

```note js
`timeit` is like `console.time` with repeats, and `cProfile` is like `node --cpu-prof`. In JavaScript, a hand-written `for` loop is often the fastest way. In Python, a built-in function is.
```

```quiz performance-first
An endpoint is slow. What do you do first?
--- options
- [ ] Rewrite the hot loop in Rust
- [ ] Replace lists with NumPy arrays
- [x] Profile a real request
--- why
You don't know yet what is slow. It is often a query that runs a hundred times, and faster Python code wouldn't change that.
```

```quiz performance-columns
A function has a very small `tottime` and a very large `cumtime`. What does that mean?
--- options
- [x] The time is spent in functions that it calls
- [ ] It is called too often
- [ ] The profiler is wrong
--- why
`tottime` counts only its own body. Go down to the functions that it calls.
```

```exercise speed-up
title: Make it fast
`common(a, b)` returns the values of `a` that are also in `b`, without duplicates, in the order of `a`. It is right, but far too slow for long lists. Make it fast and keep the result the same.
--- starter
def common(a, b):
    result = []
    for value in a:
        if value in b and value not in result:
            result.append(value)
    return result


print(common([3, 1, 3, 2], [2, 3]))
--- hint
Two tests with `in` look through a list. Both can use a set.
--- hint
`dict.fromkeys(a)` removes duplicates and keeps the order.
--- solution
def common(a, b):
    wanted = set(b)
    return [value for value in dict.fromkeys(a) if value in wanted]
--- tests
def test_same():
    """The result is the same as before"""
    eq(common([3, 1, 3, 2], [2, 3]), [3, 2])
    eq(common([], [1]), [])
    eq(common(["b", "a"], ["a", "b"]), ["b", "a"])

def test_fast():
    """Handles 30,000 values quickly"""
    import time
    numbers = list(range(30_000))
    start = time.perf_counter()
    eq(common(numbers, numbers[::-1]) == numbers, True)
    ok(time.perf_counter() - start < 1, "it took more than 1 second")
```
