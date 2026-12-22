---
id: running
title: "The REPL, scripts and python -m"
---

`python` is a program that reads Python code, compiles it to bytecode and runs it. There are four ways to give it code, and the difference matters when imports start to fail.

| Command | What runs |
| --- | --- |
| `uv run python` | An interactive prompt, the **REPL** |
| `uv run python app.py` | One file, as a script |
| `uv run python -m package.module` | A module, found the way `import` finds it |
| `uv run python -c "print(1)"` | The text you pass |

## Versions

A new Python 3 version comes out every October, and each one gets fixes for about five years. In `3.14.2`, 14 is the version that matters: it adds features and can remove old ones. The last number is only fixes. This course uses 3.14 and points out what is new in 3.15.

```bash
uv python list              # versions you have and can install
uv python install 3.15
uv run --python 3.15 python # try another version once
uv python pin 3.15          # change .python-version for this project
```

`requires-python` in `pyproject.toml` says which versions your project supports. uv uses it when it picks dependency versions.

The usual interpreter is **CPython**, written in C. When people say "Python does X", they mostly mean CPython. PyPy is another one, with a mature JIT compiler.

## The REPL

Start it with `uv run python`. It prints the value of every expression, so you don't need `print`:

```text
>>> text = "a,b"
>>> text.split(",")
['a', 'b']
>>> _
['a', 'b']
>>> help(str.split)
>>> dir(text)
```

`_` is the last result. `help(x)` shows the documentation, and `dir(x)` lists the attributes. The Up arrow brings back a whole block, F3 turns on paste mode, and `exit` leaves. `uv run python -i app.py` runs a file and then gives you the prompt with its variables.

What the REPL prints is the `repr` of a value, and `print` uses `str`. That is why quotes appear in one and not in the other:

```python run
text = "tea\n"
print(text)
print(repr(text))
print([text])       # containers show the repr of their items
```

## Scripts

A file runs from top to bottom. There is no required `main` function. `def` and `class` are statements too: they run, and they create a name.

```python run
print(__name__)

def greet():
    return "hello"

print(greet())
```

`__name__` is `"__main__"` in the file you start, and the module's own name in a file you import. So this block runs only when the file is started, and not when it is imported:

```python
if __name__ == "__main__":
    main()
```

Without it, a test that imports your file would also run your program.

```quiz running-name
`tools.py` contains only `print(__name__)`. Another file runs `import tools`. What is printed?
--- options
- [ ] `__main__`
- [x] `tools`
- [ ] Nothing, because imported code doesn't run
--- why
Importing a module runs its whole file once. Its `__name__` is the name it was imported by. Only the file that you start has `__main__`.
```

## Why python -m exists

The two commands differ in the first entry of `sys.path`, the list of places where `import` looks:

- `python src/shop/report.py` puts **the script's directory** first. The file is not part of any package, so `from . import prices` fails.
- `python -m shop.report` puts **the current directory** first, and runs the file as a member of its package. Relative imports work.

```text
$ uv run python src/shop/report.py
ImportError: attempted relative import with no known parent package

$ uv run python -m shop.report
total: 12.50
```

Many tools have a module form, which guarantees that the tool runs in the interpreter you name: `python -m pytest`, `python -m http.server 8000`, `python -m json.tool data.json`, `python -m timeit "sum(range(100))"`. To make `python -m shop` work, add a file `src/shop/__main__.py`.

A trap: a script with the same name as a library hides it. If you call your file `random.py` or `json.py`, then `import random` in that directory finds yours.

```note js
`python -m tool` is close to `npx tool`, but it runs a module that is already installed. `if __name__ == "__main__"` is `if (import.meta.main)` in Node and Deno. The REPL works like the `node` prompt.
```

```quiz running-m
`src/shop/report.py` starts with `from .prices import load`. Which command runs it?
--- options
- [ ] `uv run python src/shop/report.py`
- [x] `uv run python -m shop.report`
- [ ] `uv run python -m src/shop/report.py`
--- why
A relative import needs a parent package. `-m` takes a dotted module name and runs it inside its package. Running the file by its path gives it no package.
```

```tasks running-try
- I opened the REPL and used `_` and `help(str.split)`
- I ran `uv run python -m wordcount` and read the error about `__main__`
- I added `src/wordcount/__main__.py` with `from wordcount import main` and `main()`, and ran it again
```
