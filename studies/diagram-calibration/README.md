# Calibrate a diagram grader

Can a reviewer distinguish a reversed arrow from the intended process, and spot a label clipped on a phone? The requested process reads Draft → Review → Publish. The [Diagram Design pilot](https://github.com/Abelo9996/skill-trial/issues/8) needs this check before comparing model outputs.

The workflow renders three authored HTML/SVG controls in offline Chromium at 320 and 960 pixels. All three files contain the same label text. One reverses the second arrow. Another clips the final word only on narrow screens. The grader receives one PNG at a time, reads words with Tesseract, and measures the taper of the dark arrowhead between each pair of visible labels.

| Control | 320 px | 960 px |
| --- | --- | --- |
| Reference | Both arrows point down | Both arrows point down |
| Reversed | Review to Publish points up | Review to Publish points up |
| Clipped | Publish is unreadable | Both arrows point down |

Run the [calibration workflow](../../.github/workflows/diagram-controls.yml) on a fork. Download the six screenshots and grades.json from its artifact. With Chrome, Tesseract, Pillow and Playwright installed, run the fixture locally with the following command.

    python studies/diagram-calibration/controls.py /tmp/diagram-grades

This calibration covers a high-contrast vertical layout with solid triangular arrowheads. The results describe the grader on these controls. A contributor can challenge it with an independently drawn chart, different arrowheads or an extra edge. Broader layout support, a shared render-and-revise interface and enough context for the pinned skill and its required references are still needed for a model study.
