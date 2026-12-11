# Calibrate a diagram grader

Can a reviewer distinguish a reversed arrow from the intended process, and spot a label clipped on a phone? The requested process reads Draft → Review → Publish. The [Diagram Design pilot](https://github.com/Abelo9996/skill-trial/issues/8) needs this check before comparing model outputs.

The workflow renders authored HTML/SVG controls in offline Chromium at 320 and 960 pixels. The first three files contain the same label text. One reverses the second arrow. Another clips the final word only on narrow screens. The grader receives one PNG at a time, reads words with Tesseract, and measures the taper of the dark arrowhead between each pair of visible labels.

| Control | 320 px | 960 px |
| --- | --- | --- |
| Reference | Both arrows point down | Both arrows point down |
| Reversed | Review to Publish points up | Review to Publish points up |
| Clipped | Publish is unreadable | Both arrows point down |

Run the [calibration workflow](../../.github/workflows/diagram-controls.yml) on a fork. Download the screenshots and grades.json from its artifact. The duplicate-label control must fail at both widths even when the original connectors are unchanged. With Chrome, Tesseract, Pillow and Playwright installed, run the fixture locally with the following command.

    python studies/diagram-calibration/controls.py /tmp/diagram-grades

To check a single existing screenshot with Pillow and Tesseract, pass it directly to the grader:

    python studies/diagram-calibration/grade.py path/to/diagram.png

The JSON reports the direction of each connector, missing or duplicated labels, and unexplained ink.

This calibration covers high-contrast top-to-bottom layouts with solid triangular arrowheads. The results describe the grader on these controls. A contributor can challenge it with an independently drawn chart, different arrowheads or an extra edge. Broader layout support, a shared render-and-revise interface and enough context for the pinned skill and its required references are still needed for a model study.

## An extra path between the same three labels

The [independent reference](controls/reference.png) shows Draft → Review → Publish. The [second drawing](controls/extra-connector.png) adds a direct path from Draft to Publish. Both still have the same three words and two downward arrows in the center. The original grader accepted both drawings at 320 and 960 pixels.

The calibration now includes the two 320-pixel raster fixtures. The grader counts dark pixels outside the recognized words and the two central connector regions. The extra path leaves a visible trace there. A drawing with unexplained ink cannot earn a pass under this restricted rule. Borders and decorations can also leave ink there. Keep general diagram outputs unscored until a verifier can distinguish those cases and check arbitrary topology.

## A border around the process

A detached frame used to fail the plain drawing check. The grader now recognizes a narrow, closed outer border surrounding all three labels and removes only its connected pixels before counting unexplained marks. The two central arrow directions and the remaining ink still determine the result.

| Drawing | Expected grade at 320 and 960 px |
| --- | --- |
| [Closed frame](controls/decorative-frame.png) | Pass |
| [Overlapping extra path](controls/overlapping-bypass.png) | Fail |
| [Frame around the extra path](controls/framed-bypass.png) | Fail |
| [Open outline](controls/open-frame.png) | Fail under the restricted rule |

The wide raster checks center the same authored drawing on a wider canvas. They test placement. The HTML controls above exercise responsive rendering. A detached frame is one supported decoration. Broader layouts and equal render-and-revise tools still need calibration before grading model output.


## When the labels are staggered

![Draft to Review to Publish with two straight angled connectors](controls/angled.svg)

The first arrow slopes right and the second slopes left. The grader follows the line between the centers of each pair of words and reads the arrowhead along that line. It checks whether both ends of each angled connector sit on the expected path.

The workflow renders the drawing above, a version with the second arrow reversed, one with the arrow shifted sideways, and one with just its tip. At both viewport widths, the reference should pass, the reversed arrow should point back toward Review, the shifted arrow should be flagged as off-axis, and the lone arrowhead should be marked incomplete. These controls cover straight connectors between labels arranged from top to bottom. Curved paths, arbitrary node placement, and free-form model diagrams still need separate calibration.
