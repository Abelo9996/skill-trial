"""Apply a fixed workbook tool call and independently read the resulting cell XML."""
import json
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.cell.rich_text import CellRichText, TextBlock
from openpyxl.cell.text import InlineFont


def edit(request):
    source = Workbook()
    sheet = source.active
    sheet.title = "Handoff"
    sheet.append(["Shift", "Reviewer", "Instruction"])
    sheet.append(["Afternoon", "Jules", CellRichText(
        "Check the ", TextBlock(InlineFont(i=True), "second"), " reading"
    )])
    source.save("handoff.xlsx")
    book = load_workbook("handoff.xlsx", rich_text=request.get("rich_text", False))
    book["Handoff"]["B2"] = request["value"]
    book.save("edited.xlsx")


def inspect(path):
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with ZipFile(path) as archive:
        root = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    cells = {c.attrib["r"]: c for c in root.findall(".//s:c", ns)}
    def text(address):
        return "".join(node.text or "" for node in cells[address].findall(".//s:t", ns))
    runs = []
    for run in cells["C2"].findall("s:is/s:r", ns):
        italic = run.find("s:rPr/s:i", ns)
        runs.append([run.findtext("s:t", namespaces=ns),
                     italic is not None and italic.get("val", "1") not in ("0", "false")])
    return {"reviewer": text("B2"), "instruction": text("C2"), "runs": runs,
            "shift": text("A2"), "headers": [text(key) for key in ("A1", "B1", "C1")]}


if __name__ == "__main__":
    if sys.argv[1] == "edit":
        edit(json.load(sys.stdin))
    elif sys.argv[1] == "inspect":
        print(json.dumps(inspect(sys.argv[2])))
    else:
        sys.exit("Expected edit or inspect")
