---
id: async-patterns
title: Timeouts, limits and async bugs
---

## Timeouts and cancellation

`asyncio.timeout` cancels what runs inside it and raises `TimeoutError`:

```python run
import asyncio

async def slow():
    try:
        await asyncio.sleep(10)
    finally:
        print("cleaning up")

async def main():
    try:
        async with asyncio.timeout(0.1):
            await slow()
    except TimeoutError:
        print("too slow")

asyncio.run(main())
```

Give every call to the network a timeout. Cancelling works by raising `CancelledError` inside the task, at its `await`. Three rules follow:

- Clean up in `finally` or with `async with`.
- If you catch `CancelledError`, raise it again. Otherwise the task refuses to stop, and timeouts break.
- `except Exception` doesn't catch it, because it inherits from `BaseException`. A bare `except:` does, which is one more reason not to write that.

## Limit the number of calls

A thousand tasks at once can overload a service, or hit a rate limit. A `Semaphore` lets a fixed number through:

```python run
import asyncio

async def main():
    limit = asyncio.Semaphore(2)
    running = 0

    async def call(n):
        nonlocal running
        async with limit:
            running += 1
            print(f"job {n}, running: {running}")
            await asyncio.sleep(0.05)
            running -= 1

    async with asyncio.TaskGroup() as group:
        for n in range(5):
            group.create_task(call(n))

asyncio.run(main())
```

## Queues and workers

With very many jobs, don't create a task for each one. Start a few workers that read from a queue:

```python run
import asyncio

async def worker(name, jobs):
    while True:
        try:
            job = await jobs.get()
        except asyncio.QueueShutDown:
            return
        await asyncio.sleep(0.02)
        print(name, "did", job)

async def main():
    jobs = asyncio.Queue(maxsize=2)          # the producer waits when it is full
    async with asyncio.TaskGroup() as group:
        for name in ("w1", "w2"):
            group.create_task(worker(name, jobs))
        for n in range(4):
            await jobs.put(n)
        jobs.shutdown()                      # workers end when the queue is empty

asyncio.run(main())
```

## The three usual bugs

**1. A blocking call.** `time.sleep`, `requests.get` or a long computation stops the loop, and with it every other request of your server:

```python run
import asyncio
import time

async def heartbeat():
    for _ in range(3):
        print(f"beat {time.perf_counter() - start:.1f}")
        await asyncio.sleep(0.1)

async def bad():
    await asyncio.sleep(0.05)
    time.sleep(0.5)            # nothing else can run now

async def main():
    async with asyncio.TaskGroup() as group:
        group.create_task(heartbeat())
        group.create_task(bad())

start = time.perf_counter()
asyncio.run(main())
```

Use an async library. If there is none, move the call to a thread with `asyncio.to_thread`. Heavy computing belongs in a process pool. This needs threads, so run it on your computer:

```python
# a_thread.py
import asyncio
import time


def blocking(n):
    time.sleep(0.2)
    return n * 2


async def main():
    start = time.perf_counter()
    results = await asyncio.gather(*(asyncio.to_thread(blocking, n) for n in range(3)))
    print(results, f"{time.perf_counter() - start:.1f}s")


asyncio.run(main())
```

`asyncio.run(main(), debug=True)`, or the variable `PYTHONASYNCIODEBUG=1`, reports every step that blocks the loop for more than 0.1 seconds.

**2. A forgotten `await`.** The call returns a coroutine and does nothing. Python warns `coroutine 'save' was never awaited`, but only later. A clue in the output is `<coroutine object ...>`, or an error such as `'coroutine' object is not subscriptable`.

**3. A lost task.** `asyncio.create_task(job())` returns a task, and the loop keeps only a weak reference to it. If you don't store the task, Python can delete it before it ends, and nobody sees its exception. Use a `TaskGroup`. For real background jobs, keep the tasks in a set:

```python run
import asyncio

background = set()

def start(coroutine):
    task = asyncio.create_task(coroutine)
    background.add(task)
    task.add_done_callback(background.discard)
    return task

async def job():
    await asyncio.sleep(0.01)
    print("job done")

async def main():
    start(job())
    await asyncio.sleep(0.05)
    print("still stored:", len(background))

asyncio.run(main())
```

