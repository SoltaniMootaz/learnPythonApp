---
id: threads
title: Threads and how they coordinate
---

Threads can't run on this page. Save each example to a file and run it with `uv run python <file>`. The LeetCode list ends with three thread problems for practice.

## Start and join

```python
# t_start.py
import time
from threading import Thread


def download(name, results):
    time.sleep(0.1)                  # stands for a slow request
    results[name] = len(name)


results = {}
threads = [Thread(target=download, args=(name, results)) for name in ("a", "bb", "ccc")]
for thread in threads:
    thread.start()
for thread in threads:
    thread.join()                    # wait until it is done
print(results)
```

A `Thread` has no return value, and an exception in it is printed but **doesn't reach** the thread that started it. That is why you usually use a pool (next lesson). The program waits for all threads at the end, except those with `daemon=True`. Daemon threads are cut off at exit, even in the middle of a write.

## Lock

A `Lock` lets one thread at a time into a block. Always use it with `with`, so that an exception releases it:

```python
# t_lock.py
from concurrent.futures import ThreadPoolExecutor
from threading import Lock


class Account:
    def __init__(self, balance):
        self.balance = balance
        self._lock = Lock()

    def withdraw(self, amount):
        with self._lock:                     # the check and the change are one step
            if self.balance < amount:
                return False
            self.balance -= amount
            return True


account = Account(100)
with ThreadPoolExecutor(20) as pool:
    done = list(pool.map(account.withdraw, [10] * 50))
print(sum(done), account.balance)            # 10 0
```

- Hold a lock for as short a time as you can, and never during I/O.
- **Deadlock:** one thread holds A and wants B, another holds B and wants A. Always take locks in the same order.
- A thread that takes the same `Lock` twice waits for itself for ever. An `RLock` allows it.

## Event, Semaphore, Condition

| Tool | What it says |
| --- | --- |
| `Event` | "It has happened." Threads `wait()` until someone calls `set()` |
| `Semaphore(n)` | "At most n at a time" |
| `Condition` | "Wake me when this is true" |

```python
# t_sync.py
import time
from threading import Condition, Event, Semaphore, Thread

ready = Event()
limit = Semaphore(2)
log = []


def request(n):
    ready.wait()
    with limit:                       # two at the same time
        log.append(n)
        time.sleep(0.05)


threads = [Thread(target=request, args=(n,)) for n in range(4)]
for thread in threads:
    thread.start()
print("before:", log)
ready.set()                           # all of them go
for thread in threads:
    thread.join()
print("after:", sorted(log))


class Box:
    """Holds one item. put waits while it is full, and take while it is empty."""

    def __init__(self):
        self.item = None
        self.changed = Condition()

    def put(self, item):
        with self.changed:
            self.changed.wait_for(lambda: self.item is None)
            self.item = item
            self.changed.notify_all()

    def take(self):
        with self.changed:
            self.changed.wait_for(lambda: self.item is not None)
            item, self.item = self.item, None
            self.changed.notify_all()
            return item


box = Box()
producer = Thread(target=lambda: [box.put(n) for n in range(1, 4)])
producer.start()
print("taken:", [box.take() for _ in range(3)])
producer.join()
```

A `Condition` contains a lock. `wait_for` releases it while it waits, and takes it again before it returns. Always wait for a **condition in the data**, and not only for a notification.

An `Event` is also a good way to stop a worker: `while not stop.wait(5): poll()` runs every five seconds and ends at once when you call `stop.set()`.

## Queue: share less

The safest design shares no data. Threads pass messages through a `queue.Queue`, which does its own locking:

```python
# t_queue.py
from queue import Queue, ShutDown
from threading import Thread

jobs: Queue[int] = Queue(maxsize=10)      # put() waits when it is full
results: Queue[int] = Queue()


def worker():
    while True:
        try:
            n = jobs.get()
        except ShutDown:
            return
        results.put(n * n)


workers = [Thread(target=worker) for _ in range(3)]
for thread in workers:
    thread.start()
for n in range(5):
    jobs.put(n)
jobs.shutdown()                           # no new jobs; workers finish the rest
for thread in workers:
    thread.join()
print(sorted(results.get() for _ in range(5)))
```

`maxsize` gives you **backpressure**: a fast producer has to wait for slow workers, and the queue can't fill the memory. `Queue.shutdown` is new in 3.13. Older code puts a `None` for each worker as a stop signal.

```note js
None of this has a match in normal JavaScript, where nothing else can run between two lines without an `await`. In Python with threads, any line can be interrupted. `Atomics.wait` on a `SharedArrayBuffer` is the closest thing.
```

```quiz threads-lock
Which part must be inside the lock in "withdraw if there is enough money"?
--- options
- [ ] Only the check
- [ ] Only the subtraction
- [x] The check and the subtraction together
--- why
Between the check and the subtraction, another thread could take the money. Both must be one step that nobody can interrupt.
```

```quiz threads-tool
Fifty threads call a service that allows five requests at a time. What do you use?
--- options
- [ ] `Lock`
- [x] `Semaphore(5)`
- [ ] `Event`
--- why
A semaphore lets a fixed number in. A lock would allow only one, and an event lets everybody through at once.
```

```tasks threads-try
- I ran `t_lock.py`, then removed the lock, added a tiny `sleep` after the check, and saw a wrong balance
- I made a deadlock with two locks on purpose, and fixed it with a fixed order
- I ran `t_queue.py` with `maxsize=1` and printed when `put` waits
```
