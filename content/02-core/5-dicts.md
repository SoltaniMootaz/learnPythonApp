---
id: dicts
title: Dicts and sets
---

A `dict` maps keys to values and keeps the order in which keys were added. A `set` is a collection of unique items with no order. Both look things up by hash, so `x in d` takes about the same time for ten items or ten million.

## Reading a dict

```python run
user = {"name": "Ada", "langs": ["python"]}
print(user["name"])
print(user.get("email"), user.get("email", "unknown"))
print("email" in user)

for key, value in user.items():
    print(key, value)
```

`d[key]` raises `KeyError` when the key is missing. `d.get(key)` returns `None` or your default. Choose on purpose: use `d[key]` when a missing key is a bug, so that you find out at once.

```note js
Dicts are not objects. `user.name` doesn't work, only `user["name"]`. A dict is closest to `Map`: keys can be numbers or tuples, and `1` and `"1"` are different keys. Looping over a dict gives its keys.
```

## Grouping and counting

These two patterns appear in most interview problems. Here they are by hand, and then with `collections`:

```python run
from collections import Counter, defaultdict

words = ["tea", "cake", "tart", "tea"]

counts = {}
groups = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
    groups.setdefault(word[0], []).append(word)
print(counts, groups)

print(Counter(words).most_common(1))
by_letter = defaultdict(list)
for word in words:
    by_letter[word[0]].append(word)
print(dict(by_letter))
```

A `defaultdict` creates the missing value the first time you read a key, even if you only look at it.

## What can be a key

Keys and set items must be **hashable**. A hash must never change while the object is in the dict, so in practice that means immutable: strings, numbers, and tuples of those. For a set as a key, use `frozenset`. Python 3.15 adds `frozendict`. A list can't be a key. Use a tuple:

```python run
visits = {("Barcelona", 2026): 3}
print(visits[("Barcelona", 2026)])

try:
    visits[["Barcelona", 2026]]
except TypeError as error:
    print(error)
```

```quiz dicts-keys
What does this print?
--- code
d = {1: "a", True: "b", 1.0: "c"}
print(len(d))
--- options
- [x] `1`
- [ ] `2`
- [ ] `3`
--- why
`1 == True == 1.0`, and equal values have equal hashes, so they are the same key. The dict ends up as `{1: "c"}`: it keeps the first key and the last value.
```

## Sets

```python run
have = {"python", "sql"}
need = {"python", "fastapi"}
print(need - have, need & have, sorted(need | have))
print(need <= have)
```

`{}` is an empty **dict**. Write `set()` for an empty set. To remove duplicates and keep the order, use `list(dict.fromkeys(items))`.

## Merging and changing

`a | b` makes a new dict, and the right side wins. `a |= b` or `a.update(b)` changes `a`. `{**a, **b}` is the older way to write `a | b`. The merge is shallow: a nested dict on the right replaces the one on the left. Two dicts are equal when they have the same items, in any order.

You can't add or remove keys while you loop over a dict: Python raises a `RuntimeError`. Loop over `list(d)`, or build a new dict.

```quiz dicts-loop
You want to drop the `None` values from the dict `d`. Which line does that safely?
--- options
- [ ] `for k in d: if d[k] is None: del d[k]`
- [x] `d = {k: v for k, v in d.items() if v is not None}`
- [ ] `d.remove(None)`
--- why
The first deletes keys during the loop, which raises a `RuntimeError`. Dicts have no `remove` method. A dict comprehension builds a new dict with the items you want.
```

```exercise group-by
title: Group anagrams
Write `group_anagrams(words)`. It returns a list of groups. Words with the same letters go in the same group. Keep the words, and the groups, in the order they first appear.

`group_anagrams(["eat", "tan", "tea"])` is `[["eat", "tea"], ["tan"]]`.
--- starter
def group_anagrams(words):
    ...


print(group_anagrams(["eat", "tan", "tea"]))
--- hint
Two anagrams have the same letters when you sort them. Use that as a dict key.
--- hint
`sorted(word)` returns a list, which can't be a key. `"".join(sorted(word))` or `tuple(sorted(word))` can.
--- hint
`groups.setdefault(key, []).append(word)` in a loop, then `list(groups.values())`. Dicts keep their order.
--- solution
def group_anagrams(words):
    groups = {}
    for word in words:
        groups.setdefault("".join(sorted(word)), []).append(word)
    return list(groups.values())
--- tests
def test_example():
    """The example from the task"""
    eq(group_anagrams(["eat", "tan", "tea"]), [["eat", "tea"], ["tan"]])

def test_order():
    """Keeps the order in which groups appear"""
    eq(group_anagrams(["b", "ab", "a", "ba"]), [["b"], ["ab", "ba"], ["a"]])

def test_repeated_letters():
    """Counts repeated letters"""
    eq(group_anagrams(["aab", "ab"]), [["aab"], ["ab"]])

def test_empty():
    """No words, no groups"""
    eq(group_anagrams([]), [])
```

```exercise two-sum
title: Two numbers that add up
Write `two_sum(numbers, target)`. It returns a tuple with the indexes of two different items that add up to `target`, the smaller index first, or `None`. At most one pair fits. Look at each number only once.

`two_sum([2, 7, 11, 15], 9)` is `(0, 1)`.
--- starter
def two_sum(numbers, target):
    ...


print(two_sum([2, 7, 11, 15], 9))
--- hint
For each number, you know the exact partner that you need: `target - number`.
--- hint
Keep a dict from each number you have seen to its index. Check it before you add the current number.
--- solution
def two_sum(numbers, target):
    seen = {}
    for index, number in enumerate(numbers):
        if target - number in seen:
            return seen[target - number], index
        seen[number] = index
    return None
--- tests
def test_example():
    """The example from the task"""
    eq(two_sum([2, 7, 11, 15], 9), (0, 1))

def test_same_number_twice():
    """Two equal numbers can be a pair"""
    eq(two_sum([3, 3], 6), (0, 1))

def test_not_itself():
    """A number can't pair with itself"""
    eq(two_sum([3, 1], 6), None)

def test_negative():
    """Works with negative numbers"""
    eq(two_sum([5, -2, 9, 4], 2), (1, 3))

def test_fast():
    """Handles 20,000 numbers quickly"""
    import time
    numbers = list(range(20_000))
    start = time.perf_counter()
    eq(two_sum(numbers, 39_997), (19_998, 19_999))
    ok(time.perf_counter() - start < 2, "it took more than 2 seconds; avoid a loop inside a loop")
```
