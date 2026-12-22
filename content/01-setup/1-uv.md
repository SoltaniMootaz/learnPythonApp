---
id: uv
title: Python, uv and your first project
---

Python has a history of confusing tooling: `pip`, `venv`, `pyenv`, `poetry` and more. For new work you can use one tool, **uv**. It installs Python itself, creates the project, resolves and locks dependencies, and runs your code.

This subject happens in your own terminal. From subject 2 on, you can run most code on the page.

## Install uv

macOS or Linux:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Windows, in PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Open a new terminal and check it with `uv --version`. The commands in this subject were tested with uv 0.14.

## Create a project

```bash
uv init --python 3.14 wordcount
cd wordcount
uv run wordcount
```

The first `uv run` downloads Python 3.14 if you don't have it, creates a virtual environment, installs your project into it, and prints `Hello from wordcount!`. You get these files:

```text
wordcount/
  .python-version      the Python version for this project
  pyproject.toml       name, dependencies, scripts, tool settings
  README.md
  src/wordcount/
    __init__.py        makes this directory a package; contains main()
```

After the first run there is also `uv.lock`, with exact dependency versions, and `.venv/`, the environment itself. Commit the lock file. Don't commit `.venv/`.

## What a virtual environment is

A Python interpreter imports packages from its own `site-packages` directory. Without isolation, every project on your computer would share one set of packages and one version of each. A **virtual environment** is a directory with its own interpreter link and its own `site-packages`.

`uv run <command>` runs the command inside the project's environment, so you never need to activate it. In older tutorials you will see `source .venv/bin/activate` followed by `pip install`. That does the same job by hand.

```note js
| npm | uv |
| --- | --- |
| `package.json` | `pyproject.toml` |
| `package-lock.json` | `uv.lock` |
| `node_modules/` | `.venv/` |
| `npm install zod` | `uv add pydantic` |
| `npm install -D vitest` | `uv add --dev pytest` |
| `npm ci` | `uv sync --locked` |
| `npx eslint` | `uvx ruff` |
| `npm run start` | `uv run <command>` |

One real difference: npm can install several versions of one package in the same tree. A Python environment holds exactly **one** version of each package, so two dependencies that need incompatible versions are a conflict you must resolve.
```

## Add dependencies

```bash
uv add --dev pytest ruff
uv tree
```

`uv add` edits `pyproject.toml`, updates the lock file and installs the package in one step. `--dev` puts it in a group that people who install your package don't get.

## pyproject.toml

One file describes the project and configures its tools:

```toml
[project]
name = "wordcount"
version = "0.1.0"
requires-python = ">=3.14"
dependencies = ["httpx>=0.29.0"]

[project.scripts]
wordcount = "wordcount:main"

[dependency-groups]
dev = ["pytest>=9.2.0", "ruff>=0.17.8"]

[build-system]
requires = ["uv_build>=0.14.0,<0.15.0"]
build-backend = "uv_build"
```

- `[project]` is standard metadata. `dependencies` are the packages that your code needs to run. They are ranges, and `uv.lock` holds the exact versions.
- `[project.scripts]` creates commands. `wordcount = "wordcount:main"` means: import `wordcount` and call `main()`. It is not a place for shell commands.
- `[dependency-groups]` holds tools for development. They are never published with the package. `uv sync --no-dev` leaves out the `dev` group, which you want in production. Make other groups with `uv add --group docs mkdocs`.
- `[build-system]` says how to turn the project into a package that can be installed.

`uv sync` makes the environment match the lock file exactly, and `uv lock --upgrade-package httpx` updates one package. Keep these files in one place and never edit `.venv/` by hand: delete it when in doubt, and `uv sync` builds it again.

```tasks uv-setup
- `uv --version` prints a version
- `uv run wordcount` prints the greeting
- `pytest` and `ruff` appear under `[dependency-groups]` in `pyproject.toml`
- I opened `uv.lock` and found the exact version of pytest
```

```quiz uv-commit
You clone a teammate's uv project. Which directory or file will **not** be in the repository, and will be created by `uv run`?
--- options
- [ ] `uv.lock`
- [ ] `pyproject.toml`
- [x] `.venv/`
- [ ] `.python-version`
--- why
The environment is built from the lock file and is specific to your machine. The other three describe the project and belong in the repository.
```

```quiz uv-versions
Package A needs `httpx<1` and package B needs `httpx>=1`. You add both to one project. What happens?
--- options
- [ ] uv installs both versions of httpx side by side
- [x] uv reports that the requirements can't be solved
- [ ] uv installs the newest one and prints a warning
--- why
One environment can hold only one version of a package, because `import httpx` has to mean one thing for the whole process. uv refuses to lock instead of installing something broken.
```
