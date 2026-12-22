---
id: asyncio-basics
title: "asyncio: coroutines, tasks and the event loop"
---

asyncio runs many waiting jobs in **one thread**. FastAPI and all the AI libraries in Part 3 use it, so this subject matters most for what comes next. These examples do run on this page.

```python run
import asyncio

async def brew(name, seconds):
    print("start", name)
    await asyncio.sleep(seconds)      # give control back while waiting
    print("ready", name)
    return name.upper()

async def main():
    result = await brew("tea", 0.1)
    print(result)

asyncio.run(main())
```

- `async def` makes a **coroutine function**. Calling it runs nothing. It returns a coroutine object.
- `await` runs a coroutine and waits for its result. While it waits, the loop can run something else.
- `asyncio.run(main())` starts the event loop, runs `main` to the end and closes the loop. Call it once, at the top of the program.

## The event loop

The loop has a list of tasks that are ready. It runs one until that task reaches an `await` that really has to wait. Then it takes the next one. When nothing is ready, it sleeps until a timer or a socket wakes it.

So a switch can happen **only at an `await`**. Between two of them, your code can't be interrupted, and you need far fewer locks than with threads. The other side of this: code that doesn't await blocks everything.

## Awaiting is not concurrent

Two `await`s in a row run one after the other. To run them at the same time, make **tasks**:

```python run
import asyncio
from time import perf_counter

async def fetch(name):
    await asyncio.sleep(0.2)
    return name

async def main():
    start = perf_counter()
    await fetch("a")
    await fetch("b")
    print(f"one after the other: {perf_counter() - start:.1f}s")

    start = perf_counter()
    async with asyncio.TaskGroup() as group:
        a = group.create_task(fetch("a"))
        b = group.create_task(fetch("b"))
    print(f"together: {perf_counter() - start:.1f}s", a.result(), b.result())

asyncio.run(main())
```

A task starts to run at the next `await` of the current code. You don't have to await it for it to begin. The end of the `async with` block waits for all tasks in the group.

## When a task fails

A `TaskGroup` keeps things tidy. If one task fails, it cancels the others, waits for them, and raises an `ExceptionGroup`:

```python run
import asyncio

async def work(name, seconds, fail=False):
    try:
        await asyncio.sleep(seconds)
        if fail:
            raise ValueError(f"{name} failed")
        print(name, "finished")
    except asyncio.CancelledError:
        print(name, "cancelled")
        raise

async def main():
    try:
        async with asyncio.TaskGroup() as group:
            group.create_task(work("quick", 0.05))
            group.create_task(work("broken", 0.1, fail=True))
            group.create_task(work("slow", 5))
    except* ValueError as errors:
        print("caught", errors.exceptions)

asyncio.run(main())
```

You will also see the older `asyncio.gather(a(), b())`, which returns the results in order. If one fails, it raises that error, but the others **keep running**. Its option `return_exceptions=True` puts errors in the list of results, which is handy when every job may fail by itself.

## Async everything

A normal function can't use `await`. So `async` spreads up through its callers, and you need libraries that support it: `httpx` and not `requests`, `asyncpg` and not `psycopg2`.

- `async with` awaits when it enters and leaves, as in `async with client.stream(...)`.
- `async for` awaits each item, as in streaming the words of an answer.

```python run
import asyncio
from contextlib import asynccontextmanager

async def tokens(text):               # an async generator
    for word in text.split():
        await asyncio.sleep(0.05)
        yield word

@asynccontextmanager
async def connection(name):
    print("open", name)
    try:
        yield name
    finally:
        print("close", name)

async def main():
    async with connection("db"):
        async for word in tokens("hello from python"):
            print(word)
        print([w.upper() async for w in tokens("a b")])

asyncio.run(main())
```

```note js
A big difference from promises: calling an async function in JavaScript **starts** it. In Python nothing happens until you `await` it or make a task. So `const p = f(); await g(); await p` runs both together in JavaScript, and one after the other in Python. `Promise.all` is `TaskGroup` or `gather`. There is no loop until you call `asyncio.run`.
```

```quiz asyncio-order
What does this print?
--- code
import asyncio

async def f():
    print("f", end=" ")

async def main():
    c = f()
    print("main", end=" ")
    await c

asyncio.run(main())
--- options
- [ ] `f main`
- [x] `main f`
- [ ] `main`
--- why
`f()` only creates a coroutine. Its body runs at `await c`.
```

```quiz asyncio-time
Three calls to an API take one second each. `for url in urls: await fetch(url)` takes how long?
--- options
- [ ] About 1 second
- [x] About 3 seconds
- [ ] It depends on the number of cores
--- why
Each `await` finishes before the next call starts. Create tasks to run them together.
```

```exercise fetch-all
title: Fetch at the same time
Write `fetch_all(fetch, urls)`. It calls the async function `fetch(url)` for all URLs **at the same time**, and returns a dict from each URL to its result, in the order of `urls`. If one call fails, the exception group from the `TaskGroup` may go up.
--- starter
import asyncio


async def fetch_all(fetch, urls):
    return {url: await fetch(url) for url in urls}


async def demo(url):
    await asyncio.sleep(0.05)
    return len(url)

print(asyncio.run(fetch_all(demo, ["/a", "/bcd"])))
--- hint
Create the tasks in a dict: `{url: group.create_task(fetch(url)) for url in urls}`.
--- hint
Read the results **after** the `async with` block, when all tasks are done.
--- solution
import asyncio


async def fetch_all(fetch, urls):
    async with asyncio.TaskGroup() as group:
        tasks = {url: group.create_task(fetch(url)) for url in urls}
    return {url: task.result() for url, task in tasks.items()}
--- tests
import asyncio as _asyncio

def test_results():
    """Returns results in the order of the URLs"""
    async def fetch(url):
        await _asyncio.sleep(0.03 if url == "a" else 0.01)
        return url.upper()
    eq(list(_asyncio.run(fetch_all(fetch, ["a", "b"])).items()), [("a", "A"), ("b", "B")])

def test_together():
    """All calls run at the same time"""
    running = most = 0
    async def fetch(url):
        nonlocal running, most
        running += 1
        most = max(most, running)
        await _asyncio.sleep(0.02)
        running -= 1
    _asyncio.run(fetch_all(fetch, range(5)))
    eq(most, 5)

def test_empty():
    """No URLs"""
    async def fetch(url): ...
    eq(_asyncio.run(fetch_all(fetch, [])), {})
```
