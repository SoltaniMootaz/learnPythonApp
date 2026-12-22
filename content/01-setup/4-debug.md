---
id: debug
title: Read a traceback and debug
---

Read a Python traceback **from the bottom up**. The last line says what went wrong. The frame just above it says where, and the frames above that say how the program got there. This is the reverse of most languages, which print the newest call first.

Run this one:

```python run error
def parse_price(text):
    return float(text)

def total(lines):
    return sum(parse_price(line.split(",")[1]) for line in lines)

print(total(["tea,2.50", "cake,free"]))
```

The last line is `ValueError: could not convert string to float: 'free'`. The frame above it is `parse_price`. Higher up you see that `total` called it.

## Errors you will meet first

| Error | Usual cause |
| --- | --- |
| `NameError` | A typo, or the name was never assigned |
| `AttributeError: 'NoneType' object has no attribute ...` | A function returned `None` and you used the result |
| `TypeError: can only concatenate str (not "int") to str` | Python doesn't convert types for you |
| `KeyError` | The key is missing from the dict |
| `IndexError` | The list is shorter than you think |
| `IndentationError` | A block's lines don't line up |
| `ModuleNotFoundError` | The package isn't in this environment, often because you left out `uv run` |

```note js
A missing key or index raises an error immediately. There is no `undefined` that travels through your program and fails somewhere else. `"3" + 4` is also an error, not `"34"`.
```

## Look at values

Add `=` inside an f-string to print the expression with its value. It is the quickest debugging tool in Python:

```python run
price = "2.50"
count = 3
print(f"{price=} {count=} {price * count=}")
```

The quotes around `'2.50'` show that it is a string, and multiplying a string repeats it.

## The debugger

Write `breakpoint()` on any line and run the program in a terminal. It stops there and gives you a prompt:

| Command | What it does |
| --- | --- |
| `p name` | Print a value |
| `n` | Run the next line |
| `s` | Step into the call on this line |
| `u` and `d` | Move up and down the call stack |
| `c` | Continue to the next breakpoint |
| `q` | Quit |

`uv run pytest --pdb` opens the same prompt at the point where a test failed. `breakpoint()` needs a terminal, so it doesn't work in the editor on this page.

Three more commands save time: `l` lists the code around the current line, `w` shows the stack, and `b 42` sets a breakpoint on line 42. At the prompt you can also run any Python statement. When a variable has the name of a command, such as `n` or `c`, write `p n` to print it. `python -m pdb -c continue app.py` runs a program and stops where it crashes.

## Debug in VS Code

1. Install the **Python** extension from Microsoft. It brings the debugger with it.
2. Run **Python: Select Interpreter** from the command palette and choose the one in `.venv`. Most "module not found" problems in the editor come from the wrong interpreter.
3. Click left of a line number to set a breakpoint, and press F5.

To debug a module in a package, save this as `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Report",
      "type": "debugpy",
      "request": "launch",
      "module": "shop.report",
      "args": ["--limit", "5"],
      "justMyCode": true
    }
  ]
}
```

`"module"` is `python -m`, so relative imports work. `"justMyCode": false` also steps into libraries. Right-click a breakpoint to add a condition, such as `price < 0`, or a **logpoint**, which prints a message without stopping. Under Breakpoints, **Raised Exceptions** stops at the line that raises, before anything catches the error.

```exercise fix-report
title: Fix the crash
Run the code and read the traceback. `report` should return one line per item, with the price to two decimals. An item with no price should show `n/a`.

`report([{"name": "tea", "price": 2.5}, {"name": "cake"}])` should return `"tea: 2.50\ncake: n/a"`.
--- starter
def report(items):
    lines = []
    for item in items:
        lines.append(item["name"] + ": " + item["price"])
    return "\n".join(lines)


print(report([{"name": "tea", "price": 2.5}, {"name": "cake"}]))
--- hint
There are two bugs. The traceback shows only the first one that Python reaches.
--- hint
You can't add a string and a float. Use an f-string: `f"{name}: {price:.2f}"`.
--- hint
`"price" in item` tells you whether the key exists.
--- solution
def report(items):
    lines = []
    for item in items:
        if "price" in item:
            lines.append(f"{item['name']}: {item['price']:.2f}")
        else:
            lines.append(f"{item['name']}: n/a")
    return "\n".join(lines)
--- tests
def test_example():
    """The example from the task"""
    eq(report([{"name": "tea", "price": 2.5}, {"name": "cake"}]), "tea: 2.50\ncake: n/a")

def test_free_item():
    """A price of 0 is a price"""
    eq(report([{"name": "water", "price": 0}]), "water: 0.00")

def test_empty():
    """No items gives an empty string"""
    eq(report([]), "")
```

```quiz debug-none
A program ends with `AttributeError: 'NoneType' object has no attribute 'split'`. What do you look for first?
--- options
- [ ] A missing `import`
- [x] The place where the value was set, probably a function that returned nothing
- [ ] A string that contains the text `None`
--- why
A function without a `return` statement returns `None`. The error appears where you use the value, but the cause is where the value came from.
```

```tasks debug-try
- I put `breakpoint()` in the word counter and stepped through a loop
- I ran `uv run pytest --pdb` with a failing test
- I stopped at a breakpoint in VS Code and changed a variable while the program waited
```
