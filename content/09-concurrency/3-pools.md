---
id: pools
title: Pools, processes and shared memory
---

`concurrent.futures` gives threads and processes the same simple interface. Use it before you create threads by hand.

## A thread pool

```python
# p_threads.py
import time
from concurrent.futures import ThreadPoolExecutor, as_completed


def fetch(n):
    time.sleep(0.1 * n)
    if n == 2:
        raise ConnectionError(f"page {n} failed")
    return f"page {n}"


with ThreadPoolExecutor(max_workers=8) as pool:
    print(list(pool.map(fetch, [3, 1])))             # results in the order of the input

    futures = {pool.submit(fetch, n): n for n in (3, 2, 1)}
    for future in as_completed(futures):             # as soon as each one is done
        try:
            print(future.result())
        except ConnectionError as error:
            print("error:", error)
```

- `submit` returns a **future**, an object for a result that will come. `future.result(timeout=5)` waits for it, and raises the exception of the function if there was one.
- `map` is shorter, but the first exception ends the loop. Use `submit` when some calls may fail.
- If you never call `result()`, you never see the exception.
- At the end of the `with` block, the pool waits for all work.

## A process pool

Each process has its own interpreter and its own GIL, so Python code really runs in parallel:

```python
# p_processes.py
import os
from concurrent.futures import ProcessPoolExecutor


def count_primes(limit):
    return sum(all(n % d for d in range(2, int(n**0.5) + 1)) for n in range(2, limit))


if __name__ == "__main__":                    # required
    limits = [20_000, 30_000, 40_000, 50_000]
    with ProcessPoolExecutor() as pool:
        for limit, count in zip(limits, pool.map(count_primes, limits)):
            print(limit, count)
    print("cores:", os.process_cpu_count())
```

The `if __name__ == "__main__"` line isn't optional. A new process **imports your file again**, and without the check it would start more processes. Since 3.14 this is true on Linux as well, where the default start method changed from `fork` to `forkserver`.

## Pickling

Arguments and results travel between processes as bytes, through `pickle`. Two things follow:

- **Not everything can travel.** Lambdas, functions inside functions, open files, sockets and locks can't be pickled. Use functions at the top level of a module.
- **Copying costs time.** If the function takes a microsecond, sending the arguments costs much more. Give each process a large piece of work, or use `pool.map(f, items, chunksize=1000)`.

```python run
import pickle

def top_level(n):
    return n + 1

print(pickle.loads(pickle.dumps({"a": [1, 2]})))
try:
    pickle.dumps(lambda n: n + 1)
except (pickle.PicklingError, AttributeError) as error:
    print(type(error).__name__)
```

A changed list in a child process stays there. The parent has its own copy.

## Shared memory

For large arrays, processes can use the same block of memory without a copy:

```python
# p_shared.py
from multiprocessing import Process
from multiprocessing.shared_memory import SharedMemory


def double(name, size):
    memory = SharedMemory(name=name)
    for i in range(size):
        memory.buf[i] *= 2
    memory.close()


if __name__ == "__main__":
    memory = SharedMemory(create=True, size=4)
    memory.buf[:4] = bytes([1, 2, 3, 4])
    process = Process(target=double, args=(memory.name, 4))
    process.start()
    process.join()
    print(list(memory.buf[:4]))
    memory.close()                 # every process closes it
    memory.unlink()                # one process deletes it
```

It holds raw bytes and has no lock of its own. In practice, people use it through NumPy.

## Interpreters: something in between

Python 3.14 added `InterpreterPoolExecutor`, with the same interface. It runs several isolated interpreters **inside one process**, each with its own GIL. They start faster than processes and share nothing by default. Some libraries in C don't support them yet.

```python
# p_interpreters.py
from concurrent.futures import InterpreterPoolExecutor


def square(n):
    return n * n


if __name__ == "__main__":
    with InterpreterPoolExecutor() as pool:
        print(list(pool.map(square, range(5))))
```

```quiz pools-slow
You square ten million numbers with `ProcessPoolExecutor().map(square, numbers)`, and it is slower than a loop. Why?
--- options
- [ ] The GIL allows only one process at a time
- [x] Sending each number costs more than squaring it
- [ ] Process pools are only for I/O
--- why
Each argument and each result is pickled and sent. Send large chunks, or use NumPy, which does this without any extra process.
```

```quiz pools-lost
A task that you gave to `pool.submit(work)` raised an exception, but you saw nothing. Why?
--- options
- [x] The exception is stored in the future until you call `result()`
- [ ] Thread pools ignore exceptions for ever
- [ ] The pool ran the task again
--- why
The future keeps it. Call `result()` or `exception()` on every future.
```

```tasks pools-try
- I ran `p_processes.py` and compared it with a plain loop
- I replaced `ProcessPoolExecutor` with `ThreadPoolExecutor` in it and explained the time
- I tried to send a lambda to a process pool and read the error
```
