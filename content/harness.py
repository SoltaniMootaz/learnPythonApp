"""Runs a learner's code and its tests. Used in the browser and by scripts/check_content.py."""

import asyncio
import json
import linecache
import logging
import sys
import time
import traceback

FILE = "main.py"
MAX_OUTPUT = 50_000


class OutputLimit(BaseException):
    """Not an Exception, so that learner code with `except Exception` can't swallow it."""


class Writer:
    def __init__(self, emit):
        self.emit = emit
        self.size = 0

    def write(self, text):
        self.size += len(text)
        if self.size > MAX_OUTPUT:
            raise OutputLimit
        self.emit(text)
        return len(text)

    def flush(self):
        pass


def eq(got, want):
    if got != want or isinstance(got, bool) != isinstance(want, bool):
        raise AssertionError(f"Expected {want!r}\nGot      {got!r}")


def ok(condition, message):
    if not condition:
        raise AssertionError(message)


def raises(error, action):
    try:
        result = action()
    except error:
        return
    raise AssertionError(f"Expected {error.__name__}\nGot      {result!r}")


class _Waiter:
    """Stands in for the selector of an event loop: there are no sockets, so it only waits."""

    def select(self, timeout):
        if timeout is None:
            raise RuntimeError("Every task is waiting for something that never happens.")
        if timeout > 0:
            time.sleep(timeout)
        return []


class _Loop(asyncio.BaseEventLoop):
    """An event loop for the browser. Pyodide's own loop can't block until a coroutine is done."""

    def __init__(self):
        super().__init__()
        self._selector = _Waiter()

    def _process_events(self, events):
        pass

    def _write_to_self(self):
        pass


def _run_async(main, *, debug=None, loop_factory=None):
    """Replaces asyncio.run."""
    outer = asyncio.events._get_running_loop()
    if isinstance(outer, _Loop):
        main.close()
        raise RuntimeError("asyncio.run() cannot be called from a running event loop")
    asyncio.events._set_running_loop(None)
    try:
        with asyncio.Runner(debug=debug, loop_factory=_Loop) as runner:
            return runner.run(main)
    finally:
        asyncio.events._set_running_loop(outer)


asyncio.run = _run_async


def _no_input(prompt=""):
    raise RuntimeError("input() doesn't work on this page. Put the value in a variable instead.")


def _format(error):
    """A traceback with only the learner's own frames."""
    if isinstance(error, OutputLimit):
        return "Stopped: the program printed too much. Look for a loop that never ends."
    report = traceback.TracebackException.from_exception(error)
    report.stack = traceback.StackSummary.from_list([f for f in report.stack if f.filename == FILE])
    return "".join(report.format(colorize=False)).rstrip()


def _reset_logging():
    """Python stays loaded between runs, so undo what the last run configured."""
    root = logging.getLogger()
    root.handlers.clear()
    root.setLevel(logging.WARNING)
    for logger in logging.Logger.manager.loggerDict.values():
        if isinstance(logger, logging.Logger):
            logger.handlers.clear()
            logger.setLevel(logging.NOTSET)
            logger.propagate = True


def _load(code):
    _reset_logging()
    linecache.cache[FILE] = (len(code), None, code.splitlines(keepends=True), FILE)
    namespace = {"__name__": "__main__", "input": _no_input}
    exec(compile(code, FILE, "exec"), namespace)
    return namespace


def _capture(emit, action):
    before = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = Writer(emit)
    try:
        return action(), None
    except (Exception, OutputLimit, KeyboardInterrupt) as error:
        return None, _format(error)
    except SystemExit:
        return None, None
    finally:
        sys.stdout, sys.stderr = before


def run(code, emit):
    """Run the code. Returns the traceback, or None."""
    return _capture(emit, lambda: _load(code))[1]


def check(code, tests, emit):
    """Run the code, then each test. Returns JSON: {error, results: [{name, message}]}."""
    namespace, error = _capture(emit, lambda: _load(code))
    if namespace is None:
        return json.dumps({"error": error or "The program ended before the tests ran.", "results": []})

    namespace |= {"eq": eq, "ok": ok, "raises": raises}
    exec(compile(tests, "tests.py", "exec"), namespace)
    results = []
    for name, test in list(namespace.items()):
        if not name.startswith("test_") or test.__code__.co_filename != "tests.py":
            continue
        try:
            message = _run_test(test)
        except Exception as problem:
            message = _format(problem)
        results.append({"name": test.__doc__, "message": message})
    return json.dumps({"error": None, "results": results})


def _run_test(test):
    """Returns the failure message, or None."""
    before = sys.stdout
    sys.stdout = Writer(lambda text: None)
    try:
        test()
    except AssertionError as error:
        return str(error)
    except OutputLimit as error:
        return _format(error)
    except SystemExit:
        return "The program ended during this test, with sys.exit() or an argparse error."
    finally:
        sys.stdout = before
    return None
