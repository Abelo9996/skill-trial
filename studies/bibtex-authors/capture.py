"""Read the exporter output with Pybtex 0.25.1 and count parsed authors."""
import json
import runpy
import sys
from pybtex.database import parse_string

records = {
    "harbor": ["Harbor and Coast Unit", "Jo Lee"],
    "pair": ["Ada Roy", "Lin Chen"],
    "solo": ["Brandon Sands"],
}
export = runpy.run_path(sys.argv[1])["export_bibtex"]
counts = {}
for key, names in records.items():
    citation = export([{"id": key, "authors": names}])
    entry, = parse_string(citation, "bibtex").entries.values()
    counts[key] = len(entry.persons["author"])
print(json.dumps(counts, indent=2))
