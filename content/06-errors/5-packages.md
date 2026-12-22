---
id: packages
title: Modules, packages and command-line tools
---

A **module** is a `.py` file. A **package** is a directory of modules with an `__init__.py`.

```text
shop/
  pyproject.toml
  src/shop/
    __init__.py       runs when anything from shop is imported
    __main__.py       runs with python -m shop
    models.py
    pricing/
      __init__.py
      tax.py
  tests/
```

```python
import shop.models                      # use as shop.models.Order
from shop.models import Order           # absolute: clear everywhere
from .models import Order               # relative: from the same package
from ..models import Order              # relative: one package up
```

## What an import does

1. Python looks in `sys.modules`. If the module is there, it is reused.
2. Otherwise it searches the directories in `sys.path`, creates the module, and **runs the file** from top to bottom.
3. It binds the name in the module that imports.

```python run
import sys
import json

print("json" in sys.modules, json is sys.modules["json"])
import json as again        # runs nothing the second time
print(again is json)
```

A module runs once per process, so it is a natural place for shared constants, and a bad place for slow work. Don't open connections or read files at import time. `from module import name` copies the **reference** at that moment. If the module gives `name` a new value later, you still have the old one.

`__init__.py` can be empty. Use it to offer a short public API, such as `from shop.models import Order`, so that users can write `from shop import Order`. `__all__ = ["Order"]` lists the public names. Avoid `from x import *`.

Without an `__init__.py`, a directory is still importable as a "namespace package". That is meant for packages split over several projects. In your own code, always add the file.

## Circular imports

`orders.py` imports `customers.py`, which imports `orders.py`. The second import finds a module that has run only halfway:

```text
ImportError: cannot import name 'Order' from partially initialized module
'shop.orders' (most likely due to a circular import)
```

Fixes, best first:

1. Move the shared part into a third module.
2. Import the module and not the name: `from shop import orders`, and use `orders.Order` later, inside functions.
3. Import inside the function that needs it.
4. If you need the name only for type hints, import it under `if TYPE_CHECKING:`. Subject 7 shows this.

## argparse

```python run
import argparse

def main(argv=None):
    parser = argparse.ArgumentParser(prog="report", description="Print a sales report.")
    parser.add_argument("file", help="CSV file to read")
    parser.add_argument("-n", "--limit", type=int, default=10, help="rows to show")
    parser.add_argument("--format", choices=["text", "json"], default="text")
    parser.add_argument("-v", "--verbose", action="store_true")
    args = parser.parse_args(argv)
    print(args.file, args.limit, args.format, args.verbose)
    return 0

main(["sales.csv", "-n", "5", "--verbose"])
main(["sales.csv", "--format=json"])
```

`--help` and error messages come for free, and a wrong argument ends the program with code 2. The `argv` parameter lets a test call `main([...])`. In the real program it is `None`, and argparse then reads `sys.argv`.

```python
if __name__ == "__main__":
    raise SystemExit(main())       # the return value becomes the exit code
```

For many subcommands, look at Typer. It builds the parser from type hints, in the same style as FastAPI.

## Build a wheel

A **wheel** is a zip file that `uv` or `pip` can install. An **sdist** holds the source.

```bash
uv build
# Successfully built dist/shop-0.1.0.tar.gz
# Successfully built dist/shop-0.1.0-py3-none-any.whl
uv tool install dist/shop-0.1.0-py3-none-any.whl
shop
```

`py3-none-any` means any Python 3, no compiled code, any system. A package with C or Rust code needs one wheel per platform. The `src/` layout matters here: tests can't import your code by accident from the current directory, so they test the package as it is installed.

```note js
Importing from a file always goes through the package name, never through a path such as `./models.js`. `__init__.py` is like `index.ts`. Everything at the top of a module can be imported, because there is no `export`. ES modules resolve some circular imports with live bindings. `from x import y` in Python doesn't.
```

```quiz packages-once
`config.py` contains `print("loading")`. Three modules import it. How often is "loading" printed in one run?
--- options
- [x] Once
- [ ] Three times
- [ ] Never
--- why
The first import runs the file and stores the module in `sys.modules`. The others get the stored module.
```

```exercise cli
title: A small command-line tool
Write `main(argv)` with `argparse`. It takes one or more numbers, and returns a string.

- By default it returns the sum.
- `--op` is `sum`, `max` or `min`.
- `-r` or `--round` takes an integer, and rounds the result to that many decimals.

`main(["1.25", "2", "--round", "1"])` is `"3.2"`.
--- starter
import argparse


def main(argv):
    parser = argparse.ArgumentParser(prog="calc")
    parser.add_argument("numbers")
    args = parser.parse_args(argv)
    return str(args.numbers)


print(main(["1"]))
--- hint
`nargs="+"` accepts one or more values, and `type=float` converts each of them.
--- hint
A dict of functions chooses the operation: `{"sum": sum, "max": max, "min": min}`. Its keys can be the `choices`.
--- hint
`--round` is stored as `args.round`. Its default is `None`, and 0 is a valid value.
--- solution
import argparse

OPERATIONS = {"sum": sum, "max": max, "min": min}


def main(argv):
    parser = argparse.ArgumentParser(prog="calc")
    parser.add_argument("numbers", nargs="+", type=float)
    parser.add_argument("--op", choices=OPERATIONS, default="sum")
    parser.add_argument("-r", "--round", type=int)
    args = parser.parse_args(argv)
    result = OPERATIONS[args.op](args.numbers)
    if args.round is not None:
        result = round(result, args.round)
    return str(result)
--- tests
def test_sum():
    """Adds by default"""
    eq(main(["1", "2.5"]), "3.5")

def test_op():
    """--op chooses the operation"""
    eq(main(["1", "7", "3", "--op", "max"]), "7.0")
    eq(main(["4", "--op=min"]), "4.0")

def test_round():
    """Rounds, also to 0 decimals"""
    eq(main(["1.25", "2", "--round", "1"]), "3.2")
    eq(main(["1.4", "-r", "0"]), "1.0")

def test_bad():
    """A wrong operation ends the program"""
    import contextlib, io
    with contextlib.redirect_stderr(io.StringIO()):
        raises(SystemExit, lambda: main(["1", "--op", "avg"]))
```

```tasks packages-try
- I split a project into two modules and imported one from the other
- I made a circular import on purpose and fixed it
- `uv build` made a wheel, and I looked inside it with `python -m zipfile -l`
```
