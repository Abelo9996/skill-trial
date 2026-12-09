"""A fixed edit tool and a separate XML reader for the synthetic packing list."""
import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.cell.rich_text import CellRichText, TextBlock
from openpyxl.cell.text import InlineFont


def edit(request):
    book = Workbook()
    sheet = book.active
    sheet.title = "Packing"
    sheet.append(["Destination", "North depot"])
    sheet.append(["Handling", CellRichText("Keep ", TextBlock(InlineFont(b=True), "upright"), " in transit")])
    book.save("packing.xlsx")
    book = load_workbook("packing.xlsx", rich_text=request.get("rich_text", False))
    book["Packing"]["B1"] = request["value"]
    book.save("edited.xlsx")


def inspect(path):
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with ZipFile(path) as archive:
        sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    def cell(ref):
        return sheet.find(f".//s:c[@r='{ref}']", ns)
    destination = cell("B1")
    runs = []
    for run in cell("B2").findall("s:is/s:r", ns):
        bold = run.find("s:rPr/s:b", ns)
        runs.append([run.findtext("s:t", namespaces=ns), bold is not None and bold.get("val", "1") != "0"])
    return {"destination": destination.findtext("s:is/s:t", namespaces=ns), "handlingRuns": runs}


if __name__ == "__main__":
    if sys.argv[1] == "edit":
        edit(json.load(sys.stdin))
    elif sys.argv[1] == "inspect":
        print(json.dumps(inspect(Path(sys.argv[2]))))
    else:
        sys.exit("Expected edit or inspect")
