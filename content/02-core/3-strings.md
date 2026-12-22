---
id: strings
title: Strings and bytes
---

A `str` is an immutable sequence of Unicode characters. Single and double quotes mean the same thing. Triple quotes span several lines.

## f-strings

```python run
name, score, total = "Ada", 47, 60
print(f"{name}: {score}/{total} = {score / total:.1%}")
print(f"[{name:<8}] [{name:>8}] [{name:^8}] [{score:05}]")
print(f"{total:,} {255:#x} {name!r}")
```

After the colon comes a format spec: alignment and width (`<8`, `>8`, `^8`), decimals (`.2f`), a thousands separator (`,`) or a percentage (`.1%`). `!r` shows the `repr` of a value, with quotes, which is useful in error messages.

```note js
An f-string is a template literal with formatting built in: `${x.toFixed(2)}` becomes `{x:.2f}`, and `padStart(8)` becomes `{x:>8}`. The `f` in front is required. Without it you get the literal text `{x}`.
```

## Methods you will use every day

```python run
line = "  GET /users/42?full=1  200 "
print(line.split())
method, path, status = line.split()
print(path.removeprefix("/users/").partition("?"))
print(status.isdigit(), path.startswith(("/users", "/teams")))
print(" | ".join(["a", "b", "c"]))
```

- `split()` with no argument splits on any run of whitespace and drops empty parts. `split(",")` keeps empty parts.
- `partition(sep)` always returns three parts, so it is safe to unpack.
- `strip(chars)` removes any of those **characters** from both ends. To remove a word, use `removeprefix` or `removesuffix`.
- `join` is a method of the separator, and all items must be strings.

Because strings are immutable, `text += part` in a loop can copy the text again each time. Collect the parts in a list and `join` them once.

```quiz strings-strip
What does this print?
--- code
print("test.txt".strip(".txt"))
--- options
- [ ] `test`
- [x] `es`
- [ ] `test.txt`
--- why
`strip(".txt")` removes any of the characters `.`, `t` and `x` from both ends, including the first and last `t` of "test". Use `removesuffix(".txt")`.
```

Raw strings keep backslashes: `r"\d+"` is what you want for regular expressions and Windows paths. Two strings next to each other join, so `"a" "b"` is `"ab"`. That is handy for long messages, and a nasty bug when you forget a comma in a list.

## Text and bytes

`str` is text and `bytes` is raw data from a file, a socket or an HTTP body. You convert between them explicitly, with an encoding:

```python run
text = "café"
data = text.encode("utf-8")
print(data, len(text), len(data))
print(data.decode("utf-8"))
```

The other encodings you will meet are `latin-1`, which maps every byte to a character and so never fails, and `utf-8-sig`, for files from Excel that start with a hidden mark. `data.decode("utf-8", errors="replace")` puts `�` where bytes are broken. `bytes` is a sequence of integers, so `b"abc"[0]` is `97` and `b"abc"[:1]` is `b"a"`.

A character that you see can be more than one code point, so text that looks equal can differ. Normalize text from outside before you compare it, and use `casefold()` instead of `lower()` to ignore case in every language:

```python run
import unicodedata

one = "caf\u00e9"      # é as one code point
two = "cafe\u0301"     # e followed by an accent
print(one, two, one == two, len(one), len(two))
print(unicodedata.normalize("NFC", two) == one)
print("STRASSE".casefold() == "straße".casefold())
print(ord("é"), chr(233))
```

Adding `str` and `bytes` raises a `TypeError`. Decode when data enters your program, work with `str` inside, and encode when it leaves.

New in Python 3.15: files open as UTF-8 by default on every system. In 3.14, which you use here, write `open(path, encoding="utf-8")` so that your code also works on Windows.

```exercise slugify
title: Make a slug
Write `slugify(title)` for use in a URL. Make it lower case, keep only letters and digits, and put one `-` between words. Every other character separates words.

`slugify("  Hello, World! ")` is `"hello-world"`.
--- starter
def slugify(title):
    ...


print(slugify("  Hello, World! "))
--- hint
Replace each character that isn't a letter or digit with a space. Then you can use `split()`.
--- hint
`char.isalnum()` is true for a letter or a digit.
--- hint
`"".join(c if c.isalnum() else " " for c in title.lower())` does the first step. Then join the words with `"-"`.
--- solution
def slugify(title):
    cleaned = "".join(c if c.isalnum() else " " for c in title.lower())
    return "-".join(cleaned.split())
--- tests
def test_example():
    """The example from the task"""
    eq(slugify("  Hello, World! "), "hello-world")

def test_runs():
    """Several separators in a row make one dash"""
    eq(slugify("Python -- and   AI"), "python-and-ai")

def test_digits():
    """Keeps digits"""
    eq(slugify("Top 10 tips"), "top-10-tips")

def test_accents():
    """Keeps accented letters"""
    eq(slugify("Café Barcelona"), "café-barcelona")

def test_nothing():
    """Only punctuation gives an empty slug"""
    eq(slugify("?!"), "")
```

```exercise parse-query
title: Parse a query string
Write `parse_query(url)`. It returns the query parameters as a dict of strings. A parameter with no `=` gets the value `""`. You don't need to handle repeated names or percent-encoding.

`parse_query("/search?q=tea&page=2&debug")` is `{"q": "tea", "page": "2", "debug": ""}`.
--- starter
def parse_query(url):
    ...


print(parse_query("/search?q=tea&page=2&debug"))
--- hint
`url.partition("?")` gives you the part after the question mark, or `""` when there isn't one.
--- hint
`"".split("&")` is `[""]`, not `[]`. Skip empty parts.
--- hint
For each part, `key, _, value = part.partition("=")` works with or without `=`.
--- solution
def parse_query(url):
    _, _, query = url.partition("?")
    params = {}
    for part in query.split("&"):
        if part:
            key, _, value = part.partition("=")
            params[key] = value
    return params
--- tests
def test_example():
    """The example from the task"""
    eq(parse_query("/search?q=tea&page=2&debug"), {"q": "tea", "page": "2", "debug": ""})

def test_no_query():
    """A URL with no query gives an empty dict"""
    eq(parse_query("/search"), {})

def test_empty_query():
    """A question mark with nothing after it"""
    eq(parse_query("/search?"), {})

def test_equals_in_value():
    """Only the first = separates name and value"""
    eq(parse_query("/x?token=a=b"), {"token": "a=b"})
```

In real code, use `urllib.parse.parse_qs`, which handles encoding and repeated names.
