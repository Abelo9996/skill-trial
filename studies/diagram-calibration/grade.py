"""Read the three labels and two arrowheads in a calibration screenshot."""
import csv
import io
import subprocess
import sys
import json
from statistics import median

from PIL import Image, ImageDraw, ImageOps

LABELS = ("Draft", "Review", "Publish")


def read_labels(path):
    output = subprocess.check_output(
        ["tesseract", str(path), "stdout", "--psm", "11", "tsv"], text=True
    )
    boxes = {}
    for word in csv.DictReader(io.StringIO(output), delimiter="\t"):
        text = word["text"].strip()
        if text in LABELS:
            boxes.setdefault(text, []).append(tuple(
                int(word[field]) for field in ("left", "top", "width", "height")
            ))
    return boxes


def arrow_direction(image, source, target):
    x1, y1, w1, h1 = source
    x2, y2, w2, _ = target
    if y2 <= y1 + h1 or abs((x1 + w1 / 2) - (x2 + w2 / 2)) > 12:
        return "unsupported layout"
    center = round((x1 + w1 / 2 + x2 + w2 / 2) / 2)
    left, right = max(0, center - 23), min(image.width, center + 24)
    widths = []
    for y in range(y1 + h1 + 4, y2 - 3):
        ink = [x for x in range(left, right) if image.getpixel((x, y)) < 100]
        if ink and ink[-1] - ink[0] + 1 >= 7:
            widths.append(ink[-1] - ink[0] + 1)
    if len(widths) < 5:
        return "no readable arrowhead"
    taper = median(widths[:3]) - median(widths[-3:])
    if abs(taper) < 3:
        return "ambiguous arrowhead"
    return "down" if taper > 0 else "up"


def detached_frame(image, boxes):
    """Find a closed outer border separated from all the process marks."""
    # The dark-ink threshold is the same one used to count unexplained pixels.
    ink = image.point(lambda value: 255 if value < 100 else 0)
    bounds = ink.getbbox()
    if not bounds:
        return None
    left, top, right, bottom = bounds
    band = min(12, (right - left) // 10, (bottom - top) // 10)
    if band < 2:
        return None
    # Require a border on all four sides, including a straight top edge.
    mid_x, mid_y = (left + right) // 2, (top + bottom) // 2
    seed = (mid_x, top)
    if not ink.getpixel(seed):
        return None
    marked = ink.copy()
    ImageDraw.floodfill(marked, seed, 128)
    border = marked.point(lambda value: 255 if value == 128 else 0)
    if not all(border.getpixel(p) for p in [(mid_x, bottom-1), (left, mid_y), (right-1, mid_y)]):
        return None
    interior = (left + band, top + band, right - band, bottom - band)
    if border.crop(interior).getbbox():
        return None
    # Check enclosure, including frames whose outer edge touches the image edge.
    outside = ImageOps.expand(border, border=1, fill=0)
    ImageDraw.floodfill(outside, (0, 0), 128)
    for label in LABELS:
        x, y, w, h = boxes[label][0]
        if outside.getpixel((x + w // 2 + 1, y + h // 2 + 1)) != 0:
            return None
    return border


def unexplained_ink(image, boxes):
    """A pass is supported only on the plain vertical three-label fixture."""
    remaining = image.copy()
    border = detached_frame(image, boxes)
    if border is not None:
        remaining.paste(255, mask=border)
    mask = ImageDraw.Draw(remaining)
    for label in LABELS:
        x, y, w, h = boxes[label][0]
        mask.rectangle((x - 2, y - 2, x + w + 2, y + h + 2), fill=255)
    for start, end in zip(LABELS, LABELS[1:]):
        x, y, w, h = boxes[start][0]
        x2, y2, w2, _ = boxes[end][0]
        center = round((x + w / 2 + x2 + w2 / 2) / 2)
        if y + h < y2:
            mask.rectangle((center - 23, y + h, center + 23, y2), fill=255)
    return sum(remaining.histogram()[:100])


def grade(path):
    boxes = read_labels(path)
    missing = [label for label in LABELS if len(boxes.get(label, [])) != 1]
    with Image.open(path) as screenshot:
        image = screenshot.convert("L")
    edges = {}
    for start, end in zip(LABELS, LABELS[1:]):
        if start not in missing and end not in missing:
            edges[f"{start} to {end}"] = arrow_direction(image, boxes[start][0], boxes[end][0])
    outside = None if missing else unexplained_ink(image, boxes)
    return {"passed": not missing and outside == 0 and all(value == "down" for value in edges.values()),
            "unexplained_dark_pixels": outside,
            "missing_or_duplicate_labels": missing, "arrows": edges}


if __name__ == "__main__":
    print(json.dumps(grade(sys.argv[1]), indent=2))
