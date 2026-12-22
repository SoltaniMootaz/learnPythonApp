---
id: log-report
title: "Practice: a request log report"
---

You have a web server's log and want to know which paths are slow and which ones fail. This uses everything in the subject: strings, slices, dicts, sorting, unpacking and comprehensions. Build it in three steps. Each step has its own tests.

A good line has a time, a method, a path, a status and a duration in milliseconds:

```text
09:00:01 GET /users/42?full=1 200 35
09:00:02 POST /orders 500 120
```

The file also contains blank lines and broken lines, which you must skip without crashing.

```exercise log-parse
title: Step 1, parse one line
Write `parse_line(line)`. For a good line, return a dict with `method`, `path`, `status` and `ms`. Remove the query string from the path, and make `status` and `ms` integers. Return `None` if the line doesn't have exactly five parts, or if the status or the duration isn't a whole number.
--- starter
def parse_line(line):
    ...


print(parse_line("09:00:01 GET /users/42?full=1 200 35"))
print(parse_line("server restarted"))
--- hint
`parts = line.split()` and then check `len(parts)` before you unpack.
--- hint
`status.isdigit()` is true when a string has only digits.
--- hint
`path.partition("?")[0]` is the path without the query string.
--- solution
def parse_line(line):
    parts = line.split()
    if len(parts) != 5:
        return None
    _, method, path, status, ms = parts
    if not (status.isdigit() and ms.isdigit()):
        return None
    return {
        "method": method,
        "path": path.partition("?")[0],
        "status": int(status),
        "ms": int(ms),
    }
--- tests
def test_good():
    """Parses a good line and removes the query string"""
    eq(parse_line("09:00:01 GET /users/42?full=1 200 35"),
       {"method": "GET", "path": "/users/42", "status": 200, "ms": 35})

def test_blank():
    """A blank line gives None"""
    eq(parse_line(""), None)
    eq(parse_line("   \n"), None)

def test_wrong_parts():
    """Too few or too many parts give None"""
    eq(parse_line("server restarted"), None)
    eq(parse_line("09:00:01 GET /a b 200 35"), None)

def test_not_numbers():
    """A status or duration that isn't a number gives None"""
    eq(parse_line("09:00:01 GET /a OK 35"), None)
    eq(parse_line("09:00:01 GET /a 200 -"), None)
```

```exercise log-summary
title: Step 2, summarize by path
Write `summarize(requests)`. It takes a list of dicts from step 1 and returns a dict from each path to `{"count": ..., "errors": ..., "average_ms": ...}`. An error is a status of 500 or more. Round the average to one decimal with `round(value, 1)`.
--- starter
def summarize(requests):
    ...


print(summarize([
    {"method": "GET", "path": "/a", "status": 200, "ms": 10},
    {"method": "GET", "path": "/a", "status": 500, "ms": 25},
]))
--- hint
First group the requests by path, as in the dicts lesson. Then work out the numbers for each group.
--- hint
`sum(r["status"] >= 500 for r in group)` counts errors, because `True` counts as 1.
--- solution
def summarize(requests):
    groups = {}
    for request in requests:
        groups.setdefault(request["path"], []).append(request)
    return {
        path: {
            "count": len(group),
            "errors": sum(r["status"] >= 500 for r in group),
            "average_ms": round(sum(r["ms"] for r in group) / len(group), 1),
        }
        for path, group in groups.items()
    }
--- tests
def r(path, status, ms):
    return {"method": "GET", "path": path, "status": status, "ms": ms}

def test_one_path():
    """Counts, errors and average for one path"""
    eq(summarize([r("/a", 200, 10), r("/a", 500, 25)]),
       {"/a": {"count": 2, "errors": 1, "average_ms": 17.5}})

def test_404_is_not_an_error():
    """A 404 isn't a server error, but 503 is"""
    eq(summarize([r("/a", 404, 5), r("/a", 503, 5)])["/a"]["errors"], 1)

def test_two_paths():
    """Keeps paths apart"""
    result = summarize([r("/a", 200, 10), r("/b", 200, 30), r("/a", 200, 15), r("/a", 200, 15)])
    eq(result["/a"], {"count": 3, "errors": 0, "average_ms": 13.3})
    eq(result["/b"], {"count": 1, "errors": 0, "average_ms": 30.0})

def test_empty():
    """No requests"""
    eq(summarize([]), {})
```

```exercise log-report
title: Step 3, print the report
Write `slowest(text, limit)`. It takes the whole log as one string and returns a list of lines for the slowest paths, slowest first. Paths with the same average go in alphabetical order.

Each line looks like `/orders       120.0 ms  2 requests, 1 errors`: the path padded to 12 characters, the average with one decimal right-aligned in 6 characters, then the counts. Copy your functions from steps 1 and 2 to the top.
--- starter
# Paste parse_line and summarize here


def slowest(text, limit):
    ...


LOG = """
09:00:01 GET /users/42?full=1 200 35
09:00:02 POST /orders 500 120
server restarted
09:00:04 POST /orders 201 120
"""
print("\n".join(slowest(LOG, 5) or []))
--- hint
`text.splitlines()` gives the lines. Parse each one and keep those that aren't `None`.
--- hint
Sort `summary.items()` with a tuple key: `key=lambda item: (-item[1]["average_ms"], item[0])`.
--- hint
The format is `f"{path:<12} {s['average_ms']:>6.1f} ms  {s['count']} requests, {s['errors']} errors"`.
--- solution
def parse_line(line):
    parts = line.split()
    if len(parts) != 5:
        return None
    _, method, path, status, ms = parts
    if not (status.isdigit() and ms.isdigit()):
        return None
    return {
        "method": method,
        "path": path.partition("?")[0],
        "status": int(status),
        "ms": int(ms),
    }


def summarize(requests):
    groups = {}
    for request in requests:
        groups.setdefault(request["path"], []).append(request)
    return {
        path: {
            "count": len(group),
            "errors": sum(r["status"] >= 500 for r in group),
            "average_ms": round(sum(r["ms"] for r in group) / len(group), 1),
        }
        for path, group in groups.items()
    }


def slowest(text, limit):
    parsed = [parse_line(line) for line in text.splitlines()]
    summary = summarize([request for request in parsed if request is not None])
    ranked = sorted(summary.items(), key=lambda item: (-item[1]["average_ms"], item[0]))
    return [
        f"{path:<12} {s['average_ms']:>6.1f} ms  {s['count']} requests, {s['errors']} errors"
        for path, s in ranked[:limit]
    ]
--- tests
LOG = """
09:00:01 GET /users/42?full=1 200 35
09:00:02 POST /orders 500 120
server restarted
09:00:04 POST /orders 201 120
09:00:05 GET /b 200 35
"""

def test_format():
    """The slowest path, in the right format"""
    eq(slowest(LOG, 1), ["/orders       120.0 ms  2 requests, 1 errors"])

def test_order():
    """Slowest first, then alphabetical"""
    eq([line.split()[0] for line in slowest(LOG, 5)], ["/orders", "/b", "/users/42"])

def test_limit():
    """Respects the limit"""
    eq(len(slowest(LOG, 2)), 2)

def test_empty():
    """An empty log"""
    eq(slowest("", 5), [])
```

You used most of subject 2 here. Subject 3 looks at functions in depth.
