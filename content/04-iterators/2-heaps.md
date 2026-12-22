---
id: heaps
title: heapq and bisect
---

Two small modules give you a priority queue and a binary search. Both work on ordinary lists.

## heapq

A heap is a list arranged so that the smallest item is always at index 0. Adding an item and removing the smallest both cost O(log n):

```python run
import heapq

heap = [5, 2, 8, 1]
heapq.heapify(heap)           # O(n), in place
heapq.heappush(heap, 0)
print(heap[0])                # look at the smallest
print([heapq.heappop(heap) for _ in range(3)])
print(heap)                   # not a sorted list
```

Change the list only through `heapq` functions. `append` or `sort` with a different order breaks it.

Use tuples to order by priority. When priorities are equal, Python compares the next field. If that field can't be compared, you get a `TypeError`, so put a counter in between:

```python run
import heapq
from itertools import count

order = count()
tasks = []
for priority, task in [(2, {"do": "write"}), (1, {"do": "test"}), (2, {"do": "ship"})]:
    heapq.heappush(tasks, (priority, next(order), task))

while tasks:
    priority, _, task = heapq.heappop(tasks)
    print(priority, task["do"])
```

The counter also keeps tasks with the same priority in the order you added them.

For the **largest** first, 3.14 added `heapify_max`, `heappush_max` and `heappop_max`. In older code, and on LeetCode, you will see negative numbers instead: push `-n`, and negate what you pop.

`heapq.nlargest(k, items, key=...)` and `nsmallest` are the short way to a top k. `heapq.merge(*sorted_lists)` merges sorted inputs lazily.

To keep the k largest of a long stream, keep a **min**-heap of size k. The smallest of the best is on top, and a new item only has to beat that one:

```python run
import heapq

best = []
for n in [4, 9, 1, 7, 8, 3]:
    if len(best) < 3:
        heapq.heappush(best, n)
    else:
        heapq.heappushpop(best, n)
print(sorted(best, reverse=True))
```

This costs O(n log k), and never stores more than k items.

## bisect

`bisect` finds a position in a **sorted** list with a binary search:

```python run
from bisect import bisect_left, bisect_right, insort

ages = [18, 21, 21, 35]
print(bisect_left(ages, 21), bisect_right(ages, 21))
print(bisect_right(ages, 21) - bisect_left(ages, 21), "people are 21")

insort(ages, 30)
print(ages)

people = [("Linus", 21), ("Ada", 36)]
print(bisect_left(people, 30, key=lambda person: person[1]))
```

`bisect_left` returns the position before equal items, and `bisect_right` the one after them. Read them as counts: `bisect_left(a, x)` is how many items are smaller than `x`, and `bisect_right(a, x)` is how many are not larger.

It returns a **position**, not whether the item exists. Check that yourself: `i < len(a) and a[i] == x`. `insort` finds the place in O(log n), but moving the items still costs O(n).

```note js
JavaScript has neither in its standard library, so people write them by hand in interviews. In Python you can import them. Interviewers accept `heapq`. For a binary search they often want to see the loop, so practise both.
```

```quiz heaps-order
You heapify `[3, 1, 2]`. What is always true about the list afterwards?
--- options
- [ ] It is sorted
- [x] The smallest item is at index 0
- [ ] The largest item is at the end
--- why
A heap promises only that each parent isn't larger than its children. That puts the smallest at the front. The rest is only partly ordered.
```

```quiz heaps-bisect
What does this print?
--- code
from bisect import bisect_left
a = [10, 20, 30]
print(bisect_left(a, 25), bisect_left(a, 99))
--- options
- [ ] `-1 -1`
- [ ] `1 2`
- [x] `2 3`
--- why
It returns where the value would go. Two items are smaller than 25 and three are smaller than 99. So the result can equal `len(a)`, and `a[i]` would then fail.
```

```exercise grade
title: Grades from limits
Write `grade(score)` with `bisect`. Below 60 is `"F"`, from 60 `"D"`, from 70 `"C"`, from 80 `"B"`, and from 90 `"A"`. Don't use an `if`.
--- starter
from bisect import bisect_left, bisect_right

LIMITS = [60, 70, 80, 90]


def grade(score):
    return "FDCBA"[bisect_left(LIMITS, score)]


print(grade(59), grade(60), grade(95))
--- hint
Which grade should 60 give, and which one does it give now?
--- hint
You want to count the limits that are less than **or equal to** the score.
--- solution
from bisect import bisect_right

LIMITS = [60, 70, 80, 90]


def grade(score):
    return "FDCBA"[bisect_right(LIMITS, score)]
--- tests
def test_limits():
    """A score on a limit gets the better grade"""
    eq([grade(n) for n in (60, 70, 80, 90)], ["D", "C", "B", "A"])

def test_between():
    """Scores between limits"""
    eq([grade(n) for n in (0, 59, 69, 85, 100)], ["F", "F", "D", "B", "A"])
```

```exercise schedule
title: A task queue
Write a class `TaskQueue` with `add(priority, task)` and `next()`. `next()` removes and returns the task with the **highest** priority number. Tasks with the same priority come out in the order they went in. It returns `None` when the queue is empty. Tasks can be any object, including dicts.

Classes come in subject 5. The starter has all the syntax you need.
--- starter
import heapq
from itertools import count


class TaskQueue:
    def __init__(self):
        self.heap = []
        self.order = count()

    def add(self, priority, task):
        heapq.heappush(self.heap, (priority, task))

    def next(self):
        return heapq.heappop(self.heap)[1]


q = TaskQueue()
q.add(1, "low")
q.add(5, "high")
print(q.next())
--- hint
`heapq` gives the smallest first. Store `-priority`.
--- hint
Put `next(self.order)` between the priority and the task, so that tasks are never compared.
--- solution
import heapq
from itertools import count


class TaskQueue:
    def __init__(self):
        self.heap = []
        self.order = count()

    def add(self, priority, task):
        heapq.heappush(self.heap, (-priority, next(self.order), task))

    def next(self):
        if not self.heap:
            return None
        return heapq.heappop(self.heap)[-1]
--- tests
def test_priority():
    """The highest priority comes first"""
    q = TaskQueue()
    q.add(1, "low")
    q.add(5, "high")
    eq([q.next(), q.next()], ["high", "low"])

def test_ties():
    """Equal priorities keep their order"""
    q = TaskQueue()
    for name in ("z", "a", "m"):
        q.add(1, name)
    eq([q.next(), q.next(), q.next()], ["z", "a", "m"])

def test_dicts():
    """Tasks can be dicts"""
    q = TaskQueue()
    q.add(1, {"id": 1})
    q.add(1, {"id": 2})
    eq(q.next(), {"id": 1})

def test_empty():
    """An empty queue gives None"""
    eq(TaskQueue().next(), None)
```
