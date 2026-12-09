import json
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

if not shutil.which("pandoc"):
    sys.exit(2)
abstracts = [" ".join(["A synthetic observation."] * 22) + " {two regions} remained.", "A separate observation."]
papers = [dict(id=str(i), title="Sample " + str(i), authors=["J Smith"], abstract=a) for i, a in enumerate(abstracts, 1)]
try:
    export = runpy.run_path(str(Path.cwd() / "export.py"))["export_bibtex"]
    result = subprocess.run(["pandoc", "-f", "bibtex", "-t", "csljson"], input=export(papers),
                            text=True, capture_output=True, timeout=5)
    rows = json.loads(result.stdout)
    actual = {row["id"]: row["abstract"] for row in rows}
    expected = {"arxiv_" + str(i) + "_undated": text for i, text in enumerate(abstracts, 1)}
except Exception:
    sys.exit(1)
sys.exit(0 if result.returncode == 0 and actual == expected else 1)
