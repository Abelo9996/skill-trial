"""Read the three labels and two arrowheads in a calibration screenshot."""
import csv
import io
import subprocess
import argparse
from pathlib import Path
import shutil
import json
from math import hypot
from statistics import median

from PIL import Image, ImageDraw, ImageOps

LABELS = ("Draft", "Review", "Publish")


def read_labels(path):
    if not shutil.which("tesseract"):
        raise ValueError("Tesseract OCR is required. Install it and make it available on PATH.")
    output = subprocess.check_output(
        ["tesseract", str(Path(path).resolve()), "stdout", "--psm", "11", "tsv"], text=True
    )
    boxes = {}
    for word in csv.DictReader(io.StringIO(output), delimiter="\t"):
        text = word["text"].strip()
        if text in LABELS:
            boxes.setdefault(text, []).append(tuple(
                int(word[field]) for field in ("left", "top", "width", "height")
            ))
    return boxes


def centers(source, target):
    x, y, w, h = source
    x2, y2, w2, h2 = target
    return (x + w / 2, y + h / 2), (x2 + w2 / 2, y2 + h2 / 2)


def arrow_direction(image, source, target):
    (_, y, _, h), (_, y2, _, _) = source, target
    (cx, cy), (tx, ty) = centers(source, target)
    dx, dy = tx - cx, ty - cy
    if y2 <= y + h + 7 or abs(dx) > dy:
        return "unsupported layout"
    # Strip the words before sampling across the line between their centers.
    # The transformed image has a vertical connector with its expected axis at x=23.
    top, bottom = y + h + 4, y2 - 3
    gap = image.crop((0, top, image.width, bottom))
    length = hypot(dx, dy)
    ux, uy = dx / length, dy / length
    aligned = gap.transform(
        (47, round(length)), Image.Transform.AFFINE,
        (uy, ux, cx - 23 * uy, -ux, uy, cy + 23 * ux - top), fillcolor=255,
    )
    rows = []
    for row in range(aligned.height):
        ink = [x for x in range(aligned.width) if aligned.getpixel((x, row)) < 100]
        if ink:
            rows.append((row, ink[0], ink[-1]))
    if abs(dx) > 12 and rows:
        # A detached triangular tip can taper in the right direction by itself.
        # A connector on this fixture spans at least half the gap between labels.
        if rows[-1][0] - rows[0][0] + 1 < (bottom - top) / (2 * uy):
            return "incomplete connector"
        # A vertical or displaced arrow between staggered words can have a readable
        # head and still miss the intended path. Check the shaft and tip alignment.
        if any(abs(median((l + r) / 2 for _, l, r in edge) - 23) > 6
               for edge in (rows[:4], rows[-4:])):
            return "off-axis connector"
        if any(b[0] > a[0] + 1 for a, b in zip(rows, rows[1:])):
            return "disconnected connector"
    widths = [right - left + 1 for _, left, right in rows if right - left + 1 >= 7]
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
        if y + h < y2:
            (cx, cy), (tx, ty) = centers(boxes[start][0], boxes[end][0])
            slope = (tx - cx) / (ty - cy)
            top_x = cx + slope * (y + h - cy)
            bottom_x = cx + slope * (y2 - cy)
            mask.polygon([(top_x - 23, y + h), (top_x + 23, y + h),
                          (bottom_x + 23, y2), (bottom_x - 23, y2)], fill=255)
    return sum(remaining.histogram()[:100])


def grade(path):
    with Image.open(path) as screenshot:
        if screenshot.format != "PNG" or screenshot.is_animated:
            raise ValueError("expected a single-frame PNG screenshot")
        image = screenshot.convert("L")
    boxes = read_labels(path)
    missing = [label for label in LABELS if len(boxes.get(label, [])) != 1]
    edges = {}
    for start, end in zip(LABELS, LABELS[1:]):
        if start not in missing and end not in missing:
            edges[f"{start} to {end}"] = arrow_direction(image, boxes[start][0], boxes[end][0])
    outside = None if missing else unexplained_ink(image, boxes)
    return {"passed": not missing and outside == 0 and all(value == "down" for value in edges.values()),
            "unexplained_dark_pixels": outside,
            "missing_or_duplicate_labels": missing, "arrows": edges}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Grade a screenshot of the Draft, Review, Publish process.")
    parser.add_argument("image", help="PNG screenshot to score")
    image = parser.parse_args().image
    try:
        result = grade(image)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.error(f"cannot grade {image!r}: {error}")
    print(json.dumps(result, indent=2))
