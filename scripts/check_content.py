"""Checks every lesson: solutions pass, starters fail, examples run, and quiz answers are true.

Run with: npm run check-content
Without uv, use Python 3.14: python scripts/check_content.py
"""

import json
import os
import re
import sys
import tempfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")
CONTENT = Path(__file__).resolve().parent.parent / "content"
sys.path.insert(0, str(CONTENT))
import harness

# Some examples write files.
workspace = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.chdir(workspace.name)

problems = []
counts = {"lesson": 0, "run": 0, "quiz": 0, "exercise": 0, "tests": 0}
ids = set()


def sections(body):
    """Split a block into its text and its named parts."""
    parts = re.split(r"^--- (\w+)\n", body, flags=re.M)
    return parts[0], list(zip(parts[1::2], parts[2::2]))


def expect(condition, where, message):
    if not condition:
        problems.append(f"{where}: {message}")


def execute(code):
    out = []
    return harness.run(code, out.append), "".join(out)


for path in sorted(CONTENT.glob("*/*.md")):
    counts["lesson"] += 1
    text = path.read_text(encoding="utf-8")
    expect(re.match(r"---\nid: [\w-]+\ntitle: .+\n---\n", text), path.name, "bad front matter")
    for info, body in re.findall(r"^```([^\n]*)\n(.*?)^```$", text, flags=re.M | re.S):
        kind, _, name = info.partition(" ")
        where = f"{path.name} {info}"
        if kind in ("quiz", "exercise", "tasks"):
            expect(name and name not in ids, where, "missing or repeated id")
            ids.add(name)
        intro, parts = sections(body)
        named = dict(parts)
        if info in ("python run", "python run error"):
            counts["run"] += 1
            error, out = execute(body)
            print(f"\n== {where}\n{out}{error or ''}")
            expect(bool(error) == info.endswith("error"), where, f"unexpected result: {error}")
        elif kind == "quiz":
            counts["quiz"] += 1
            options = re.findall(r"^- \[([ x])\] (.+)$", named["options"], flags=re.M)
            right = [option for mark, option in options if mark == "x"]
            expect(len(right) == 1 and len(options) >= 3 and named.get("why"), where, "needs one right answer")
            if "code" in named:
                error, out = execute(named["code"])
                expect(not error and right == [f"`{out.strip()}`"], where, f"prints {out!r}, answer {right}")
        elif kind == "exercise":
            counts["exercise"] += 1
            expect(re.match(r"title: .+\n", intro), where, "needs a title")
            expect({"starter", "solution", "tests", "hint"} <= named.keys(), where, "missing a part")
            for part, should_pass in (("solution", True), ("starter", False)):
                report = json.loads(harness.check(named[part], named["tests"], lambda text: None))
                failed = [r for r in report["results"] if r["message"]]
                passed = not report["error"] and report["results"] and not failed
                expect(bool(passed) == should_pass, where, f"{part}: {report}")
            counts["tests"] += named["tests"].count("def test_")

os.chdir(CONTENT)
print("\n", counts)
if problems:
    sys.exit("\n".join(problems))
print("All content is correct.")
