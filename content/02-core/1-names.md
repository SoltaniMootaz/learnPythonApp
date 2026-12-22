---
id: names
title: Names, objects and mutability
---

A Python variable is a **name attached to an object**. Assignment never copies anything. It attaches a name. Most surprises that experienced developers have with Python come from this one rule.

```python run
a = [1, 2]
b = a          # a second name for the same list
b.append(3)
print(a)

b = [9]        # attaches b to a new list; a is not affected
print(a, b)
```

`b.append(3)` changes the object, and both names see it. `b = [9]` changes only the name.

## Equal and identical

`==` asks whether two objects have the same **value**. `is` asks whether they are the same **object**.

```python run
x = [1, 2]
y = [1, 2]
z = x
print(x == y, x is y, x is z)
```

Use `is` for `None` and almost nothing else: `if result is None`. Comparing numbers or strings with `is` may appear to work, because Python reuses some small objects, and then fail for other values.

```note js
Python's `==` compares contents, so two lists or dicts with equal contents are equal. JavaScript's `===` on objects behaves like Python's `is`. There is no loose equality: `1 == "1"` is `False`.
```

## Mutable and immutable

| Immutable | Mutable |
| --- | --- |
| `int`, `float`, `bool`, `str`, `bytes`, `tuple`, `frozenset`, `None` | `list`, `dict`, `set`, and most objects you define |

An operation on an immutable object gives you a new object. `+=` shows the difference:

```python run
def extend(items, text):
    items += [4]      # changes the caller's list
    text += "!"       # makes a new string, local to this function

numbers = [1, 2, 3]
word = "hi"
extend(numbers, word)
print(numbers, word)
```

Arguments are passed the same way as assignment: the parameter becomes another name for the caller's object. So a function can change a list you give it. A function should do that or return a new value, not both. Python's own API follows this: `items.sort()` changes the list and returns `None`, while `sorted(items)` returns a new list.

```quiz names-sort
What does this print?
--- code
items = [3, 1, 2]
items = items.sort()
print(items)
--- options
- [ ] `[1, 2, 3]`
- [ ] `[3, 1, 2]`
- [x] `None`
--- why
`sort()` sorts the list in place and returns `None`, and the assignment then throws the list away. Write `items.sort()` alone or `items = sorted(items)`.
```

## Copies

`list(items)`, `items.copy()` and `items[:]` make a **shallow** copy: a new outer list with the same inner objects.

```python run
import copy

grid = [[0, 0], [0, 0]]
shallow = grid.copy()
deep = copy.deepcopy(grid)

grid[0][0] = 7
print(shallow)
print(deep)
```

```quiz names-grid
What does this print?
--- code
row = [0] * 2
grid = [row] * 2
grid[0][0] = 1
print(grid)
--- options
- [ ] `[[1, 0], [0, 0]]`
- [x] `[[1, 0], [1, 0]]`
- [ ] `[[1, 1], [0, 0]]`
--- why
`[row] * 2` repeats a reference to one row, so both rows are the same list. Build separate rows with `[[0] * 2 for _ in range(2)]`.
```

```exercise add-tag
title: Return a new list
Write `add_tag(tags, tag)`. It returns a new list with `tag` added at the end. If the tag is already there, it returns a copy with nothing added. It must never change the list it was given.
--- starter
def add_tag(tags, tag):
    if tag not in tags:
        tags.append(tag)
    return tags


original = ["python"]
print(add_tag(original, "ai"), original)
--- hint
`append` changes the caller's list. What makes a new one?
--- hint
`tags + [tag]` builds a new list. In the other case, return `tags.copy()`.
--- solution
def add_tag(tags, tag):
    if tag in tags:
        return tags.copy()
    return tags + [tag]
--- tests
def test_adds():
    """Adds a new tag at the end"""
    eq(add_tag(["python"], "ai"), ["python", "ai"])

def test_no_duplicate():
    """Doesn't add a tag twice"""
    eq(add_tag(["python", "ai"], "ai"), ["python", "ai"])

def test_original_unchanged():
    """Leaves the original list unchanged"""
    tags = ["python"]
    add_tag(tags, "ai")
    eq(tags, ["python"])

def test_always_new():
    """Returns a new list even when nothing is added"""
    tags = ["ai"]
    result = add_tag(tags, "ai")
    ok(result is not tags, "add_tag returned the same list object that it was given")
```

```exercise make-board
title: Build a board
Write `make_board(rows, columns)`. It returns a list of `rows` lists, each with `columns` copies of `"."`. Changing one cell must change only that cell.
--- starter
def make_board(rows, columns):
    return [["."] * columns] * rows


board = make_board(2, 3)
board[0][0] = "X"
print(board)
--- hint
`["."] * columns` is safe because strings are immutable. The outer `*` is the problem.
--- hint
Use a loop or a list comprehension, so that `["."] * columns` runs once per row.
--- solution
def make_board(rows, columns):
    return [["."] * columns for _ in range(rows)]
--- tests
def test_shape():
    """Has the right shape"""
    eq(make_board(2, 3), [[".", ".", "."], [".", ".", "."]])

def test_independent():
    """Changing one cell changes only that cell"""
    board = make_board(2, 2)
    board[0][0] = "X"
    eq(board, [["X", "."], [".", "."]])

def test_zero():
    """Works with no rows"""
    eq(make_board(0, 5), [])
```
