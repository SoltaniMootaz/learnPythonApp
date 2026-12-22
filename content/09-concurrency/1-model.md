---
id: concurrency-model
title: The GIL, and which tool to choose
---

Concurrency in Python starts with one question: what is the program waiting for?

- **Limited by I/O:** it waits for the network, a disk or a database. The processor is idle. Do other work during the wait.
- **Limited by the CPU:** it computes. Waiting better doesn't help. You need more cores, or less work.

| | Threads | asyncio | Processes |
| --- | --- | --- | --- |
| Good for | I/O with normal, blocking libraries | Very many connections | Heavy Python computing |
| Uses several cores for Python code | No, not in the standard build | No | Yes |
| Shares memory | Yes | Yes | No, data is copied |
| Cost of one more | Some memory, up to hundreds | Tiny, up to many thousands | Large, about one per core |
| Switches | At any moment | Only at `await` | The system decides |
| Main danger | Race conditions | One blocking call stops everything | Slow start, copying data |

## The GIL

In the standard build of CPython, a thread must hold the **global interpreter lock** to run Python bytecode. Only one thread runs Python code at any moment. Threads still help with I/O, because Python releases the lock while a thread waits for a socket, a file or `sleep`. Libraries in C, such as NumPy, `zlib` and `hashlib`, also release it during long work.

Save this as `gil.py` and run it with `uv run python gil.py`:

```python
# gil.py
import time
from threading import Thread


def compute():
    sum(n * n for n in range(5_000_000))


def wait():
    time.sleep(0.5)


def measure(work, threads):
    start = time.perf_counter()
    workers = [Thread(target=work) for _ in range(threads)]
    for worker in workers:
        worker.start()
    for worker in workers:
        worker.join()
    return time.perf_counter() - start


if __name__ == "__main__":
    for work in (compute, wait):
        print(f"{work.__name__}: 1 thread {measure(work, 1):.2f}s, 4 threads {measure(work, 4):.2f}s")
```

Four computing threads take several times as long as one, because they take turns. On four free cores, they could finish in the time of one. Four waiting threads take the same time as one.

## What the GIL protects

It protects the **interpreter**: reference counts and the inside of lists and dicts. It does **not** protect your logic. Python can switch threads between any two bytecode instructions, and `counter += 1` is several of them: read, add, write.

```python run
import dis

def increment(state):
    state["n"] += 1

print([i.opname for i in dis.get_instructions(increment) if i.opname.startswith(("BINARY", "STORE"))])
```

If two threads both read 5, both write 6, and one update is lost. A single `list.append` or `dict[key] = value` is safe. "Check, then act" is not: another thread can run between the check and the action. Use a lock, or don't share.

## The build without the GIL

Since 3.14, a **free-threaded** build of CPython is officially supported, as an option. It has no GIL, so threads run Python code on several cores.

```bash
uv python install 3.14t
uv run --python 3.14t python gil.py
```

In that build, single-threaded code runs roughly 5 to 10% slower, according to Python's release notes. A library in C that isn't ready for it can turn the GIL back on when you import it. Race conditions that were rare become common, so correct locks matter more. The standard build with the GIL is still the default in 3.15. `sys._is_gil_enabled()` tells you which one you have.

```note js
Node runs your code in one thread with an event loop, which is what asyncio does. The difference is that Python starts without a loop: you start one with `asyncio.run`. A `worker_thread` in Node shares nothing by default, like a Python **process**. Python threads share all objects, which JavaScript never allows.
```

```quiz gil-choice
You must download 200 files with a library that has only blocking calls. What is the simplest good choice?
--- options
- [x] A thread pool
- [ ] A process pool
- [ ] `asyncio`, calling the library directly in coroutines
--- why
The work is waiting, and threads release the GIL while they wait. Blocking calls inside coroutines would stop the event loop, so nothing would run at the same time.
```

```quiz gil-safe
Does the GIL make `if key not in cache: cache[key] = load(key)` safe with several threads?
--- options
- [ ] Yes, only one thread runs at a time
- [x] No, another thread can run between the check and the assignment
- [ ] Yes, because dicts are thread-safe
--- why
Each dict operation is safe by itself, but the two together aren't one step. Two threads can both find the key missing and both call `load`.
```
