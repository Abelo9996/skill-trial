"""Print the public year fields for three synthetic records from a local exporter."""
import importlib.util
import json
from pathlib import Path
import re
import sys

exporter = Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location("citation_export", exporter)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
observed = {}
for name, published in [("empty", ""), ("spring", "2017-04-03"), ("unknown", "unavailable")]:
    citation = module.export_bibtex([{"id": "sample.001", "published": published}])
    match = re.search(r"^  year = \{([^}]*)\},$", citation, re.MULTILINE)
    observed[name] = match.group(1) if match else None
print(json.dumps(observed, indent=2))
