---
id: execution
title: From source code to bytecode
---

When Python runs a file, it does this:

1. **Parse** the text into a syntax tree.
2. **Compile** the tree to **bytecode**, simple instructions for a virtual machine.
3. **Interpret** the bytecode, one instruction after another, in a loop written in C.

```python run
import ast
import dis

print(ast.dump(ast.parse("a + 1", mode="eval").body))

def add_one(a):
    return a + 1

dis.dis(add_one)
print(add_one.__code__.co_varnames, add_one.__code__.co_consts)
```

It is a **stack machine**. Instructions put values on a stack, and take them off to work on them. The bytecode changes with every version of Python, so never depend on it.

For imported modules, Python stores the bytecode in `__pycache__/name.cpython-314.pyc`, and compiles again when the source changes. This saves compile time at the start and doesn't make the code run faster. The file you start directly isn't cached. Syntax errors appear in step 2, before anything runs. Wrong names and types appear only when the line runs.

## Why local names are fast

The compiler knows the local variables of a function, so it stores them in an array and reads them by position: `LOAD_FAST`. A global name needs a lookup in a dict: `LOAD_GLOBAL`. The decision is made when the function is compiled, which explains the `UnboundLocalError` from subject 3.

```python run
import dis

LIMIT = 10

def check(n):
    return n < LIMIT

print([(i.opname, i.argrepr) for i in dis.get_instructions(check) if i.opname.startswith("LOAD")])
```

## An interpreter that adapts

Python is slow at simple operations because it knows so little. For `a + b` it has to look up the types, find the right function and create a new object for the result.

Since 3.11, the interpreter **specializes**. When it sees that an addition always gets two integers, it replaces the general instruction with a fast one for integers. If the types change later, it goes back. So code with stable types runs faster, and you don't have to do anything for it.

## The JIT compiler

A JIT compiler turns hot bytecode into machine code while the program runs. CPython has an **experimental** one, which was improved much in 3.15. It is optional. In 3.14, the official installers for Windows and macOS contain it, switched off:

```bash
PYTHON_JIT=1 python app.py
```

```powershell
$env:PYTHON_JIT = "1"; python app.py
```

`sys._jit.is_available()` says whether your build has it. Measure with your own program before you decide. PyPy is a separate implementation whose JIT is older and much faster for pure Python loops, but fewer libraries in C work with it.

```note js
V8 has several JIT compilers and turns hot functions into machine code by default. That is why a plain number loop is often many times faster in Node. CPython makes up for it with libraries in C and Rust. The slow part of most Python programs is a database or a network anyway.
```

```quiz execution-pyc
What does a `.pyc` file in `__pycache__` do?
--- options
- [ ] It makes loops run faster
- [x] It saves the time to compile an imported module
- [ ] It contains machine code from the JIT
--- why
It stores the same bytecode that Python would make again. Only the start gets faster. Don't commit `__pycache__`, because Python creates it when needed.
```

```quiz execution-errors
A function that is never called uses a name that doesn't exist. When do you find out?
--- options
- [ ] When the file is compiled
- [ ] When the module is imported
- [x] Not by running the program, because the line never runs
--- why
Compiling checks only the syntax. Names are looked up when the line runs. That is why a linter such as ruff and a type checker are worth having.
```
