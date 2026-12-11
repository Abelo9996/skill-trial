"""Render authored controls. The grader receives only an anonymous PNG."""
import json
from pathlib import Path
import shutil
import sys
import tempfile

from PIL import Image
from playwright.sync_api import sync_playwright

from grade import grade


def document(reverse, clip):
    labels = "".join(
        f'<text x="150" y="{y}" class="{label}">{label}</text>'
        for label, y in [("Draft", 36), ("Review", 126), ("Publish", 216)]
    )
    # The second connector can send the same visible labels in the wrong direction.
    arrow = '<path d="M148 0h4v28h10l-12 16-12-16h10z"/>'
    second = "translate(0 184) scale(1 -1)" if reverse else "translate(0 140)"
    css = "@media(max-width:400px){.Publish{clip-path:url(#half)}}" if clip else ""
    return f"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
<title>Editorial review process</title><style>
body{{margin:0;background:white}} svg{{display:block;width:300px;margin:0 auto}}
text{{font: bold 23px Arial,sans-serif;text-anchor:middle;fill:#172623}}
path{{fill:#172623}}{css}</style>
<svg viewBox="0 0 300 245" role="img" aria-labelledby="chart">
<title id="chart">Editorial review process</title>
<defs><clipPath id="half"><rect width="150" height="245"/></clipPath></defs>
{labels}<g transform="translate(0 50)">{arrow}</g><g transform="{second}">{arrow}</g>
</svg></html>"""


def calibrate(out):
    out.mkdir(parents=True, exist_ok=True)
    results = []
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("google-chrome"))
        fixtures = [(case, document(reverse, clip)) for case, reverse, clip in
                    [("reference", False, False), ("reversed", True, False), ("clipped", False, True)]]
        angled = (Path(__file__).parent / "controls" / "angled.svg").read_text()
        # Construct the negatives by altering only the second connector.
        group = '<g id="review-publish"'
        shaft = 'M-2 0h4v32h9L0 49l-11-17h9z'
        prefix, connector = angled.split(group)
        variants = {
            "angled": angled,
            "angled-reversed": angled.replace(group, group + ' transform="rotate(180 123.4 161)"'),
            "angled-displaced": angled.replace(group, group + ' transform="translate(17 0)"'),
            "angled-tip-only": prefix + group + connector.replace(shaft, 'M-11 32h22L0 49z'),
        }
        duplicate_review = document(False, False).replace(
            '</svg>', '<text x="235" y="98">Review</text></svg>'
        )
        fixtures.append(("duplicate-review", duplicate_review))
        style = '<!doctype html><style>body{margin:0}svg{display:block;margin:auto}</style>'
        fixtures.extend((name, style + drawing) for name, drawing in variants.items())
        for case, markup in fixtures:
            page_file = Path(tmp) / "figure.html"
            page_file.write_text(markup, encoding="utf-8")
            for width in [320, 960]:
                page = browser.new_page(viewport={"width": width, "height": 260}, offline=True)
                page.goto(page_file.as_uri())
                png = out / f"{len(results) + 1:02}.png"
                page.screenshot(path=png)
                page.close()
                verdict = grade(png)
                results.append(dict(case=case, width=width, image=png.name, grade=verdict))
        browser.close()
    for tag in ("reference", "extra-connector"):
        source = Path(__file__).parent / "controls" / (tag + ".png")
        image = out / f"{len(results) + 1:02}.png"
        shutil.copyfile(source, image)
        verdict = grade(image)
        results.append(dict(case="independent-" + tag, width=320, image=image.name, grade=verdict))
    for case, passed in [("decorative-frame", True), ("overlapping-bypass", False),
                         ("framed-bypass", False), ("open-frame", False)]:
        for width in (320, 960):
            image = out / f"{len(results) + 1:02}.png"
            source = Path(__file__).parent / "controls" / (case + ".png")
            with Image.open(source) as fixture:
                canvas = Image.new("RGB", (width, fixture.height), "white")
                canvas.paste(fixture, ((width - fixture.width) // 2, 0))
                canvas.save(image)
            verdict = grade(image)
            results.append(dict(case=case, width=width, image=image.name, grade=verdict))
            assert verdict["passed"] == passed, results[-1]
    (out / "grades.json").write_text(json.dumps(results, indent=2) + "\n")
    for row in results[:6]:
        case, width, grade_row = row["case"], row["width"], row["grade"]
        clipped = case == "clipped" and width == 320
        assert grade_row["missing_or_duplicate_labels"] == (["Publish"] if clipped else []), row
        assert grade_row["arrows"]["Draft to Review"] == "down", row
        if not clipped:
            assert grade_row["arrows"]["Review to Publish"] == ("up" if case == "reversed" else "down"), row
        assert grade_row["passed"] == (case != "reversed" and not clipped), row

    for row in (r for r in results if r["case"] == "duplicate-review"):
        assert row["grade"]["missing_or_duplicate_labels"] == ["Review"], row
        assert not row["grade"]["passed"], row

    for row in (r for r in results if r["case"].startswith("angled")):
        verdict = row["grade"]
        assert not verdict["missing_or_duplicate_labels"], row
        assert verdict["arrows"]["Draft to Review"] == "down", row
        expected = {"angled": "down", "angled-reversed": "up",
                    "angled-displaced": "off-axis connector", "angled-tip-only": "incomplete connector"}
        assert verdict["arrows"]["Review to Publish"] == expected[row["case"]], row
        assert verdict["passed"] == (row["case"] == "angled"), row

    reference, bypass = [r for r in results if r["case"].startswith("independent-")]
    assert reference["grade"]["passed"], reference
    assert bypass["grade"]["arrows"] == reference["grade"]["arrows"], bypass
    assert not bypass["grade"]["passed"] and bypass["grade"]["unexplained_dark_pixels"] > 0, bypass


if __name__ == "__main__":
    calibrate(Path(sys.argv[1]))
