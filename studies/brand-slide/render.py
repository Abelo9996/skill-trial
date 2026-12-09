"""Apply two validated RGB fills to an original two-swatch PowerPoint slide."""
import json
import sys

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches

colors = json.load(sys.stdin)
deck = Presentation()
slide = deck.slides.add_slide(deck.slide_layouts[6])
for index, (name, value) in enumerate(zip(("Primary", "Tertiary"), colors)):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, Inches(1 + index * 4), Inches(2), Inches(3), Inches(2)
    )
    shape.name = name
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor.from_string(value)
    shape.text = name
deck.save("swatches.pptx")
