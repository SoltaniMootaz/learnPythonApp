---
id: sequences
title: Lists, tuples and slicing
---

A `list` is a mutable array of any objects. A `tuple` is an immutable one. Use a list for many things of the same kind, and a tuple for a fixed record such as `(latitude, longitude)`.

## Indexes and slices

A negative index counts from the end. A slice `[start:stop:step]` includes `start` and excludes `stop`:

```python run
letters = ["a", "b", "c", "d", "e"]
print(letters[-1], letters[1:3], letters[:2], letters[2:])
print(letters[::2], letters[::-1])
print(letters[2:100], letters[10:])
```

An index that is out of range raises `IndexError`, but a slice never does. It gives you what exists. Slices always make a new list, and they work on strings and tuples too.

Because the end is excluded, `items[:n]` has `n` items, and `items[:n] + items[n:]` is the whole list.

```quiz sequences-slice
What does this print?
--- code
n = [10, 20, 30, 40]
print(n[1:-1], n[4:])
--- options
- [x] `[20, 30] []`
- [ ] `[20, 30, 40] []`
- [ ] An `IndexError`
--- why
`-1` is the last position, and the stop is excluded, so `n[1:-1]` drops the first and last items. `n[4:]` is past the end, and a slice returns an empty list there.
```

## Working with lists

```python run
queue = ["b", "c"]
queue.append("d")         # one item at the end
queue.extend(["e", "f"])  # every item of another list
queue.insert(0, "a")      # slow on a long list
last = queue.pop()
print(queue, last, "c" in queue, queue.index("c"))
```

`x in some_list` checks items one by one. For many lookups, use a set or a dict, which you meet in the next lesson. For a queue, use `collections.deque`, because `pop(0)` moves every other item.

```note js
`arr.at(-1)` is `items[-1]`, `arr.slice(1, 3)` is `items[1:3]`, `arr.includes(x)` is `x in items`, and `arr.length` is `len(items)`. Careful with `arr[-1]`: in JavaScript it is `undefined`. In Python it is the last item, so a calculation that goes below zero can silently return the wrong element.
```

## Sorting

`sorted(items)` returns a new list and `items.sort()` sorts in place. Both take `key`, a function that returns what to sort by. Tuples compare item by item, so a tuple key sorts by several fields:

```python run
people = [("Ada", 36), ("Linus", 21), ("Grace", 36)]
print(sorted(people, key=lambda p: p[1]))
print(sorted(people, key=lambda p: (-p[1], p[0])))
```

The sort is **stable**: items with equal keys keep their order. Numbers sort as numbers, and a list that mixes strings and numbers raises a `TypeError`.

```note js
`[10, 9, 1].sort()` in JavaScript gives `[1, 10, 9]`, because it compares strings. Python sorts numbers correctly. You also give a key instead of a comparison function: `key=lambda p: p.age`, not `(a, b) => a.age - b.age`.
```

## Tuples

The comma makes the tuple, not the brackets. A tuple with one item needs a comma at the end:

```python run
point = 3, 4
single = (5,)
not_a_tuple = (5)
print(point, single, not_a_tuple)
```

```quiz sequences-tuple
What does this print?
--- code
t = ([1], 2)
t[0].append(9)
print(t)
--- options
- [ ] A `TypeError`, because tuples are immutable
- [x] `([1, 9], 2)`
- [ ] `([1], 2)`
--- why
The tuple can't point at a different object, but the list inside it is still mutable. Immutability applies only to the outer object.
```

```exercise chunk
title: Split into pages
Write `chunk(items, size)`. It returns a list of lists, each with at most `size` items, in the original order.

`chunk([1, 2, 3, 4, 5], 2)` is `[[1, 2], [3, 4], [5]]`.
--- starter
def chunk(items, size):
    ...


print(chunk([1, 2, 3, 4, 5], 2))
--- hint
`range(0, len(items), size)` gives the start of each page.
--- hint
A slice past the end is safe, so the last page needs no special case.
--- solution
def chunk(items, size):
    return [items[i : i + size] for i in range(0, len(items), size)]
--- tests
def test_example():
    """The example from the task"""
    eq(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])

def test_exact():
    """No empty page at the end"""
    eq(chunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]])

def test_large_size():
    """A size larger than the list gives one page"""
    eq(chunk(["a"], 10), [["a"]])

def test_empty():
    """An empty list has no pages"""
    eq(chunk([], 3), [])
```

```exercise rotate
title: Rotate a list
Write `rotate(items, k)`. It returns a new list with every item moved `k` places to the right, and items that fall off the end come back at the start. `k` can be negative or larger than the list. Interviewers like this one.

`rotate([1, 2, 3, 4], 1)` is `[4, 1, 2, 3]`.
--- starter
def rotate(items, k):
    ...


print(rotate([1, 2, 3, 4], 1))
--- hint
The result is two slices of the list in the other order.
--- hint
`k % len(items)` brings any `k`, even a negative one, into range. What if the list is empty?
--- hint
With `split = len(items) - k`, the answer is `items[split:] + items[:split]`.
--- solution
def rotate(items, k):
    if not items:
        return []
    split = len(items) - k % len(items)
    return items[split:] + items[:split]
--- tests
def test_example():
    """The example from the task"""
    eq(rotate([1, 2, 3, 4], 1), [4, 1, 2, 3])

def test_zero():
    """k of 0 changes nothing"""
    eq(rotate([1, 2, 3], 0), [1, 2, 3])

def test_large():
    """k larger than the list"""
    eq(rotate([1, 2, 3], 7), [3, 1, 2])

def test_negative():
    """A negative k rotates to the left"""
    eq(rotate([1, 2, 3, 4], -1), [2, 3, 4, 1])

def test_empty():
    """An empty list"""
    eq(rotate([], 3), [])

def test_original():
    """Leaves the original list unchanged"""
    items = [1, 2, 3]
    rotate(items, 1)
    eq(items, [1, 2, 3])
```
