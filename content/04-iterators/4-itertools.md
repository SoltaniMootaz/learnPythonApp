---
id: itertools
title: itertools
---

`itertools` has fast, lazy building blocks. All of them return iterators, so wrap them in `list()` to look at them.

## Join and cut

```python run
from itertools import batched, chain, count, cycle, islice, pairwise, takewhile

print(list(chain([1, 2], (3,), "ab")))
print(list(chain.from_iterable([[1, 2], [3]])))
print(list(islice(count(10, 5), 3)))            # a slice of an endless iterator
print(list(batched("abcde", 2)))
print(list(pairwise([1, 4, 9, 16])))
print(list(takewhile(lambda n: n < 3, [1, 2, 3, 1])))
print(list(zip("abc", cycle([0, 1]))))
```

- `islice` is how you slice something that isn't a sequence. It accepts no negative numbers.
- `batched(items, n, strict=True)` raises an error when the last batch is short.
- `pairwise` gives neighbours, which is useful for differences: `[b - a for a, b in pairwise(xs)]`.

## groupby

`groupby` groups items that are **next to each other**. To group all equal keys, sort by the same key first:

```python run
from itertools import groupby

words = ["ant", "bee", "ape", "bat"]
first = lambda word: word[0]
print([(k, list(g)) for k, g in groupby(words, key=first)])
print([(k, list(g)) for k, g in groupby(sorted(words, key=first), key=first)])
print([f"{k}{len(list(g))}" for k, g in groupby("aaabcc")])
```

Each group is an iterator that shares its source with `groupby`. When you move to the next group, the previous one is empty, so make a list at once. For grouping without sorting, `defaultdict(list)` is simpler and faster.

## Combinations

```python run
from itertools import combinations, permutations, product

print(list(combinations("abc", 2)))       # order doesn't matter
print(list(permutations("abc", 2))[:4])   # order matters
print(list(product("ab", [0, 1])))        # nested loops
print(len(list(product([0, 1], repeat=3))))
```

`product(range(rows), range(cols))` replaces two nested loops over a grid. Mind the size: 10 items have 3,628,800 permutations.

## accumulate

`accumulate` gives running totals, or a running anything:

```python run
from itertools import accumulate

print(list(accumulate([1, 2, 3, 4])))
print(list(accumulate([1, 2, 3], initial=0)))
print(list(accumulate([3, 1, 4, 1, 5], max)))
```

With `initial=0`, you get prefix sums where `prefix[j] - prefix[i]` is the sum of `items[i:j]`. Many array problems on LeetCode become simple with this.

```note js
JavaScript has a few iterator helpers, such as `take`, `drop` and `flatMap`, and none of the combinations. `chain.from_iterable` is `flat()`, `islice(it, 3)` is `it.take(3)`, and `batched` is lodash's `chunk`.
```

```quiz itertools-groupby
What does this print?
--- code
from itertools import groupby
print(len(list(groupby([1, 1, 2, 1]))))
--- options
- [ ] `2`
- [x] `3`
- [ ] `4`
--- why
The groups are runs of equal neighbours: `1, 1`, then `2`, then `1`. Sort first when you want one group for each value.
```

```exercise run-length
title: Run-length encoding
Write `encode(text)`, which returns a list of `(character, count)` tuples for each run, and `decode(pairs)`, which returns the text again.

`encode("aaab")` is `[("a", 3), ("b", 1)]`.
--- starter
from itertools import groupby


def encode(text):
    ...


def decode(pairs):
    ...


print(encode("aaab"))
--- hint
`len(list(group))` counts a group. A `groupby` group has no `len` of its own.
--- hint
`"a" * 3` is `"aaa"`. Join the parts.
--- solution
from itertools import groupby


def encode(text):
    return [(char, len(list(group))) for char, group in groupby(text)]


def decode(pairs):
    return "".join(char * count for char, count in pairs)
--- tests
def test_encode():
    """Encodes runs"""
    eq(encode("aaab"), [("a", 3), ("b", 1)])

def test_repeat():
    """A character can have two runs"""
    eq(encode("aba"), [("a", 1), ("b", 1), ("a", 1)])

def test_round_trip():
    """decode reverses encode"""
    for text in ("", "x", "aabbbbc  d"):
        eq(decode(encode(text)), text)
```

```exercise range-sums
title: Fast range sums
Write `range_sums(numbers, queries)`. Each query is a pair `(start, stop)`, and its answer is the sum of `numbers[start:stop]`. Return a list of answers. Go through `numbers` only once, whatever the number of queries.
--- starter
from itertools import accumulate


def range_sums(numbers, queries):
    return [sum(numbers[start:stop]) for start, stop in queries]


print(range_sums([1, 2, 3, 4], [(0, 2), (1, 4)]))
--- hint
Build prefix sums with `list(accumulate(numbers, initial=0))`.
--- hint
The sum of `numbers[start:stop]` is `prefix[stop] - prefix[start]`.
--- solution
from itertools import accumulate


def range_sums(numbers, queries):
    prefix = list(accumulate(numbers, initial=0))
    return [prefix[stop] - prefix[start] for start, stop in queries]
--- tests
def test_example():
    """Sums the ranges"""
    eq(range_sums([1, 2, 3, 4], [(0, 2), (1, 4)]), [3, 9])

def test_empty_range():
    """An empty range is 0"""
    eq(range_sums([5, 6], [(1, 1), (0, 2)]), [0, 11])

def test_one_pass():
    """Reads the numbers only once"""
    class Numbers(list):
        reads = 0
        def __iter__(self):
            Numbers.reads += 1
            return super().__iter__()
        def __getitem__(self, key):
            Numbers.reads += 1
            return super().__getitem__(key)
    eq(range_sums(Numbers(range(100)), [(0, 100)] * 50), [4950] * 50)
    ok(Numbers.reads <= 1, f"it read the numbers {Numbers.reads} times")
```
