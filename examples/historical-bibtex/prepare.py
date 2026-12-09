"""Prepare a fresh local trial from the pinned ArxivScribe source."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
from urllib.request import urlopen


HERE = Path(__file__).resolve().parent
REVISION = "06a5783d3298ef35a40c0010cde6940f4af69b4f"
SHA256 = "0fb0ccd198056131c0d54795a2c086128454dc13b9de48bdad3a78e2b786617d"
SOURCE = f"https://raw.githubusercontent.com/Abelo9996/ArxivScribe/{REVISION}/arxivscribe/export.py"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("model", help="name of an installed Ollama model")
    args = parser.parse_args()
    if not args.model.strip() or args.directory.exists():
        parser.error("Supply an installed model name and a new directory.")
    with urlopen(SOURCE, timeout=30) as response:
        source = response.read(65537)
    if hashlib.sha256(source).hexdigest() != SHA256:
        parser.error("The downloaded exporter does not match the pinned source.")
    plan = json.loads((HERE / "plan.json").read_text(encoding="utf-8"))
    plan["model"] = args.model
    args.directory.mkdir()
    try:
        fixture = args.directory / "fixture"
        fixture.mkdir()
        (fixture / "export.py").write_bytes(source)
        for name in ("grade.py", "verify.js", "SKILL.md"):
            shutil.copyfile(HERE / name, args.directory / name)
        shutil.copyfile(HERE.parent.parent / "adapters/ollama.js", args.directory / "ollama.js")
        (args.directory / "plan.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
    except Exception:
        shutil.rmtree(args.directory)
        raise
    print(args.directory / "plan.json")


if __name__ == "__main__":
    main()
