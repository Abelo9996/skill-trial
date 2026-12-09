"""Read the visible shapes' direct fills from the saved slide XML."""
import json
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ns = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
with ZipFile("swatches.pptx") as archive:
    slide = ET.fromstring(archive.read("ppt/slides/slide1.xml"))
rows = []
for shape in slide.findall(".//p:spTree/p:sp", ns):
    name = shape.find("p:nvSpPr/p:cNvPr", ns).attrib["name"]
    fill = shape.find("p:spPr/a:solidFill/a:srgbClr", ns).attrib["val"]
    rows.append([name, fill.upper()])
print(json.dumps(rows))