Even without threads, state can change **across an `await`**. "Check, `await`, then act" has the same race as with threads. `asyncio.Lock` closes it.

```note js
`AbortController` is how JavaScript cancels. In Python every task can be cancelled, with `task.cancel()`, and cleanup is an ordinary `finally`. A blocking call has the same effect as `fs.readFileSync` in a Node server. An unhandled rejection is close to a lost task, but Node ends the program, and Python only logs a message.
```

```quiz patterns-blocking
A FastAPI route is `async def` and calls `requests.get(...)`, which takes 2 seconds. What happens to other requests?
--- options
- [ ] They run normally in other threads
- [x] They wait, because the event loop is blocked
- [ ] They fail with a timeout error
--- why
`requests` blocks the thread that the loop runs in. Use `httpx.AsyncClient`, or declare the route with a plain `def`, which FastAPI runs in a thread.
```

```quiz patterns-cancel
What is wrong with `except asyncio.CancelledError: print("stopping")` in a task?
--- options
- [ ] `CancelledError` can't be caught
- [x] The task swallows the cancellation and continues
- [ ] It should be `except Exception`
--- why
Print, and then `raise`. Otherwise code outside, such as a timeout or a `TaskGroup`, believes that the task finished normally.
```

```exercise bounded-map
title: A map with a limit and a timeout
Write `bounded_map(func, items, *, limit, timeout)`. It calls the async function `func` for each item, with at most `limit` calls at the same time. It returns a list of results in the order of `items`. A call that takes longer than `timeout` seconds gives `None`, and the others continue. The time that a call waits for its turn doesn't count.
--- starter
import asyncio


async def bounded_map(func, items, *, limit, timeout):
    return await asyncio.gather(*(func(item) for item in items))


async def double(n):
    await asyncio.sleep(0.01)
    return n * 2

print(asyncio.run(bounded_map(double, [1, 2, 3], limit=2, timeout=1)))
--- hint
Write an inner function `one(item)` that does everything for one item, and create a task for each.
--- hint
Put `async with asyncio.timeout(timeout)` **inside** `async with semaphore`, so that waiting for a turn doesn't count.
--- hint
Catch `TimeoutError` in `one`, and return `None`.
--- solution
import asyncio


async def bounded_map(func, items, *, limit, timeout):
    semaphore = asyncio.Semaphore(limit)

    async def one(item):
        async with semaphore:
            try:
                async with asyncio.timeout(timeout):
                    return await func(item)
            except TimeoutError:
                return None

    async with asyncio.TaskGroup() as group:
        tasks = [group.create_task(one(item)) for item in items]
    return [task.result() for task in tasks]
--- tests
import asyncio as _asyncio

def test_order():
    """Results are in the order of the items"""
    async def work(n):
        await _asyncio.sleep(0.03 / n)
        return n * 2
    eq(_asyncio.run(bounded_map(work, [1, 2, 3], limit=3, timeout=1)), [2, 4, 6])

def test_limit():
    """Never more than limit at once, but as many as allowed"""
    running = most = 0
    async def work(n):
        nonlocal running, most
        running += 1
        most = max(most, running)
        await _asyncio.sleep(0.01)
        running -= 1
    _asyncio.run(bounded_map(work, range(7), limit=3, timeout=1))
    eq(most, 3)

def test_timeout():
    """A slow call gives None"""
    async def work(n):
        await _asyncio.sleep(5 if n == 2 else 0.01)
        return n
    eq(_asyncio.run(bounded_map(work, [1, 2, 3], limit=3, timeout=0.1)), [1, None, 3])

def test_waiting():
    """Waiting for a turn doesn't count as time"""
    async def work(n):
        await _asyncio.sleep(0.08)
        return n
    eq(_asyncio.run(bounded_map(work, [1, 2, 3, 4], limit=1, timeout=0.2)), [1, 2, 3, 4])
```
