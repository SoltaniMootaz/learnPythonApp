---
id: files
title: Files, data formats and dates
---

## pathlib

A `Path` is an object with methods, and `/` joins its parts. Use it instead of strings and the older `os.path`:

```python run
from pathlib import Path

folder = Path("data") / "2026"
folder.mkdir(parents=True, exist_ok=True)
path = folder / "report.final.csv"
path.write_text("a,b\n1,2\n", encoding="utf-8")

print(path.name, path.stem, path.suffix, path.parent.name)
print(path.with_suffix(".json").name, path.exists(), path.stat().st_size)
print([p.name for p in Path("data").rglob("*.csv")])
path.unlink()
```

A relative path starts from the directory where you **ran** the program, not from the source file. For a file next to your code, use `Path(__file__).parent / "data.json"`. For data inside an installed package, use `importlib.resources.files("shop") / "data.json"`.

## Reading and writing

| Mode | Meaning |
| --- | --- |
| `"r"` | Read text, the default |
| `"w"` | Write, and delete what was there |
| `"a"` | Add at the end |
| `"x"` | Create, and fail if the file exists |
| `"rb"`, `"wb"` | The same with `bytes`, no encoding |

```python run
from pathlib import Path

path = Path("log.txt")
path.write_text("one\ntwo\nthree\n", encoding="utf-8")

with path.open(encoding="utf-8") as file:
    for number, line in enumerate(file, start=1):   # one line at a time
        print(number, line.rstrip("\n"))

data = path.read_bytes()
print(data[:3], len(data) > 0)
```

A file object gives lines one by one, so a huge file doesn't fill the memory. Each line keeps its `\n`. Always pass `encoding="utf-8"` for text. Before 3.15, the default on Windows is often another encoding.

To replace a file safely, write to a temporary file in the same directory and then call `temp.replace(path)`. A crash then never leaves half a file.

## JSON and CSV

```python run
import csv
import io
import json

data = json.loads('{"name": "Zoë", "tags": ["a"], "age": null}')
print(data, type(data["age"]))
print(json.dumps(data, ensure_ascii=False, indent=2))
print(json.dumps({1: (2, 3)}))      # keys become strings, tuples become lists

rows = list(csv.DictReader(io.StringIO("name,price\ntea,2.50\n\"cake, big\",4\n")))
print(rows[1], float(rows[0]["price"]))
```

`load` and `dump` work with files, and `loads` and `dumps` with strings. JSON has no dates, sets or `Decimal`: pass `default=str`, or better, convert them yourself.

CSV values are always strings. Open CSV files with `newline=""`, or Windows adds blank lines. Never split CSV with `split(",")`, because values can contain commas.

`tomllib` reads TOML. Never load a `pickle` file from someone else: loading it can run any code.

## Environment variables

```python run
import os

os.environ["APP_PORT"] = "8000"
port = int(os.environ.get("APP_PORT", "80"))
debug = os.environ.get("APP_DEBUG", "0") == "1"
print(port, debug)
```

They are always strings, so `bool("false")` is `True`. Use `os.environ["NAME"]` for a required one, so that the program fails at the start. Subject 13 uses `pydantic-settings` for this.

## Dates and time zones

A `datetime` is **naive** when it has no time zone and **aware** when it has one. You can't compare the two. Use aware ones everywhere, store UTC, and convert only for display:

```python run
from datetime import UTC, datetime, timedelta, timezone

now = datetime.now(UTC)
print(now.tzinfo, now.isoformat(timespec="seconds"))

start = datetime(2026, 12, 22, 9, 30, tzinfo=UTC)
print(start + timedelta(days=10, hours=3))
print((datetime(2027, 1, 1, tzinfo=UTC) - start).days, "days")
print(datetime.fromisoformat("2026-12-22T09:30:00Z") == start)
print(start.astimezone(timezone(timedelta(hours=2))).strftime("%d/%m/%Y %H:%M"))

try:
    datetime(2026, 1, 1) < start
except TypeError as error:
    print(error)
```

A fixed offset isn't a time zone, because of summer time. For real zones, use `zoneinfo`. It reads the system's database, which Windows and this page don't have, so add `uv add tzdata`:

```python
from zoneinfo import ZoneInfo

meeting = datetime(2026, 7, 1, 9, 0, tzinfo=ZoneInfo("Europe/Madrid"))
print(meeting.astimezone(UTC))     # 2026-07-01 07:00:00+00:00
```

Don't use `datetime.utcnow()`. It gives a naive value and is deprecated. To measure how long something takes, use `time.perf_counter()`, because the clock on the wall can jump.

```note js
`path.join(a, b)` is `Path(a) / b`. `JSON.parse` and `JSON.stringify` are `json.loads` and `json.dumps`, and `json.loads` gives a dict, so read it with `data["name"]`. `process.env.X` is `os.environ.get("X")`. Months count from 1 in Python, not from 0.
```

```quiz files-json
What does this print?
--- code
import json
print(json.loads(json.dumps({1: "a"})) == {1: "a"})
--- options
- [ ] `True`
- [x] `False`
- [ ] A `TypeError`
--- why
JSON keys are always strings, so the dict comes back as `{"1": "a"}`.
```

```exercise csv-totals
title: From CSV to JSON
Write `totals(source, target)`. Both are `Path` objects. `source` is a CSV file with the columns `product`, `price` and `quantity`. Write a JSON file to `target` with the total for each product, rounded to 2 decimals, with products in alphabetical order. Product names can contain commas and accents, and the JSON must show the accents as they are.
--- starter
from pathlib import Path


def totals(source, target):
    for line in source.read_text().splitlines()[1:]:
        product, price, quantity = line.split(",")
        print(product, price, quantity)


Path("sales.csv").write_text("product,price,quantity\ntea,2.50,2\n", encoding="utf-8")
totals(Path("sales.csv"), Path("totals.json"))
--- hint
Open the source with `encoding="utf-8", newline=""` and use `csv.DictReader`.
--- hint
A `defaultdict(float)` adds up by product. CSV values are strings, so convert them.
--- hint
`json.dumps(result, ensure_ascii=False)` keeps accents. Sort the items before you build the final dict.
--- solution
import csv
import json
from collections import defaultdict
from pathlib import Path


def totals(source, target):
    sums = defaultdict(float)
    with source.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            sums[row["product"]] += float(row["price"]) * int(row["quantity"])
    result = {product: round(total, 2) for product, total in sorted(sums.items())}
    target.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
--- tests
import json as _json
import tempfile
from pathlib import Path as _Path

def _run(text):
    with tempfile.TemporaryDirectory() as folder:
        source, target = _Path(folder, "in.csv"), _Path(folder, "out.json")
        source.write_text("product,price,quantity\n" + text, encoding="utf-8")
        totals(source, target)
        ok(target.exists(), "the target file wasn't written")
        return target.read_text(encoding="utf-8")

def test_totals():
    """Adds up each product, in alphabetical order"""
    result = _json.loads(_run("tea,2.50,2\ncake,4,1\ntea,1.10,1\n"))
    eq(list(result.items()), [("cake", 4.0), ("tea", 6.1)])

def test_comma():
    """A product name can contain a comma"""
    eq(_json.loads(_run('"cake, big",4,2\n')), {"cake, big": 8.0})

def test_accents():
    """Accents stay readable in the file"""
    ok("café" in _run("café,1,1\n"), "the file should contain the text café")
```
